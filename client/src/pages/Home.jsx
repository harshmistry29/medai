import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import { Brain, Calendar, ShieldCheck, Zap } from 'lucide-react';

const Home = () => {
    const navigate = useNavigate();
    const features = [
        {
            icon: <Brain className="w-8 h-8 text-blue-400" />,
            title: 'Symptom Screening',
            desc: 'Get top-3 differential matches across 41 conditions from 132 symptoms with precautions and history.'
        },
        {
            icon: <Calendar className="w-8 h-8 text-purple-400" />,
            title: 'Easy Booking',
            desc: 'Schedule video or in-person appointments with live slot availability and digital prescriptions.'
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-emerald-400" />,
            title: 'Role-Based Privacy',
            desc: 'Doctors only access vitals for patients who have booked with them. Sessions use HttpOnly cookies.'
        },
        {
            icon: <Zap className="w-8 h-8 text-orange-400" />,
            title: 'Streaming MediBot',
            desc: 'Fast Gemini-powered health guidance with emergency red-flag alerts and vitals context.'
        }
    ];

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />
            <Hero />

            {/* Features Ecosystem */}
            <section className="py-28 px-6 relative overflow-hidden">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-end mb-20 gap-8">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.3em] mb-4">
                                <Zap size={14} /> System Capabilities
                            </div>
                            <h2 className="text-5xl md:text-6xl font-black text-[var(--text-main)] leading-none tracking-tighter">
                                EVERYTHING YOU NEED <br />
                                <span className="text-[var(--text-muted)] opacity-50">FOR PEAK PERFORMANCE</span>
                            </h2>
                        </div>
                        <p className="text-[var(--text-muted)] max-w-sm text-lg font-medium opacity-80 pb-2 border-l-2 border-[var(--accent)] pl-6">
                            Integrating advanced silicon logic with human biological expertise.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {features.map((f, i) => (
                            <div key={i} className="group p-1 bg-gradient-to-b from-white/15 to-transparent rounded-[2.5rem] hover:from-[var(--accent)]/40 transition-all duration-500">
                                <div className="h-full p-8 rounded-[2.4rem] bg-[var(--bg-card)] border border-[var(--border-color)] relative overflow-hidden shadow-xl">
                                    <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform">
                                        {React.cloneElement(f.icon, { size: 120 })}
                                    </div>

                                    <div className="mb-10 inline-flex p-5 rounded-[1.5rem] bg-[var(--bg-accent)]/60 text-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-text)] transition-all shadow-xl">
                                        {f.icon}
                                    </div>
                                    <h3 className="text-2xl font-black text-[var(--text-main)] mb-4 tracking-tight">{f.title}</h3>
                                    <p className="text-[var(--text-muted)] leading-relaxed font-medium opacity-80 group-hover:opacity-100 transition-opacity">{f.desc}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Premium CTA Section */}
            <section className="px-6 py-20">
                <div className="max-w-7xl mx-auto rounded-[3rem] p-16 md:p-24 bg-gradient-to-br from-[var(--bg-card)] via-[var(--bg-card)] to-[var(--accent)]/10 border border-[var(--border-color)] relative overflow-hidden text-center shadow-2xl">
                    <div className="relative z-10 max-w-3xl mx-auto">
                        <h2 className="text-4xl md:text-6xl font-black text-[var(--text-main)] mb-8 tracking-tighter">READY TO GET STARTED?</h2>
                        <p className="text-xl text-[var(--text-muted)] mb-12 font-medium opacity-80">Create your free patient or doctor account to track vitals, screen symptoms, and manage visits.</p>
                        <button onClick={() => navigate('/register')} className="px-12 py-6 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-2xl">
                            Create Free Account
                        </button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-20 px-6 border-t border-[var(--border-color)]/40 bg-[var(--bg-page)]">
                <div className="max-w-7xl mx-auto">
                    <div className="grid md:grid-cols-4 gap-12 mb-20">
                        <div className="col-span-2">
                            <span className="text-3xl font-black text-[var(--text-main)] tracking-tighter mb-6 block">MED<span className="text-[var(--accent)]">AI</span></span>
                            <p className="text-[var(--text-muted)] max-w-sm font-medium opacity-75">Informational health screening, personal vitals tracking, and appointment management. Not a substitute for professional medical diagnosis or emergency care.</p>
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-xs font-black text-[var(--text-main)] uppercase tracking-[0.2em] mb-6">Features</h4>
                            <Link to="/ai-check" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Symptom Check</Link>
                            <Link to="/doctors" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Find a Doctor</Link>
                            <Link to="/wellness" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Wellness Hub</Link>
                        </div>
                        <div className="space-y-4">
                            <h4 className="text-xs font-black text-[var(--text-main)] uppercase tracking-[0.2em] mb-6">Account</h4>
                            <Link to="/dashboard" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Dashboard</Link>
                            <Link to="/gym" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Gym Routine</Link>
                            <Link to="/login" className="block text-sm text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors font-bold">Sign In</Link>
                        </div>
                    </div>
                    <div className="pt-10 border-t border-[var(--border-color)]/30 flex flex-col md:flex-row justify-between items-center gap-6">
                        <p className="text-[var(--text-muted)] text-[0.65rem] font-black uppercase tracking-widest opacity-60">&copy; 2026 MedAI+ • Educational &amp; Informational Health Platform</p>
                        <div className="flex gap-8">
                            <Zap className="text-[var(--text-muted)] opacity-30 hover:opacity-100 transition-opacity" size={20} />
                            <ShieldCheck className="text-[var(--text-muted)] opacity-30 hover:opacity-100 transition-opacity" size={20} />
                            <Brain className="text-[var(--text-muted)] opacity-30 hover:opacity-100 transition-opacity" size={20} />
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
};

export default Home;
