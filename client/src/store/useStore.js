import { create } from 'zustand';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const useStore = create((set, get) => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    aiMode: localStorage.getItem('aiMode') || 'api',
    loading: false,
    error: null,

    login: async (email, password) => {
        set({ loading: true, error: null });
        try {
            // Explicitly clear stale data before login
            localStorage.removeItem('user');
            localStorage.removeItem('token');

            const { data } = await axios.post(`${API_URL}/auth/login`, { email, password });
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
            const { data } = await axios.post(`${API_URL}/auth/register`, {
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
        localStorage.clear(); // Complete wipe for safety
        set({ user: null, token: null });
        window.location.href = '/login'; // Hard redirect to clear any mem state
    },

    checkAuth: () => {
        const user = JSON.parse(localStorage.getItem('user'));
        const token = localStorage.getItem('token');
        const theme = localStorage.getItem('theme') || 'midnight';

        // Apply theme to document
        document.documentElement.className = `theme-${theme}`;

        if (user && token) {
            set({ user, token, theme });
        } else {
            set({ theme });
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

// Axios Interceptor for handling expired tokens
axios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            console.warn('Unauthorized access detected. Clearing local state...');
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            // We don't use useStore.getState().logout() because it might cause a loop if navigate is called here
            // Instead we just clear and redirect if we're not on the login/register page already
            if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
                window.location.href = '/login?expired=true';
            }
        }
        return Promise.reject(error);
    }
);

export default useStore;
