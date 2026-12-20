/**
 * Zero-dependency in-memory sliding-window rate limiter keyed by IP (and optional user id).
 */
const createRateLimiter = ({
    windowMs = 60 * 1000,
    max = 60,
    message = 'Too many requests. Please try again shortly.',
    keyGenerator
} = {}) => {
    const hits = new Map();

    // Periodically prune stale buckets so memory stays bounded
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt <= now) {
                hits.delete(key);
            }
        }
    }, Math.max(windowMs, 60 * 1000));
    if (cleanupTimer.unref) cleanupTimer.unref();

    return (req, res, next) => {
        const now = Date.now();
        const key = keyGenerator
            ? keyGenerator(req)
            : `${req.ip || req.socket?.remoteAddress || 'unknown'}:${req.baseUrl}`;

        let entry = hits.get(key);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(key, entry);
        }

        entry.count += 1;
        const remaining = Math.max(0, max - entry.count);
        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(remaining));

        if (entry.count > max) {
            const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
            res.setHeader('Retry-After', String(retryAfterSec));
            return res.status(429).json({ message, retryAfterSeconds: retryAfterSec });
        }

        return next();
    };
};

module.exports = { createRateLimiter };
