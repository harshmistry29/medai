const express = require('express');
const router = express.Router();
const HealthProfile = require('../models/HealthProfile');
const { protect, restrictTo } = require('../middleware/auth');

const buildMetricEntry = (body = {}) => ({
    bloodPressure: body.bloodPressure,
    bloodSugar: body.bloodSugar,
    heartRate: body.heartRate,
    testosterone: body.testosterone,
    cholesterol: body.cholesterol,
    oxygenLevel: body.oxygenLevel,
    bodyTemperature: body.bodyTemperature,
    weight: body.weight,
    height: body.height,
    notes: body.notes,
    date: new Date()
});

const attachLatestBMI = (profile) => {
    if (!profile) return profile;
    return {
        ...profile,
        latestBMI: HealthProfile.computeLatestBMI(profile.metrics)
    };
};

const getOrCreateProfile = async (userId) => {
    const profile = await HealthProfile.findOneAndUpdate(
        { userId },
        { $setOnInsert: { userId, metrics: [] } },
        { upsert: true, new: true }
    ).lean();
    return attachLatestBMI(profile);
};

const addMetricForUser = async (userId, body) => {
    const entry = buildMetricEntry(body);
    const profile = await HealthProfile.findOneAndUpdate(
        { userId },
        {
            $setOnInsert: { userId },
            $push: { metrics: entry }
        },
        { upsert: true, new: true }
    ).lean();
    return attachLatestBMI(profile);
};

// @desc    Get patient's health profile
// @route   GET /api/health
// @access  Private
router.get('/', protect, async (req, res) => {
    try {
        const profile = await getOrCreateProfile(req.user._id);
        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add new health reading
// @route   POST /api/health
// @access  Private
router.post('/', protect, async (req, res) => {
    try {
        const updatedProfile = await addMetricForUser(req.user._id, req.body);
        res.status(201).json(updatedProfile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Get specific patient's health profile (for doctor)
// @route   GET /api/health/patient/:patientId
// @access  Private (Doctor)
router.get('/patient/:patientId', protect, restrictTo('doctor'), async (req, res) => {
    try {
        const profile = await getOrCreateProfile(req.params.patientId);
        res.json(profile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// @desc    Add new health reading for specific patient (for doctor)
// @route   POST /api/health/patient/:patientId
// @access  Private (Doctor)
router.post('/patient/:patientId', protect, restrictTo('doctor'), async (req, res) => {
    try {
        const updatedProfile = await addMetricForUser(req.params.patientId, req.body);
        res.status(201).json(updatedProfile);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
