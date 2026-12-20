import { create } from 'zustand';
import api, { clearApiCache } from '../utils/api';

const safeReadUser = () => {
    try {
        const raw = localStorage.getItem('user');
        return raw ? JSON.parse(raw) : null;
    } catch {
        localStorage.removeItem('user');
        return null;
    }
};

export const getHomeRouteForRole = (role) => {
    if (role === 'doctor') return '/doctor-dashboard';
    if (role === 'admin') return '/admin';
    return '/dashboard';
};

const clearStoredSession = () => {
    const prevUser = safeReadUser();
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    localStorage.removeItem('preselected_patient_id');
    try {
        sessionStorage.removeItem('medibot_messages');
        if (prevUser?._id) {
            sessionStorage.removeItem(`medibot_messages_${prevUser._id}`);
        }
    } catch {
        // Ignore storage availability errors
    }
    clearApiCache();
};

const useStore = create((set) => ({
    user: safeReadUser(),
    token: localStorage.getItem('token') || null,
    theme: localStorage.getItem('theme') || 'midnight',
    authChecked: false,
    loading: false,
    error: null,

    clearError: () => set({ error: null }),

    forceExpireSession: () => {
        clearStoredSession();
        set({ user: null, token: null, authChecked: true, error: null });
    },

    login: async (email, password) => {
        set({ loading: true, error: null });
        try {
            clearStoredSession();
            const { data } = await api.post('/auth/login', { email, password });
            const { token, ...user } = data;
            localStorage.setItem('user', JSON.stringify(user));
            if (token) localStorage.setItem('token', token);
            set({ user, token: token || null, loading: false, authChecked: true, error: null });
            return { ok: true, user };
        } catch (error) {
            const message = error.response?.data?.message || 'Login failed. Please check your credentials.';
            set({ error: message, loading: false });
            return { ok: false, error: message };
        }
    },

    register: async (name, email, password, role, extraData = {}) => {
        set({ loading: true, error: null });
        try {
            clearStoredSession();
            const { data } = await api.post('/auth/register', {
                name, email, password, role, ...extraData
            });
            const { token, ...user } = data;
            localStorage.setItem('user', JSON.stringify(user));
            if (token) localStorage.setItem('token', token);
            set({ user, token: token || null, loading: false, authChecked: true, error: null });
            return { ok: true, user };
        } catch (error) {
            const message = error.response?.data?.message || 'Registration failed. Please try again.';
            set({ error: message, loading: false });
            return { ok: false, error: message };
        }
    },

    completeOAuthLogin: async (code) => {
        set({ loading: true, error: null });
        try {
            clearStoredSession();
            const { data } = await api.post('/auth/oauth/exchange', { code });
            const { token, ...user } = data;
            localStorage.setItem('user', JSON.stringify(user));
            if (token) localStorage.setItem('token', token);
            set({ user, token: token || null, loading: false, authChecked: true, error: null });
            return { ok: true, user };
        } catch (error) {
            const message = error.response?.data?.message || 'Social sign-in failed. Please try again.';
            set({ error: message, loading: false });
            return { ok: false, error: message };
        }
    },

    logout: async () => {
        const theme = localStorage.getItem('theme') || 'midnight';
        try {
            await api.post('/auth/logout');
        } catch {
            // Even if network fails, clear local client session
        }
        clearStoredSession();
        set({ user: null, token: null, error: null, authChecked: true, theme });
    },

    checkAuth: async () => {
        const theme = localStorage.getItem('theme') || 'midnight';
        document.documentElement.className = `theme-${theme}`;

        const cachedUser = safeReadUser();
        const storedToken = localStorage.getItem('token');

        if (!cachedUser && !storedToken) {
            set({ user: null, token: null, theme, authChecked: true });
            return;
        }

        try {
            const { data } = await api.get('/auth/me');
            localStorage.setItem('user', JSON.stringify(data));
            set({ user: data, token: storedToken || 'cookie', theme, authChecked: true });
        } catch (error) {
            // Clear session on auth failure (401/403); keep cached state only during temporary offline outage
            const status = error.response?.status;
            if (status === 401 || status === 403) {
                clearStoredSession();
                set({ user: null, token: null, theme, authChecked: true });
            } else {
                set({ user: cachedUser, token: storedToken || null, theme, authChecked: true });
            }
        }
    },

    setTheme: (theme) => {
        localStorage.setItem('theme', theme);
        document.documentElement.className = `theme-${theme}`;
        set({ theme });
    }
}));

export default useStore;
