import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, User, LogOut, Menu } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import useStore from '../store/useStore';

const Navbar = () => {
    const { user, logout } = useStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="fixed top-0 w-full z-50 bg-[var(--bg-card)]/80 backdrop-blur-md border-b border-[var(--text-muted)]/10 px-6 py-4 transition-colors duration-300">
            <div className="max-w-7xl mx-auto flex justify-between items-center">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-[var(--accent)] p-2 rounded-lg group-hover:rotate-12 transition-transform">
                        <Activity className="text-white w-6 h-6" />
                    </div>
                    <span className="text-2xl font-bold text-[var(--text-main)] tracking-tight">Med<span className="text-[var(--accent)]">AI</span></span>
                </Link>

                <div className="hidden md:flex items-center gap-8">
                    <Link to="/doctors" className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">Find Doctors</Link>
                    <Link to="/ai-check" className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">AI Symptom Check</Link>
                    <Link to="/wellness" className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">Wellness</Link>
                    <Link to="/dashboard" className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors">Dashboard</Link>
                </div>

                <div className="flex items-center gap-4">
                    <ThemeSwitcher />
                    {user ? (
                        <div className="flex items-center gap-4">
                            <span className="text-[var(--text-muted)] hidden sm:inline">Hi, {user.name}</span>
                            <button
                                onClick={handleLogout}
                                className="p-2 hover:bg-white/10 rounded-full text-[var(--text-muted)] hover:text-red-400 transition-colors"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="px-6 py-2 bg-[var(--accent)] hover:opacity-90 text-white rounded-full font-medium transition-all transform hover:scale-105 shadow-lg shadow-[var(--accent)]/20"
                        >
                            Get Started
                        </Link>
                    )}
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
