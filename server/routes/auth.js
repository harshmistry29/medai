const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { protect, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { invalidateDoctorsCache } = require('./doctors');
const {
    ALLOWED_SELF_REGISTER_ROLES,
    isValidEmail,
    toFiniteNumberInRange,
    isSafeHttpUrl,
    sanitizeString
} = require('../utils/validators');

const authRateLimit = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.'
});

const generateToken = (id) => {
    if (!process.env.JWT_SECRET) {
        throw new Error('JWT_SECRET is not configured on the server');
    }
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const buildUserPayload = (user, doctorProfile = null) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar || '',
    ...(doctorProfile ? {
        doctorProfile: {
            _id: doctorProfile._id,
            specialty: doctorProfile.specialty,
            isApproved: Boolean(doctorProfile.isApproved),
            fees: doctorProfile.fees,
            location: doctorProfile.location,
            experience: doctorProfile.experience
        }
    } : {})
});

const sanitizeVerificationDocs = (rawDocs) => {
    if (!Array.isArray(rawDocs)) return [];
    return rawDocs
        .slice(0, 5)
        .map((doc) => {
            const type = sanitizeString(doc?.type || 'License', 60);
            const rawUrl = sanitizeString(doc?.url, 500);
            const refId = sanitizeString(doc?.registrationNumber || doc?.refId, 120);
            if (isSafeHttpUrl(rawUrl)) {
                return { type, url: rawUrl, uploadedAt: new Date() };
            }
            if (refId) {
                return { type, url: `ref:${refId}`, uploadedAt: new Date() };
            }
            return null;
        })
        .filter(Boolean);
};

// @desc    Register a new patient or doctor (admin self-registration is forbidden)
// @route   POST /api/auth/register
// @access  Public
router.post('/register', authRateLimit, async (req, res, next) => {
    const name = sanitizeString(req.body.name, 100);
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';
    const requestedRole = sanitizeString(req.body.role || 'patient', 20).toLowerCase();

    if (!name || !email || !password) {
        return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (name.length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (password.length < 8) {
        return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
    }
    if (!ALLOWED_SELF_REGISTER_ROLES.has(requestedRole)) {
        return res.status(403).json({ message: 'Self-registration is only allowed for patient or doctor accounts.' });
    }

    let doctorFields = null;
    if (requestedRole === 'doctor') {
        const specialty = sanitizeString(req.body.specialty || 'General Practice', 100);
        const location = sanitizeString(req.body.location || 'Remote', 120);
        const registrationNumber = sanitizeString(req.body.registrationNumber, 80);
        const feesCheck = toFiniteNumberInRange(req.body.fees ?? 500, { min: 0, max: 100000, allowUndefined: false });
        const expCheck = toFiniteNumberInRange(req.body.experience ?? 0, { min: 0, max: 80, allowUndefined: false });

        if (!specialty || !location) {
            return res.status(400).json({ message: 'Specialty and location are required for doctor accounts.' });
        }
        if (!feesCheck.ok) {
            return res.status(400).json({ message: 'Consultation fee must be a valid non-negative number.' });
        }
        if (!expCheck.ok) {
            return res.status(400).json({ message: 'Years of experience must be between 0 and 80.' });
        }

        const docs = sanitizeVerificationDocs(req.body.verificationDocs);
        if (registrationNumber && !docs.some((d) => d.url.startsWith('ref:'))) {
            docs.unshift({ type: 'Registration ID', url: `ref:${registrationNumber}`, uploadedAt: new Date() });
        }

        doctorFields = {
            specialty,
            fees: feesCheck.value,
            location,
            experience: expCheck.value,
            isApproved: false,
            verificationDocs: docs
        };
    }

    try {
        const userExists = await User.exists({ email });
        if (userExists) {
            return res.status(409).json({ message: 'An account with this email already exists.' });
        }

        const user = await User.create({
            name,
            email,
            password,
            role: requestedRole
        });

        let doctorProfile = null;
        if (requestedRole === 'doctor') {
            try {
                doctorProfile = await Doctor.create({
                    userId: user._id,
                    ...doctorFields
                });
                invalidateDoctorsCache();
            } catch (docErr) {
                // Roll back orphan user if doctor creation fails
                await User.deleteOne({ _id: user._id }).catch(() => {});
                throw docErr;
            }
        }

        const token = generateToken(user._id);
        setAuthCookie(res, token);

        return res.status(201).json({
            ...buildUserPayload(user, doctorProfile),
            token
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Auth user & get token + HttpOnly cookie
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authRateLimit, async (req, res, next) => {
    const email = sanitizeString(req.body.email, 160).toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required.' });
    }
    if (!isValidEmail(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address.' });
    }

    try {
        const user = await User.findOne({ email }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        const doctorProfile = user.role === 'doctor'
            ? await Doctor.findOne({ userId: user._id }).select('specialty isApproved fees location experience').lean()
            : null;

        const token = generateToken(user._id);
        setAuthCookie(res, token);

        return res.json({
            ...buildUserPayload(user, doctorProfile),
            token
        });
    } catch (error) {
        return next(error);
    }
});

// @desc    Verify active session and return fresh user profile
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res, next) => {
    try {
        const doctorProfile = req.user.role === 'doctor'
            ? await Doctor.findOne({ userId: req.user._id }).select('specialty isApproved fees location experience').lean()
            : null;

        return res.json(buildUserPayload(req.user, doctorProfile));
    } catch (error) {
        return next(error);
    }
});

// @desc    Clear session cookie
// @route   POST /api/auth/logout
// @access  Public
router.post('/logout', (req, res) => {
    clearAuthCookie(res);
    return res.json({ ok: true, message: 'Signed out successfully.' });
});

module.exports = router;
