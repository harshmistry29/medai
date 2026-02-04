const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { protect, restrictTo } = require('../middleware/auth');

// @desc    Get all approved doctors
// @route   GET /api/doctors
// @access  Public
router.get('/', async (req, res) => {
    try {
        const doctors = await Doctor.find({ isApproved: true }).populate('userId', 'name avatar');
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get doctor profile by ID
// @route   GET /api/doctors/:id
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id).populate('userId', 'name avatar email');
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
        const doctor = await Doctor.findOne({ userId: req.user._id });

        if (doctor) {
            doctor.specialty = req.body.specialty || doctor.specialty;
            doctor.experience = req.body.experience || doctor.experience;
            doctor.bio = req.body.bio || doctor.bio;
            doctor.fees = req.body.fees || doctor.fees;
            doctor.location = req.body.location || doctor.location;
            doctor.availableSlots = req.body.availableSlots || doctor.availableSlots;

            const updatedDoctor = await doctor.save();
            res.json(updatedDoctor);
        } else {
            // Create profile if it doesn't exist
            const newDoctor = new Doctor({
                userId: req.user._id,
                specialty: req.body.specialty,
                fees: req.body.fees,
                location: req.body.location,
                bio: req.body.bio,
                experience: req.body.experience,
                availableSlots: req.body.availableSlots || []
            });
            const savedDoctor = await newDoctor.save();
            res.status(201).json(savedDoctor);
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Approve or Delete doctor (Admin)
// @route   PUT /api/doctors/:id/approve
// @access  Private (Admin)
router.put('/:id/approve', protect, restrictTo('admin'), async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id);
        if (doctor) {
            doctor.isApproved = req.body.isApproved;
            await doctor.save();
            res.json({ message: `Doctor ${doctor.isApproved ? 'approved' : 'disapproved'}` });
        } else {
            res.status(404).json({ message: 'Doctor not found' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
