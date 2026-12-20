import axios from 'axios';

// Use VITE_API_URL when explicitly set; otherwise rely on same-origin /api (Vite dev proxy or reverse proxy)
export const API_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

const api = axios.create({
    baseURL: API_URL,
    timeout: 30000,
    withCredentials: true
});

const MAX_CACHE_ENTRIES = 120;
const responseCache = new Map();
const inFlightRequests = new Map();
let cacheEpoch = 0;
let onUnauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
    onUnauthorizedHandler = typeof handler === 'function' ? handler : null;
};

const getSessionCacheScope = () => {
    try {
        const raw = localStorage.getItem('user');
        if (!raw) return 'anon';
        const parsed = JSON.parse(raw);
        return parsed?._id || 'anon';
    } catch {
        return 'anon';
    }
};

const pruneCache = () => {
    const now = Date.now();
    for (const [key, entry] of responseCache.entries()) {
        if (entry.expiresAt <= now) {
            responseCache.delete(key);
        }
    }
    while (responseCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey === undefined) break;
        responseCache.delete(oldestKey);
    }
};

export const clearApiCache = () => {
    cacheEpoch += 1;
    responseCache.clear();
    inFlightRequests.clear();
};

export const invalidateApiCache = (prefix) => {
    cacheEpoch += 1;
    for (const key of responseCache.keys()) {
        if (key.includes(`::${prefix}`)) {
            responseCache.delete(key);
        }
    }
    for (const key of inFlightRequests.keys()) {
        if (key.includes(`::${prefix}`)) {
            inFlightRequests.delete(key);
        }
    }
};

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token && token !== 'null' && token !== 'undefined' && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const requestUrl = String(error.config?.url || '');
        const isAuthCheck = requestUrl.includes('/auth/login')
            || requestUrl.includes('/auth/register')
            || requestUrl.includes('/auth/me')
            || requestUrl.includes('/auth/logout');

        if (status === 401 && !isAuthCheck) {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            clearApiCache();
            if (onUnauthorizedHandler) {
                onUnauthorizedHandler();
            } else if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
                window.location.href = '/login?expired=true';
            }
        }
        return Promise.reject(error);
    }
);

const buildCacheKey = (url, params) => {
    return params ? `${url}?${JSON.stringify(params)}` : url;
};

const raceWithAbort = (promise, signal) => {
    if (!signal) return promise;
    if (signal.aborted) {
        return Promise.reject(new DOMException('Aborted', 'AbortError'));
    }

    return new Promise((resolve, reject) => {
        const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
        signal.addEventListener('abort', onAbort, { once: true });
        promise.then(
            (val) => {
                signal.removeEventListener('abort', onAbort);
                resolve(val);
            },
            (err) => {
                signal.removeEventListener('abort', onAbort);
                reject(err);
            }
        );
    });
};

/**
 * Deduplicates concurrent identical GET requests (including React StrictMode double mounts)
 * and serves fresh cached responses within `ttlMs` without placing raw JWTs in memory keys.
 */
export const cachedGet = async (url, { ttlMs = 30000, params, signal, force = false } = {}) => {
    const scope = getSessionCacheScope();
    const key = `${scope}::${buildCacheKey(url, params)}`;

    if (!force) {
        const cached = responseCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
            return { data: cached.data, fromCache: true };
        }
        if (cached) {
            responseCache.delete(key);
        }
    }

    let requestPromise = inFlightRequests.get(key);
    if (!requestPromise) {
        const requestEpoch = cacheEpoch;
        requestPromise = api.get(url, { params })
            .then((res) => {
                if (requestEpoch === cacheEpoch) {
                    pruneCache();
                    responseCache.set(key, {
                        data: res.data,
                        expiresAt: Date.now() + ttlMs
                    });
                }
                return res.data;
            })
            .finally(() => {
                if (inFlightRequests.get(key) === requestPromise) {
                    inFlightRequests.delete(key);
                }
            });
        inFlightRequests.set(key, requestPromise);
    }

    const data = await raceWithAbort(requestPromise, signal);
    return { data, fromCache: false };
};

export default api;
