import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import { Brain, Calendar, ShieldCheck, Zap } from 'lucide-react';

const Home = () => {
    const navigate = useNavigate();
    const features = [
        {
            icon: <Brain className="w-7 h-7 text-blue-400" />,
            title: 'ML Symptom Check',
            desc: 'Evaluates 132 symptoms across 41 conditions with instant guidance, precautions, and diet plans.'
        },
        {
            icon: <Calendar className="w-7 h-7 text-purple-400" />,
            title: 'Easy Booking',
            desc: 'Search verified specialists by specialty or location and schedule consultations cleanly.'
        },
        {
            icon: <ShieldCheck className="w-7 h-7 text-emerald-400" />,
            title: 'Vitals & Wellness',
            desc: 'Monitor blood pressure, glucose, BMI, daily nutrition macros, workouts, and habits.'
        },
        {
            icon: <Zap className="w-7 h-7 text-orange-400" />,
            title: 'MediBot Assistant',
            desc: 'Switch seamlessly between Cloud Gemini AI and local offline Ollama intelligence.'
        }
    ];

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-200">
            <Navbar />
            <Hero />

            {/* Features Ecosystem */}
            <section className="py-20 px-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-14 gap-6">
                        <div className="max-w-2xl">
                            <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.25em] mb-3">
                                <Zap size={14} /> Core Capabilities
                            </div>
                            <h2 className="text-4xl md:text-5xl font-black text-[var(--text-main)] leading-none tracking-tighter">
                                EVERYTHING YOU NEED <br />
                                <span className="text-[var(--text-muted)] opacity-60">IN ONE PLACE</span>
                            </h2>
                        </div>
                        <p className="text-[var(--text-muted)] max-w-sm text-base font-medium opacity-85 border-l-2 border-[var(--accent)] pl-5">
                            Fast clinical triage, biometric tracking, and specialist scheduling without clutter.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {features.map((f, i) => (
                            <div key={i} className="p-7 rounded-3xl bg-[var(--bg-card)] border border-[var(--text-muted)]/10 hover:border-[var(--accent)]/40 transition-colors shadow-lg">
                                <div className="mb-6 inline-flex p-4 rounded-2xl bg-[var(--bg-accent)]/60 text-[var(--accent)]">
                                    {f.icon}
                                </div>
                                <h3 className="text-xl font-black text-[var(--text-main)] mb-3 tracking-tight">{f.title}</h3>
                                <p className="text-sm text-[var(--text-muted)] leading-relaxed font-medium">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section className="px-6 py-12">
                <div className="max-w-7xl mx-auto rounded-[2.5rem] p-12 md:p-16 bg-gradient-to-br from-[var(--bg-card)] to-[var(--accent)]/10 border border-[var(--text-muted)]/10 text-center shadow-xl">
                    <div className="max-w-2xl mx-auto">
                        <h2 className="text-3xl md:text-5xl font-black text-[var(--text-main)] mb-5 tracking-tighter">READY TO GET STARTED?</h2>
                        <p className="text-lg text-[var(--text-muted)] mb-8 font-medium">Create an account to track your biometrics, run symptom checks, and book doctors.</p>
                        <button onClick={() => navigate('/register')} className="px-10 py-4 bg-[var(--text-main)] text-[var(--bg-page)] rounded-2xl font-black uppercase tracking-widest hover:scale-[1.03] active:scale-95 transition-transform shadow-xl">
                            Create Account
                        </button>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 px-6 border-t border-[var(--text-muted)]/10 bg-[var(--bg-page)]">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
                    <div>
                        <span className="text-2xl font-black text-[var(--text-main)] tracking-tighter block mb-2">MED<span className="text-[var(--accent)]">AI</span></span>
                        <p className="text-sm text-[var(--text-muted)] max-w-xs font-medium opacity-75">Informational clinical triage, wellness tracking, and doctor booking platform.</p>
                    </div>
                    <div className="flex flex-wrap gap-6 text-xs font-black uppercase tracking-widest text-[var(--text-muted)]">
                        <Link to="/ai-check" className="hover:text-[var(--accent)] transition-colors">Diagnostics</Link>
                        <Link to="/doctors" className="hover:text-[var(--accent)] transition-colors">Doctors</Link>
                        <Link to="/wellness" className="hover:text-[var(--accent)] transition-colors">Wellness</Link>
                        <Link to="/dashboard" className="hover:text-[var(--accent)] transition-colors">Dashboard</Link>
                    </div>
                    <p className="text-[var(--text-muted)] text-xs font-bold opacity-50">&copy; 2026 MedAI</p>
                </div>
            </footer>
        </div>
    );
};

export default Home;
