import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, User, LogOut, Menu } from 'lucide-react';
import useStore from '../store/useStore';

const Navbar = () => {
    const { user, logout } = useStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="fixed top-0 w-full z-50 bg-slate-900/80 backdrop-blur-md border-b border-white/10 px-6 py-4">
            <div className="max-w-7xl mx-auto flex justify-between items-center">
                <Link to="/" className="flex items-center gap-2 group">
                    <div className="bg-blue-600 p-2 rounded-lg group-hover:rotate-12 transition-transform">
                        <Activity className="text-white w-6 h-6" />
                    </div>
                    <span className="text-2xl font-bold text-white tracking-tight">Med<span className="text-blue-500">AI</span></span>
                </Link>

                <div className="hidden md:flex items-center gap-8">
                    <Link to="/doctors" className="text-slate-300 hover:text-white transition-colors">Find Doctors</Link>
                    <Link to="/ai-check" className="text-slate-300 hover:text-white transition-colors">AI Symptom Check</Link>
                    <Link to="/wellness" className="text-slate-300 hover:text-white transition-colors">Wellness</Link>
                    <Link to="/dashboard" className="text-slate-300 hover:text-white transition-colors">Dashboard</Link>
                </div>

                <div className="flex items-center gap-4">
                    {user ? (
                        <div className="flex items-center gap-4">
                            <span className="text-slate-300 hidden sm:inline">Hi, {user.name}</span>
                            <button
                                onClick={handleLogout}
                                className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-red-400 transition-colors"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-medium transition-all transform hover:scale-105"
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
