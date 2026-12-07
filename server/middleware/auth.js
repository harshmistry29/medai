const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { TTLCache } = require('../utils/cache');

// Cache verified user projections for 60s to avoid hitting MongoDB Atlas on every request
const authUserCache = new TTLCache({ maxSize: 500, defaultTtlMs: 60 * 1000 });

const invalidateUserCache = (userId) => {
    if (userId) {
        authUserCache.delete(String(userId));
    }
};

const protect = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer')) {
        return res.status(401).json({ message: 'Not authorized, no token' });
    }

    try {
        const token = authHeader.split(' ')[1];
        if (!token || token === 'null' || token === 'undefined') {
            return res.status(401).json({ message: 'Not authorized, invalid token format' });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
        console.error('JWT Verification Error:', error.message);
        return res.status(401).json({ message: `Not authorized, token failed: ${error.message}` });
    }
};

const restrictTo = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({ message: 'You do not have permission to perform this action' });
        }
        next();
    };
};

module.exports = { protect, restrictTo, invalidateUserCache };
