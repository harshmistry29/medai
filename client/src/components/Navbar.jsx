import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Activity, LogOut, Menu, X } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import useStore from '../store/useStore';

const Navbar = () => {
    const { user, logout, aiMode, setAiMode } = useStore();
    const navigate = useNavigate();
    const location = useLocation();
    const [mobileOpen, setMobileOpen] = useState(false);

    const navItems = user?.role === 'doctor'
        ? [
            { name: 'Appointments', path: '/doctor-dashboard' },
            { name: 'Patient Logs', path: '/doctor-patients' }
        ]
        : [
            { name: 'Doctors', path: '/doctors' },
            { name: 'Diagnostics', path: '/ai-check' },
            { name: 'Wellness', path: '/wellness' },
            { name: 'Dashboard', path: '/dashboard' }
        ];

    const handleLogout = () => {
        setMobileOpen(false);
        logout();
        navigate('/login');
    };

    const profilePath = user?.role === 'doctor' ? '/doctor-dashboard' : '/dashboard';

    return (
        <nav className="fixed top-4 left-1/2 -translate-x-1/2 w-[95%] max-w-7xl z-50 bg-[var(--bg-card)]/95 border border-[var(--text-muted)]/15 rounded-2xl px-6 py-3.5 shadow-xl transition-colors duration-200">
            <div className="flex justify-between items-center">
                <Link to="/" className="flex items-center gap-3 group">
                    <div className="bg-[var(--accent)] text-[var(--accent-text)] p-2 rounded-xl group-hover:scale-105 transition-transform shadow-md shadow-[var(--accent)]/20">
                        <Activity className="w-5 h-5" />
                    </div>
                    <span className="text-xl font-black text-[var(--text-main)] tracking-tighter uppercase italic">
                        Med<span className="text-[var(--accent)]">AI</span>
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-8">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`text-[0.65rem] font-black uppercase tracking-[0.2em] transition-colors relative ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-main)] opacity-70 hover:opacity-100 hover:text-[var(--accent)]'}`}
                            >
                                {item.name}
                                {isActive && <span className="absolute -bottom-1.5 left-0 w-full h-[2px] bg-[var(--accent)] rounded-full" />}
                            </Link>
                        );
                    })}
                </div>

                <div className="flex items-center gap-3">
                    <div className="hidden sm:flex items-center gap-2.5">
                        <ThemeSwitcher />
                        {user && (
                            <button
                                onClick={() => setAiMode(aiMode === 'api' ? 'local' : 'api')}
                                className={`px-3.5 py-2 rounded-xl text-[0.65rem] font-black uppercase tracking-wider transition-colors shadow-sm flex items-center gap-1.5 border border-white/10 ${aiMode === 'api' ? 'bg-indigo-500 hover:bg-indigo-600 text-white' : 'bg-emerald-500 hover:bg-emerald-600 text-white'}`}
                                title={aiMode === 'api' ? 'Using Cloud API (Gemini)' : 'Using Local AI (Ollama)'}
                            >
                                {aiMode === 'api' ? 'Cloud' : 'Local'}
                            </button>
                        )}
                    </div>

                    {user ? (
                        <div className="flex items-center gap-2.5">
                            <Link
                                to={profilePath}
                                className="p-0.5 bg-gradient-to-br from-[var(--accent)] to-indigo-500 rounded-xl hover:scale-105 transition-transform"
                                title={user.name}
                            >
                                <div className="w-9 h-9 rounded-[0.65rem] bg-[var(--bg-card)] overflow-hidden flex items-center justify-center font-black text-xs text-[var(--accent)] uppercase">
                                    {user.avatar ? (
                                        <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                                    ) : (
                                        user.name?.[0] || 'U'
                                    )}
                                </div>
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="p-2.5 bg-[var(--bg-accent)]/60 hover:bg-red-500/15 rounded-xl text-[var(--text-muted)] hover:text-red-500 transition-colors border border-[var(--text-muted)]/10"
                                title="Log Out"
                                aria-label="Log Out"
                            >
                                <LogOut className="w-4 h-4" />
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="px-6 py-2.5 bg-[var(--text-main)] text-[var(--bg-page)] rounded-xl font-black text-[0.65rem] uppercase tracking-widest hover:opacity-90 transition-opacity shadow-md"
                        >
                            Sign In
                        </Link>
                    )}

                    <button
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="md:hidden p-2.5 bg-[var(--bg-accent)]/60 rounded-xl text-[var(--text-main)] border border-[var(--text-muted)]/10"
                        aria-label="Toggle Menu"
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {mobileOpen && (
                <div className="md:hidden mt-3 pt-3 border-t border-[var(--text-muted)]/15 flex flex-col gap-2">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setMobileOpen(false)}
                                className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-widest ${isActive ? 'bg-[var(--accent)]/15 text-[var(--accent)]' : 'text-[var(--text-main)] hover:bg-[var(--bg-accent)]/40'}`}
                            >
                                {item.name}
                            </Link>
                        );
                    })}
                    <div className="flex items-center justify-between pt-2 sm:hidden">
                        <ThemeSwitcher />
                        {user && (
                            <button
                                onClick={() => setAiMode(aiMode === 'api' ? 'local' : 'api')}
                                className={`px-3.5 py-2 rounded-xl text-[0.65rem] font-black uppercase tracking-wider text-white ${aiMode === 'api' ? 'bg-indigo-500' : 'bg-emerald-500'}`}
                            >
                                AI: {aiMode === 'api' ? 'Cloud' : 'Local'}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
