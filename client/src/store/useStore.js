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

const useStore = create((set) => ({
    user: safeReadUser(),
    token: localStorage.getItem('token') || null,
    aiMode: localStorage.getItem('aiMode') || 'api',
    theme: localStorage.getItem('theme') || 'midnight',
    loading: false,
    error: null,

    login: async (email, password) => {
        set({ loading: true, error: null });
        try {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            clearApiCache();

            const { data } = await api.post('/auth/login', { email, password });
            localStorage.setItem('user', JSON.stringify(data));
            localStorage.setItem('token', data.token);
            set({ user: data, token: data.token, loading: false });
        } catch (error) {
            set({ error: error.response?.data?.message || 'Login failed', loading: false });
        }
    },

    register: async (name, email, password, role, extraData = {}) => {
        set({ loading: true, error: null });
        try {
            clearApiCache();
            const { data } = await api.post('/auth/register', {
                name, email, password, role, ...extraData
            });
            localStorage.setItem('user', JSON.stringify(data));
            localStorage.setItem('token', data.token);
            set({ user: data, token: data.token, loading: false });
        } catch (error) {
            set({ error: error.response?.data?.message || 'Registration failed', loading: false });
        }
    },

    logout: () => {
        const theme = localStorage.getItem('theme') || 'midnight';
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        localStorage.removeItem('preselected_patient_id');
        clearApiCache();
        set({ user: null, token: null, error: null, theme });
    },

    checkAuth: () => {
        const user = safeReadUser();
        const token = localStorage.getItem('token');
        const theme = localStorage.getItem('theme') || 'midnight';

        document.documentElement.className = `theme-${theme}`;

        if (user && token) {
            set({ user, token, theme });
        } else {
            set({ user: null, token: null, theme });
        }
    },

    setTheme: (theme) => {
        localStorage.setItem('theme', theme);
        document.documentElement.className = `theme-${theme}`;
        set({ theme });
    },

    setAiMode: (mode) => {
        localStorage.setItem('aiMode', mode);
        set({ aiMode: mode });
    }
}));

export default useStore;
