const express = require('express');
const router = express.Router();
const HealthProfile = require('../models/HealthProfile');
const { protect, restrictTo } = require('../middleware/auth');
const { doctorHasPatientAccess } = require('../utils/access');
const { isValidObjectId, toFiniteNumberInRange, sanitizeString } = require('../utils/validators');

const parseMetricEntry = (body = {}) => {
    const checks = {
        systolic: toFiniteNumberInRange(body.bloodPressure?.systolic, { min: 40, max: 300 }),
        diastolic: toFiniteNumberInRange(body.bloodPressure?.diastolic, { min: 20, max: 200 }),
        bloodSugar: toFiniteNumberInRange(body.bloodSugar, { min: 10, max: 1000 }),
        heartRate: toFiniteNumberInRange(body.heartRate, { min: 20, max: 260 }),
        testosterone: toFiniteNumberInRange(body.testosterone, { min: 1, max: 5000 }),
        cholTotal: toFiniteNumberInRange(body.cholesterol?.total, { min: 10, max: 1000 }),
        cholLdl: toFiniteNumberInRange(body.cholesterol?.ldl, { min: 1, max: 800 }),
        cholHdl: toFiniteNumberInRange(body.cholesterol?.hdl, { min: 1, max: 300 }),
        oxygenLevel: toFiniteNumberInRange(body.oxygenLevel, { min: 40, max: 100 }),
        bodyTemperature: toFiniteNumberInRange(body.bodyTemperature, { min: 25, max: 45 }),
        weight: toFiniteNumberInRange(body.weight, { min: 1, max: 500 }),
        height: toFiniteNumberInRange(body.height, { min: 30, max: 300 })
    };

    for (const [field, result] of Object.entries(checks)) {
        if (!result.ok) {
            return { error: `Invalid numeric value for ${field}.` };
        }
    }

    const entry = {
        date: new Date()
    };

    if (checks.systolic.value !== undefined || checks.diastolic.value !== undefined) {
        entry.bloodPressure = {
            ...(checks.systolic.value !== undefined ? { systolic: checks.systolic.value } : {}),
            ...(checks.diastolic.value !== undefined ? { diastolic: checks.diastolic.value } : {})
        };
    }
    if (checks.bloodSugar.value !== undefined) entry.bloodSugar = checks.bloodSugar.value;
    if (checks.heartRate.value !== undefined) entry.heartRate = checks.heartRate.value;
    if (checks.testosterone.value !== undefined) entry.testosterone = checks.testosterone.value;
    if (checks.cholTotal.value !== undefined || checks.cholLdl.value !== undefined || checks.cholHdl.value !== undefined) {
        entry.cholesterol = {
            ...(checks.cholTotal.value !== undefined ? { total: checks.cholTotal.value } : {}),
            ...(checks.cholLdl.value !== undefined ? { ldl: checks.cholLdl.value } : {}),
            ...(checks.cholHdl.value !== undefined ? { hdl: checks.cholHdl.value } : {})
        };
    }
    if (checks.oxygenLevel.value !== undefined) entry.oxygenLevel = checks.oxygenLevel.value;
    if (checks.bodyTemperature.value !== undefined) entry.bodyTemperature = checks.bodyTemperature.value;
    if (checks.weight.value !== undefined) entry.weight = checks.weight.value;
    if (checks.height.value !== undefined) entry.height = checks.height.value;

    const notes = sanitizeString(body.notes, 1000);
    if (notes) entry.notes = notes;

    const hasMeasurement = Object.keys(entry).length > 1;
    if (!hasMeasurement) {
        return { error: 'Please provide at least one health measurement or note.' };
    }

    return { entry };
};

const formatProfile = (profile, limit = 100) => {
    if (!profile) return profile;
    const allMetrics = Array.isArray(profile.metrics) ? profile.metrics : [];
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 250);
    const sliced = allMetrics.slice(-safeLimit);
    return {
        ...profile,
        metrics: sliced,
        totalMetricsCount: allMetrics.length,
        latestBMI: HealthProfile.computeLatestBMI(allMetrics)
    };
};

const getOrCreateProfile = async (userId, limit = 100) => {
    const profile = await HealthProfile.findOneAndUpdate(
        { userId },
        { $setOnInsert: { userId, metrics: [] } },
        { upsert: true, new: true }
    ).lean();
    return formatProfile(profile, limit);
};

const addMetricForUser = async (userId, entry) => {
    const profile = await HealthProfile.findOneAndUpdate(
        { userId },
        {
            $setOnInsert: { userId },
            $push: {
                metrics: {
                    $each: [entry],
                    $slice: -500 // Prevent unbounded document growth toward 16MB MongoDB limit
                }
            }
        },
        { upsert: true, new: true }
    ).lean();
    return formatProfile(profile);
};

// @desc    Get logged-in user's health profile
// @route   GET /api/health
// @access  Private
router.get('/', protect, async (req, res, next) => {
    try {
        const profile = await getOrCreateProfile(req.user._id, req.query.limit);
        return res.json(profile);
    } catch (error) {
        return next(error);
    }
});

// @desc    Add new health reading
// @route   POST /api/health
// @access  Private
router.post('/', protect, async (req, res, next) => {
    const { entry, error } = parseMetricEntry(req.body);
    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const updatedProfile = await addMetricForUser(req.user._id, entry);
        return res.status(201).json(updatedProfile);
    } catch (err) {
        return next(err);
    }
});

// @desc    Get specific patient's health profile (restricted to doctors with an appointment)
// @route   GET /api/health/patient/:patientId
// @access  Private (Doctor with active/past appointment)
router.get('/patient/:patientId', protect, restrictTo('doctor'), async (req, res, next) => {
    const { patientId } = req.params;
    if (!isValidObjectId(patientId)) {
        return res.status(400).json({ message: 'Invalid patient ID' });
    }

    try {
        const { allowed } = await doctorHasPatientAccess(req.user._id, patientId);
        if (!allowed) {
            return res.status(403).json({ message: 'You can only access records for patients who have booked with you.' });
        }

        const profile = await getOrCreateProfile(patientId, req.query.limit);
        return res.json(profile);
    } catch (error) {
        return next(error);
    }
});

// @desc    Add new health reading for specific patient (restricted to doctors with an appointment)
// @route   POST /api/health/patient/:patientId
// @access  Private (Doctor with active/past appointment)
router.post('/patient/:patientId', protect, restrictTo('doctor'), async (req, res, next) => {
    const { patientId } = req.params;
    if (!isValidObjectId(patientId)) {
        return res.status(400).json({ message: 'Invalid patient ID' });
    }

    const { entry, error } = parseMetricEntry(req.body);
    if (error) {
        return res.status(400).json({ message: error });
    }

    try {
        const { allowed } = await doctorHasPatientAccess(req.user._id, patientId);
        if (!allowed) {
            return res.status(403).json({ message: 'You can only update records for patients who have booked with you.' });
        }

        const updatedProfile = await addMetricForUser(patientId, entry);
        return res.status(201).json(updatedProfile);
    } catch (err) {
        return next(err);
    }
});

router._internal = { parseMetricEntry };
module.exports = router;
