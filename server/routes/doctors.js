const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');
const { TTLCache } = require('../utils/cache');
const { isValidObjectId, toFiniteNumberInRange, sanitizeString } = require('../utils/validators');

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
        .sort({ isApproved: -1, rating: -1, createdAt: -1 })
        .lean();
};

const warmDoctorsCache = async () => {
    try {
        await doctorsCache.getOrCompute('all_doctors', fetchAllDoctors);
    } catch (error) {
        console.warn('[DOCTORS] Warm-up skipped:', error.message);
    }
};

const sanitizeAvailableSlots = (slots) => {
    if (!Array.isArray(slots)) return undefined;
    return slots.slice(0, 7).map((entry) => ({
        day: sanitizeString(entry?.day, 20),
        times: Array.isArray(entry?.times)
            ? Array.from(new Set(entry.times.map((t) => sanitizeString(t, 20)).filter(Boolean))).slice(0, 20)
            : []
    })).filter((entry) => entry.day && entry.times.length > 0);
};

// @desc    Get doctor listing (verified first; supports ?search= and ?verifiedOnly=true)
// @route   GET /api/doctors
// @access  Public
router.get('/', async (req, res) => {
    try {
        const search = sanitizeString(req.query.search, 120).toLowerCase();
        const verifiedOnly = String(req.query.verifiedOnly || '').toLowerCase() === 'true';

        const { value: doctors } = await doctorsCache.getOrCompute('all_doctors', fetchAllDoctors);

        let result = verifiedOnly ? doctors.filter((doc) => doc.isApproved) : doctors;

        if (search) {
            result = result.filter((doc) => {
                const name = doc.userId?.name?.toLowerCase() || '';
                const specialty = doc.specialty?.toLowerCase() || '';
                const location = doc.location?.toLowerCase() || '';
                return name.includes(search) || specialty.includes(search) || location.includes(search);
            });
        }

        return res.json(result);
    } catch (error) {
        return res.status(503).json({ message: error.message || 'Failed to load doctors from database' });
    }
});

// @desc    Get all doctors with verification credentials (Admin queue)
// @route   GET /api/doctors/admin/list
// @access  Private (Admin)
router.get('/admin/list', protect, restrictTo('admin'), async (req, res, next) => {
    try {
        const doctors = await Doctor.find({})
            .populate('userId', 'name email avatar createdAt')
            .sort({ isApproved: 1, createdAt: -1 })
            .lean();
        return res.json(doctors);
    } catch (error) {
        return next(error);
    }
});

// @desc    Get own doctor profile
// @route   GET /api/doctors/me
// @access  Private (Doctor)
router.get('/me', protect, restrictTo('doctor'), async (req, res, next) => {
    try {
        const doctor = await Doctor.findOne({ userId: req.user._id }).lean();
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor profile not found' });
        }
        return res.json(doctor);
    } catch (error) {
        return next(error);
    }
});

// @desc    Update doctor profile (by doctor)
// @route   PUT /api/doctors/profile
// @access  Private (Doctor)
router.put('/profile', protect, restrictTo('doctor'), async (req, res, next) => {
    try {
        const { specialty, experience, bio, fees, location, availableSlots } = req.body;

        const feesCheck = toFiniteNumberInRange(fees, { min: 0, max: 100000 });
        const expCheck = toFiniteNumberInRange(experience, { min: 0, max: 80 });
        if (!feesCheck.ok) {
            return res.status(400).json({ message: 'Consultation fee must be a valid number between 0 and 100000.' });
        }
        if (!expCheck.ok) {
            return res.status(400).json({ message: 'Experience must be a valid number between 0 and 80 years.' });
        }

        const safeSlots = sanitizeAvailableSlots(availableSlots);
        const doctor = await Doctor.findOne({ userId: req.user._id });

        if (doctor) {
            if (specialty !== undefined) doctor.specialty = sanitizeString(specialty, 100) || doctor.specialty;
            if (expCheck.value !== undefined) doctor.experience = expCheck.value;
            if (bio !== undefined) doctor.bio = sanitizeString(bio, 1000);
            if (feesCheck.value !== undefined) doctor.fees = feesCheck.value;
            if (location !== undefined) doctor.location = sanitizeString(location, 120) || doctor.location;
            if (safeSlots !== undefined) doctor.availableSlots = safeSlots;

            const updatedDoctor = await doctor.save();
            invalidateDoctorsCache();
            return res.json(updatedDoctor);
        }

        const newDoctor = await Doctor.create({
            userId: req.user._id,
            specialty: sanitizeString(specialty || 'General Practice', 100),
            fees: feesCheck.value ?? 500,
            location: sanitizeString(location || 'Remote', 120),
            bio: sanitizeString(bio || '', 1000),
            experience: expCheck.value ?? 0,
            availableSlots: safeSlots || [],
            isApproved: false
        });
        invalidateDoctorsCache();
        return res.status(201).json(newDoctor);
    } catch (error) {
        return next(error);
    }
});

// @desc    Get doctor profile by ID (no private email leak)
// @route   GET /api/doctors/:id
// @access  Public
router.get('/:id', async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid doctor ID' });
    }

    try {
        const doctor = await Doctor.findById(req.params.id)
            .select('-verificationDocs')
            .populate('userId', 'name avatar')
            .lean();

        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        return res.json(doctor);
    } catch (error) {
        return next(error);
    }
});

// @desc    Approve or Disapprove doctor (Admin)
// @route   PUT /api/doctors/:id/approve
// @access  Private (Admin)
router.put('/:id/approve', protect, restrictTo('admin'), async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid doctor ID' });
    }

    try {
        const doctor = await Doctor.findByIdAndUpdate(
            req.params.id,
            { isApproved: Boolean(req.body.isApproved) },
            { new: true }
        ).lean();

        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        invalidateDoctorsCache();
        return res.json({
            doctor,
            message: `Doctor ${doctor.isApproved ? 'approved' : 'marked unverified'}`
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Remove a doctor listing (Admin)
// @route   DELETE /api/doctors/:id
// @access  Private (Admin)
router.delete('/:id', protect, restrictTo('admin'), async (req, res, next) => {
    if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ message: 'Invalid doctor ID' });
    }

    try {
        const deleted = await Doctor.findByIdAndDelete(req.params.id).lean();
        if (!deleted) {
            return res.status(404).json({ message: 'Doctor not found' });
        }
        invalidateDoctorsCache();
        return res.json({ ok: true, message: 'Doctor listing removed.' });
    } catch (error) {
        return next(error);
    }
});

router.invalidateDoctorsCache = invalidateDoctorsCache;
router.warmDoctorsCache = warmDoctorsCache;
module.exports = router;
