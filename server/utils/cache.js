/**
 * Lightweight in-memory TTL + LRU cache with in-flight request deduplication.
 * Prevents duplicate concurrent API/ML work and speeds up repeated queries.
 */
class TTLCache {
    constructor({ maxSize = 200, defaultTtlMs = 60_000 } = {}) {
        this.maxSize = maxSize;
        this.defaultTtlMs = defaultTtlMs;
        this.store = new Map();
        this.inFlight = new Map();
    }

    get(key) {
        const entry = this.store.get(key);
        if (!entry) return undefined;

        if (entry.expiresAt !== Infinity && entry.expiresAt <= Date.now()) {
            this.store.delete(key);
            return undefined;
        }

        // Refresh LRU order on read
        this.store.delete(key);
        this.store.set(key, entry);
        return entry.value;
    }

    set(key, value, ttlMs = this.defaultTtlMs) {
        if (this.store.has(key)) {
            this.store.delete(key);
        } else if (this.store.size >= this.maxSize) {
            const oldestKey = this.store.keys().next().value;
            if (oldestKey !== undefined) {
                this.store.delete(oldestKey);
            }
        }

        const expiresAt = ttlMs === Infinity ? Infinity : Date.now() + ttlMs;
        this.store.set(key, { value, expiresAt });
        return value;
    }

    delete(key) {
        this.store.delete(key);
    }

    invalidatePrefix(prefix) {
        for (const key of this.store.keys()) {
            if (String(key).startsWith(prefix)) {
                this.store.delete(key);
            }
        }
    }

    clear() {
        this.store.clear();
    }

    /**
     * Returns a cached value if valid, otherwise coalesces concurrent callers
     * onto a single in-flight promise before caching successful results.
     */
    async getOrCompute(key, factory, ttlMs = this.defaultTtlMs) {
        const cached = this.get(key);
        if (cached !== undefined) {
            return { value: cached, cached: true };
        }

        if (this.inFlight.has(key)) {
            const value = await this.inFlight.get(key);
            return { value, cached: true };
        }

        const promise = (async () => {
            try {
                const value = await factory();
                this.set(key, value, ttlMs);
                return value;
            } finally {
                this.inFlight.delete(key);
            }
        })();

        this.inFlight.set(key, promise);
        const value = await promise;
        return { value, cached: false };
    }

    /**
     * Deduplicates concurrent identical calls without caching the result afterward.
     */
    async dedupeInFlight(key, factory) {
        if (this.inFlight.has(key)) {
            return this.inFlight.get(key);
        }

        const promise = (async () => {
            try {
                return await factory();
            } finally {
                this.inFlight.delete(key);
            }
        })();

        this.inFlight.set(key, promise);
        return promise;
    }
}

module.exports = { TTLCache };
