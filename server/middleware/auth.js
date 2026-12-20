const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { TTLCache } = require('../utils/cache');

const COOKIE_NAME = 'medai_token';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Cache verified user projections for 60s to avoid hitting MongoDB Atlas on every request
const authUserCache = new TTLCache({ maxSize: 500, defaultTtlMs: 60 * 1000 });

const invalidateUserCache = (userId) => {
    if (userId) {
        authUserCache.delete(String(userId));
    }
};

const extractToken = (req) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        const bearer = authHeader.slice(7).trim();
        if (bearer && bearer !== 'null' && bearer !== 'undefined') {
            return bearer;
        }
    }

    const cookieToken = req.cookies?.[COOKIE_NAME];
    if (cookieToken && cookieToken !== 'null' && cookieToken !== 'undefined') {
        return cookieToken;
    }

    return null;
};

const getAuthCookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        path: '/',
        maxAge: TOKEN_TTL_MS
    };
};

const setAuthCookie = (res, token) => {
    res.cookie(COOKIE_NAME, token, getAuthCookieOptions());
};

const clearAuthCookie = (res) => {
    const opts = getAuthCookieOptions();
    delete opts.maxAge;
    res.clearCookie(COOKIE_NAME, opts);
};

const protect = async (req, res, next) => {
    const token = extractToken(req);
    if (!token) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }

    if (!process.env.JWT_SECRET) {
        console.error('Missing JWT_SECRET environment variable');
        return res.status(500).json({ message: 'Server authentication misconfigured' });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded?.id) {
            return res.status(401).json({ message: 'Not authorized, invalid token payload' });
        }

        const cacheKey = String(decoded.id);
        const { value: user } = await authUserCache.getOrCompute(cacheKey, async () => {
            const doc = await User.findById(decoded.id)
                .select('_id name email role avatar')
                .lean();
            return doc || null;
        });

        if (!user) {
            authUserCache.delete(cacheKey);
            return res.status(401).json({ message: 'Not authorized, user not found' });
        }

        req.user = user;
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Session expired. Please sign in again.' });
        }
        return res.status(401).json({ message: 'Not authorized, invalid token' });
    }
};

const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'You do not have permission to perform this action' });
        }
        return next();
    };
};

module.exports = {
    COOKIE_NAME,
    protect,
    restrictTo,
    invalidateUserCache,
    extractToken,
    setAuthCookie,
    clearAuthCookie
};
