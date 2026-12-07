import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_URL,
    timeout: 30000
});

const responseCache = new Map();
const inFlightRequests = new Map();
let cacheEpoch = 0;

export const clearApiCache = () => {
    cacheEpoch += 1;
    responseCache.clear();
    inFlightRequests.clear();
};

export const invalidateApiCache = (prefix) => {
    cacheEpoch += 1;
    for (const key of responseCache.keys()) {
        if (key.startsWith(prefix)) {
            responseCache.delete(key);
        }
    }
    for (const key of inFlightRequests.keys()) {
        if (key.startsWith(prefix)) {
            inFlightRequests.delete(key);
        }
    }
};

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            clearApiCache();
            if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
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
 * and serves fresh cached responses within `ttlMs`.
 */
export const cachedGet = async (url, { ttlMs = 30000, params, signal, force = false } = {}) => {
    const tokenKey = localStorage.getItem('token') || 'anon';
    const key = `${url}::${tokenKey}::${buildCacheKey(url, params)}`;

    if (!force) {
        const cached = responseCache.get(key);
        if (cached && cached.expiresAt > Date.now()) {
            return { data: cached.data, fromCache: true };
        }
    }

    let requestPromise = inFlightRequests.get(key);
    if (!requestPromise) {
        const requestEpoch = cacheEpoch;
        requestPromise = api.get(url, { params })
            .then((res) => {
                if (requestEpoch === cacheEpoch) {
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
