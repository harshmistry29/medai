import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, User, LogOut, Menu } from 'lucide-react';
import ThemeSwitcher from './ThemeSwitcher';
import useStore from '../store/useStore';

const Navbar = () => {
    const { user, logout, aiMode, setAiMode } = useStore();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="fixed top-6 left-1/2 -translate-x-1/2 w-[95%] max-w-7xl z-50 bg-[var(--bg-card)]/70 backdrop-blur-2xl border border-white/5 rounded-[2rem] px-8 py-5 shadow-2xl transition-all duration-500 hover:border-[var(--accent)]/20 group">
            <div className="flex justify-between items-center">
                <Link to="/" className="flex items-center gap-3">
                    <div className="bg-[var(--accent)] p-2.5 rounded-xl group-hover:scale-110 group-hover:rotate-12 transition-all shadow-lg shadow-[var(--accent)]/20">
                        <Activity className="text-white w-6 h-6" />
                    </div>
                    <span className="text-2xl font-black text-[var(--text-main)] tracking-tighter uppercase italic">
                        HealthSense <span className="text-[var(--accent)]">AI</span>
                    </span>
                </Link>

                <div className="hidden md:flex items-center gap-10">
                    {(user?.role === 'doctor'
                        ? [
                            { name: 'Appointments', path: '/doctor-dashboard' },
                            { name: 'Patient Logs', path: '/doctor-patients' }
                        ]
                        : [
                            { name: 'Doctors', path: '/doctors' },
                            { name: 'Diagnostics', path: '/ai-check' },
                            { name: 'Wellness', path: '/wellness' },
                            { name: 'Console', path: '/dashboard' }
                        ]
                    ).map((item) => (
                        <Link
                            key={item.path}
                            to={item.path}
                            className="text-[0.6rem] font-black text-[var(--text-main)] uppercase tracking-[0.25em] hover:text-[var(--accent)] transition-all relative group/link opacity-60 hover:opacity-100"
                        >
                            {item.name}
                            <span className="absolute -bottom-1 left-0 w-0 h-[2px] bg-[var(--accent)] transition-all group-hover/link:w-full"></span>
                        </Link>
                    ))}
                </div>

                <div className="flex items-center gap-6">
                    <div className="hidden sm:flex items-center gap-3">
                        <ThemeSwitcher />
                        {user && (
                            <button
                                onClick={() => setAiMode(aiMode === 'api' ? 'local' : 'api')}
                                className={`px-4 py-2 rounded-xl text-[0.6rem] font-black uppercase tracking-widest transition-all shadow-md flex items-center gap-2 border border-white/10 ${aiMode === 'api' ? 'bg-indigo-500/90 hover:bg-indigo-500 text-white' : 'bg-emerald-500/90 hover:bg-emerald-500 text-white'}`}
                                title={aiMode === 'api' ? "Using Cloud API (Gemini)" : "Using Local AI (qwen 3.5:0.8b)"}
                            >
                                {aiMode === 'api' ? '☁️ Cloud' : '💻 Local'}
                            </button>
                        )}
                    </div>
                    {user ? (
                        <div className="flex items-center gap-4">
                            <Link
                                to="/dashboard"
                                className="group/profile relative p-1 bg-gradient-to-br from-[var(--accent)] to-indigo-500 rounded-2xl hover:scale-105 transition-all shadow-lg active:scale-95"
                            >
                                <div className="bg-[var(--bg-card)] rounded-[0.9rem] p-0.5">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--bg-accent)] overflow-hidden flex items-center justify-center font-black text-xs text-[var(--accent)] uppercase tracking-tighter">
                                        {user.avatar ? (
                                            <img src={user.avatar} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            user.name[0]
                                        )}
                                    </div>
                                </div>
                                {/* Tooltip or status dot */}
                                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-[var(--bg-card)] rounded-full shadow-sm"></div>
                            </Link>
                            <button
                                onClick={handleLogout}
                                className="p-3 bg-[var(--bg-accent)]/50 hover:bg-red-500/10 rounded-2xl text-[var(--text-muted)] hover:text-red-500 transition-all border border-[var(--text-muted)]/5 hover:border-red-500/20"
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
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
