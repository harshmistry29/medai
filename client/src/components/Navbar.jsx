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
            { name: 'Console', path: '/dashboard' }
        ];

    const handleLogout = () => {
        setMobileOpen(false);
        logout();
        navigate('/login');
    };

    const profilePath = user?.role === 'doctor' ? '/doctor-dashboard' : '/dashboard';

    return (
        <nav className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-7xl z-50 bg-[var(--bg-card)]/90 backdrop-blur-md border border-[var(--border-color)] rounded-[2rem] px-8 py-5 shadow-2xl transition-all duration-300 hover:border-[var(--accent)]/30 group">
            <div className="flex justify-between items-center">
                <Link to="/" className="flex items-center gap-3">
                    <div className="bg-[var(--accent)] text-[var(--accent-text)] p-2.5 rounded-xl group-hover:scale-110 group-hover:rotate-12 transition-all shadow-lg shadow-[var(--accent)]/20">
                        <Activity className="w-6 h-6" />
                    </div>
                    <span className="text-2xl font-black text-[var(--text-main)] tracking-tighter uppercase italic">
                        Med<span className="text-[var(--accent)]">AI</span>
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-10">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`text-[0.6rem] font-black uppercase tracking-[0.25em] transition-all relative group/link ${isActive ? 'text-[var(--accent)] opacity-100' : 'text-[var(--text-main)] opacity-60 hover:opacity-100 hover:text-[var(--accent)]'}`}
                            >
                                {item.name}
                                <span className={`absolute -bottom-1 left-0 h-[2px] bg-[var(--accent)] transition-all ${isActive ? 'w-full' : 'w-0 group-hover/link:w-full'}`} />
                            </Link>
                        );
                    })}
                </div>

                <div className="flex items-center gap-4 md:gap-6">
                    <div className="hidden sm:flex items-center gap-3">
                        <ThemeSwitcher />
                        {user && (
                            <button
                                onClick={() => setAiMode(aiMode === 'api' ? 'local' : 'api')}
                                className={`px-4 py-2 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all shadow-md flex items-center gap-2 border border-white/10 ${aiMode === 'api' ? 'bg-indigo-500/90 hover:bg-indigo-500 text-white' : 'bg-emerald-500/90 hover:bg-emerald-500 text-white'}`}
                                title={aiMode === 'api' ? 'Using Cloud API (Gemini)' : 'Using Local AI (Ollama)'}
                            >
                                {aiMode === 'api' ? '☁️ Cloud' : '💻 Local'}
                            </button>
                        )}
                    </div>
                    {user ? (
                        <div className="flex items-center gap-3 md:gap-4">
                            <Link
                                to={profilePath}
                                className="group/profile relative p-1 bg-gradient-to-br from-[var(--accent)] to-indigo-500 rounded-2xl hover:scale-105 transition-all shadow-lg active:scale-95"
                                title={user.name}
                            >
                                <div className="bg-[var(--bg-card)] rounded-[0.9rem] p-0.5">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-accent)] overflow-hidden flex items-center justify-center font-black text-xs text-[var(--accent)] uppercase tracking-tighter">
                                        {user.avatar ? (
                                            <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            user.name?.[0] || 'U'
                                        )}
                                    </div>
                                </div>
                                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-[var(--bg-card)] rounded-full shadow-sm" />
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="p-3 bg-[var(--bg-accent)]/50 hover:bg-red-500/10 rounded-2xl text-[var(--text-muted)] hover:text-red-500 transition-all border border-[var(--border-color)] hover:border-red-500/30"
                                title="Log Out"
                                aria-label="Log Out"
                            >
                                <LogOut className="w-5 h-5" />
                            </button>
                        </div>
                    ) : (
                        <Link
                            to="/login"
                            className="px-8 py-3.5 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black text-[0.65rem] uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-xl"
                        >
                            Initialize
                        </Link>
                    )}

                    <button
                        onClick={() => setMobileOpen(!mobileOpen)}
                        className="md:hidden p-3 bg-[var(--bg-accent)]/60 rounded-2xl text-[var(--text-main)] border border-[var(--border-color)]"
                        aria-label="Toggle Menu"
                    >
                        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {mobileOpen && (
                <div className="md:hidden mt-4 pt-4 border-t border-[var(--border-color)]/40 flex flex-col gap-2">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                onClick={() => setMobileOpen(false)}
                                className={`px-4 py-2.5 rounded-xl text-[0.65rem] font-black uppercase tracking-widest ${isActive ? 'bg-[var(--accent)] text-[var(--accent-text)]' : 'text-[var(--text-main)] hover:bg-[var(--bg-accent)]/40'}`}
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
                                className={`px-4 py-2 rounded-xl text-[0.6rem] font-black uppercase tracking-widest text-white ${aiMode === 'api' ? 'bg-indigo-500' : 'bg-emerald-500'}`}
                            >
                                {aiMode === 'api' ? '☁️ Cloud' : '💻 Local'}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </nav>
    );
};

export default Navbar;
