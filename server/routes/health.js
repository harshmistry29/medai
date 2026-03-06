const express = require('express');
const router = express.Router();
const HealthProfile = require('../models/HealthProfile');
const { protect } = require('../middleware/auth');

// @desc    Get patient's health profile
// @route   GET /api/health
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        let profile = await HealthProfile.findOne({ userId: req.user._id });

        // If no profile exists, create an empty one
        if (!profile) {
            profile = await HealthProfile.create({ userId: req.user._id, metrics: [] });
        }

        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add new health reading
// @route   POST /api/health
// @access  Private
router.post('/', protect, async (req, res) => {
    const {
        bloodPressure, bloodSugar, heartRate, testosterone,
        cholesterol, oxygenLevel, bodyTemperature,
        weight, height, notes
    } = req.body;

    try {
        let profile = await HealthProfile.findOne({ userId: req.user._id });

        if (!profile) {
            profile = new HealthProfile({ userId: req.user._id, metrics: [] });
        }

        profile.metrics.push({
            bloodPressure,
            bloodSugar,
            heartRate,
            testosterone,
            cholesterol,
            oxygenLevel,
            bodyTemperature,
            weight,
            height,
            notes,
            date: Date.now()
        });

        const updatedProfile = await profile.save();
        res.status(201).json(updatedProfile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
