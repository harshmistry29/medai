const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');
const { TTLCache } = require('../utils/cache');

const doctorsCache = new TTLCache({ maxSize: 20, defaultTtlMs: 60 * 1000 });

const invalidateDoctorsCache = () => {
    doctorsCache.clear();
};

const waitForDatabaseConnection = async (timeoutMs = 5000) => {
    if (mongoose.connection.readyState === 1) return true;
    if (mongoose.connection.readyState !== 2) return false;

    return new Promise((resolve) => {
        const timer = setTimeout(() => {
            cleanup();
            resolve(mongoose.connection.readyState === 1);
        }, timeoutMs);

        const onConnected = () => {
            cleanup();
            resolve(true);
        };
        const onError = () => {
            cleanup();
            resolve(false);
        };
        const cleanup = () => {
            clearTimeout(timer);
            mongoose.connection.off('connected', onConnected);
            mongoose.connection.off('error', onError);
        };

        mongoose.connection.once('connected', onConnected);
        mongoose.connection.once('error', onError);
    });
};

const fetchAllDoctors = async () => {
    const ready = await waitForDatabaseConnection();
    if (!ready) {
        throw new Error('Database connection unavailable');
    }

    return Doctor.find({})
        .select('-verificationDocs -reviews')
        .populate('userId', 'name avatar')
        .lean();
};

const warmDoctorsCache = async () => {
    try {
        await doctorsCache.getOrCompute('all_doctors', fetchAllDoctors);
    } catch (error) {
        console.warn('[DOCTORS] Warm-up skipped:', error.message);
    }
};

// @desc    Get all doctors (cached for 60s, optional ?search= filter)
// @route   GET /api/doctors
// @access  Public
router.get('/', async (req, res) => {
    try {
        const search = String(req.query.search || '').trim().toLowerCase();

        const { value: doctors } = await doctorsCache.getOrCompute('all_doctors', fetchAllDoctors);

        if (!search) {
            return res.json(doctors);
        }

        const filtered = doctors.filter((doc) => {
            const name = doc.userId?.name?.toLowerCase() || '';
            const specialty = doc.specialty?.toLowerCase() || '';
            const location = doc.location?.toLowerCase() || '';
            return name.includes(search) || specialty.includes(search) || location.includes(search);
        });

        return res.json(filtered);
    } catch (error) {
        res.status(503).json({ message: error.message || 'Failed to load doctors from database' });
    }
});

// @desc    Get doctor profile by ID
// @route   GET /api/doctors/:id
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id)
            .select('-verificationDocs')
            .populate('userId', 'name avatar email')
            .lean();

        if (doctor) {
            res.json(doctor);
        } else {
            res.status(404).json({ message: 'Doctor not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Update doctor profile (by doctor)
// @route   PUT /api/doctors/profile
// @access  Private (Doctor)
router.put('/profile', protect, restrictTo('doctor'), async (req, res) => {
    try {
        const { specialty, experience, bio, fees, location, availableSlots } = req.body;
        const doctor = await Doctor.findOne({ userId: req.user._id });

        if (doctor) {
            if (specialty !== undefined) doctor.specialty = specialty;
            if (experience !== undefined) doctor.experience = experience;
            if (bio !== undefined) doctor.bio = bio;
            if (fees !== undefined) doctor.fees = fees;
            if (location !== undefined) doctor.location = location;
            if (availableSlots !== undefined) doctor.availableSlots = availableSlots;

            const updatedDoctor = await doctor.save();
            invalidateDoctorsCache();
            res.json(updatedDoctor);
        } else {
            const newDoctor = new Doctor({
                userId: req.user._id,
                specialty,
                fees,
                location,
                bio,
                experience,
                availableSlots: availableSlots || []
            });
            const savedDoctor = await newDoctor.save();
            invalidateDoctorsCache();
            res.status(201).json(savedDoctor);
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Approve or Disapprove doctor (Admin)
// @route   PUT /api/doctors/:id/approve
// @access  Private (Admin)
router.put('/:id/approve', protect, restrictTo('admin'), async (req, res) => {
    try {
        const doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            { isApproved: Boolean(req.body.isApproved) },
            { new: true }
        ).lean();

        if (doctor) {
            invalidateDoctorsCache();
            res.json({ message: `Doctor ${doctor.isApproved ? 'approved' : 'disapproved'}` });
        } else {
            res.status(404).json({ message: 'Doctor not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.invalidateDoctorsCache = invalidateDoctorsCache;
router.warmDoctorsCache = warmDoctorsCache;
module.exports = router;
