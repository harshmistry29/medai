const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Doctor = require('../models/Doctor');
const { protect, setAuthCookie, clearAuthCookie } = require('../middleware/auth');
const { createRateLimiter } = require('../middleware/rateLimit');
const { invalidateDoctorsCache } = require('./doctors');
const { TTLCache } = require('../utils/cache');
const {
    ALLOWED_SELF_REGISTER_ROLES,
    isValidEmail,
    toFiniteNumberInRange,
    isSafeHttpUrl,
    sanitizeString
} = require('../utils/validators');
const {
    getConfiguredProviders,
    getPrimaryClientOrigin,
    getCallbackBaseUrl,
    buildGoogleAuthUrl,
    buildFacebookAuthUrl,
    exchangeGoogleCode,
    exchangeFacebookCode
} = require('../utils/oauth');

const OAUTH_STATE_COOKIE = 'medai_oauth_state';
const oauthStateCache = new TTLCache({ maxSize: 1000, defaultTtlMs: 10 * 60 * 1000 }); // 10 min
const oauthExchangeCache = new TTLCache({ maxSize: 1000, defaultTtlMs: 60 * 1000 }); // 60 sec one-time code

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
    authProvider: user.authProvider || 'local',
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

const getOAuthCookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: 'lax',
        path: '/api/auth/oauth',
        maxAge: 10 * 60 * 1000
    };
};

// @desc    Report which OAuth providers are configured (safe booleans only)
// @route   GET /api/auth/providers
// @access  Public
router.get('/providers', (req, res) => {
    return res.json(getConfiguredProviders());
});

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
            role: requestedRole,
            authProvider: 'local'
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

        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password.' });
        }

        if (!user.password && (user.googleId || user.facebookId)) {
            const label = user.googleId ? 'Google' : 'Facebook';
            return res.status(400).json({
                message: `This account uses ${label} Sign-In. Please click "Continue with ${label}".`
            });
        }

        if (!(await user.comparePassword(password))) {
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

// @desc    Start Google or Facebook OAuth 2.0 flow
// @route   GET /api/auth/oauth/:provider
// @access  Public
router.get('/oauth/:provider', authRateLimit, (req, res) => {
    const provider = String(req.params.provider || '').toLowerCase();
    const clientOrigin = getPrimaryClientOrigin();
    const configured = getConfiguredProviders();

    if (provider !== 'google' && provider !== 'facebook') {
        return res.status(400).json({ message: 'Unsupported OAuth provider.' });
    }

    if (!configured[provider]) {
        const label = provider === 'google' ? 'Google' : 'Facebook';
        return res.redirect(`${clientOrigin}/login?oauthError=${encodeURIComponent(`${label} Sign-In is not configured on this server yet.`)}`);
    }

    const requestedRole = sanitizeString(req.query.role || 'patient', 20).toLowerCase();
    const safeRole = ALLOWED_SELF_REGISTER_ROLES.has(requestedRole) ? requestedRole : 'patient';

    const state = crypto.randomBytes(24).toString('hex');
    const redirectUri = `${getCallbackBaseUrl(req)}/api/auth/oauth/${provider}/callback`;

    oauthStateCache.set(state, { provider, role: safeRole, redirectUri });
    res.cookie(OAUTH_STATE_COOKIE, state, getOAuthCookieOptions());

    const authUrl = provider === 'google'
        ? buildGoogleAuthUrl({ state, redirectUri })
        : buildFacebookAuthUrl({ state, redirectUri });

    return res.redirect(authUrl);
});

const findOrCreateOAuthUser = async (profile, requestedRole) => {
    const idField = profile.provider === 'google' ? 'googleId' : 'facebookId';

    // 1. Existing link by provider ID
    let user = await User.findOne({ [idField]: profile.providerId });
    if (user) {
        let changed = false;
        if (!user.avatar && profile.avatar) {
            user.avatar = profile.avatar;
            changed = true;
        }
        if (changed) await user.save();
        return user;
    }

    // 2. Link existing local/other-provider account with matching verified email (never alters role or password)
    user = await User.findOne({ email: profile.email });
    if (user) {
        user[idField] = profile.providerId;
        if (profile.emailVerified) user.emailVerified = true;
        if (!user.avatar && profile.avatar) user.avatar = profile.avatar;
        await user.save();
        return user;
    }

    // 3. Create brand-new OAuth account (strictly patient or pending doctor)
    const safeRole = ALLOWED_SELF_REGISTER_ROLES.has(requestedRole) ? requestedRole : 'patient';
    user = await User.create({
        name: profile.name,
        email: profile.email,
        role: safeRole,
        authProvider: profile.provider,
        [idField]: profile.providerId,
        emailVerified: Boolean(profile.emailVerified),
        avatar: profile.avatar || ''
    });

    if (safeRole === 'doctor') {
        await Doctor.create({
            userId: user._id,
            specialty: 'General Practice',
            fees: 500,
            location: 'Remote',
            experience: 0,
            isApproved: false,
            verificationDocs: []
        });
        invalidateDoctorsCache();
    }

    return user;
};

// @desc    OAuth 2.0 callback handler (redirects with one-time exchange code, never raw JWT)
// @route   GET /api/auth/oauth/:provider/callback
// @access  Public
router.get('/oauth/:provider/callback', authRateLimit, async (req, res) => {
    const provider = String(req.params.provider || '').toLowerCase();
    const clientOrigin = getPrimaryClientOrigin();
    const redirectError = (msg) => res.redirect(`${clientOrigin}/login?oauthError=${encodeURIComponent(msg)}`);

    if (req.query.error) {
        return redirectError('Sign-in was cancelled or denied.');
    }

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const cookieState = req.cookies?.[OAUTH_STATE_COOKIE];

    const opts = getOAuthCookieOptions();
    delete opts.maxAge;
    res.clearCookie(OAUTH_STATE_COOKIE, opts);

    if (!code || !state || !cookieState || state !== cookieState) {
        return redirectError('Invalid or expired sign-in session. Please try again.');
    }

    const savedState = oauthStateCache.get(state);
    oauthStateCache.delete(state);
    if (!savedState || savedState.provider !== provider) {
        return redirectError('Sign-in request expired. Please try again.');
    }

    try {
        const profile = provider === 'google'
            ? await exchangeGoogleCode({ code, redirectUri: savedState.redirectUri })
            : await exchangeFacebookCode({ code, redirectUri: savedState.redirectUri });

        const user = await findOrCreateOAuthUser(profile, savedState.role);

        const exchangeCode = crypto.randomBytes(24).toString('hex');
        oauthExchangeCache.set(exchangeCode, { userId: String(user._id) });

        return res.redirect(`${clientOrigin}/oauth/callback?code=${encodeURIComponent(exchangeCode)}`);
    } catch (error) {
        console.error(`[OAUTH ${provider.toUpperCase()} ERROR]`, error.message);
        return redirectError(error.message || 'Social sign-in failed. Please try again.');
    }
});

// @desc    Exchange short-lived one-time OAuth code for JWT + HttpOnly session cookie
// @route   POST /api/auth/oauth/exchange
// @access  Public
router.post('/oauth/exchange', authRateLimit, async (req, res, next) => {
    const code = sanitizeString(req.body.code, 128);
    if (!code) {
        return res.status(400).json({ message: 'Missing OAuth exchange code.' });
    }

    const entry = oauthExchangeCache.get(code);
    oauthExchangeCache.delete(code);

    if (!entry?.userId) {
        return res.status(401).json({ message: 'Invalid or expired sign-in code. Please try again.' });
    }

    try {
        const user = await User.findById(entry.userId).select('_id name email role authProvider avatar').lean();
        if (!user) {
            return res.status(404).json({ message: 'Account not found.' });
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
