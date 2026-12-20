import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain } from 'lucide-react';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <div className="relative pt-44 pb-28 px-6 overflow-hidden bg-[var(--bg-page)]">
            {/* Subtle Radial Background Glows */}
            <div
                className="absolute inset-0 -z-10 pointer-events-none"
                style={{
                    backgroundImage:
                        'radial-gradient(circle at 85% 12%, color-mix(in srgb, var(--accent) 14%, transparent), transparent 45%), radial-gradient(circle at 10% 85%, rgba(99, 102, 241, 0.08), transparent 42%)'
                }}
            />

            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-12 gap-16 items-center">
                    {/* Left Column: Content */}
                    <div className="lg:col-span-7 relative z-10">
                        <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-[var(--bg-card)] border border-[var(--border-color)] text-[var(--accent)] text-xs font-black uppercase tracking-[0.2em] mb-10 shadow-xl">
                            <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping" />
                            Next-Gen Medical Intelligence
                        </div>

                        <h1 className="text-6xl sm:text-7xl md:text-8xl font-black text-[var(--text-main)] mb-10 leading-[0.9] tracking-tighter">
                            THE <span className="italic">FUTURE</span> <br />
                            OF <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500">HUMAN</span> <br />
                            VITALITY
                        </h1>

                        <p className="text-xl md:text-2xl text-[var(--text-muted)] mb-12 max-w-xl leading-relaxed font-medium opacity-85">
                            Symptom screening, vitals tracking, daily wellness planning, and doctor booking in one focused health portal.
                        </p>

                        <div className="flex flex-wrap gap-6 text-sm">
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="px-10 py-5 bg-[var(--accent)] text-[var(--accent-text)] rounded-[1.5rem] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 flex items-center gap-3 shadow-2xl shadow-[var(--accent)]/30 group"
                            >
                                Check Symptoms <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </button>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-10 py-5 bg-[var(--bg-card)] text-[var(--text-main)] rounded-[1.5rem] font-black uppercase tracking-widest transition-all border border-[var(--border-color)] hover:bg-[var(--bg-accent)] flex items-center gap-3 shadow-xl"
                            >
                                Find a Doctor
                            </button>
                        </div>

                        {/* Real Platform Capabilities */}
                        <div className="mt-20 pt-10 border-t border-[var(--border-color)]/50 grid grid-cols-3 gap-6 sm:gap-12">
                            {[
                                { label: 'Tracked Symptoms', val: '132' },
                                { label: 'Screened Conditions', val: '41' },
                                { label: 'Top Differential', val: 'Top 3' }
                            ].map((s, i) => (
                                <div key={i} className="group">
                                    <div className="text-3xl font-black text-[var(--text-main)] mb-1 group-hover:text-[var(--accent)] transition-colors tracking-tighter">{s.val}</div>
                                    <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.2em]">{s.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Column: Visual Component */}
                    <div className="lg:col-span-5 relative group">
                        <div className="relative z-20 rounded-[3rem] p-1 bg-gradient-to-br from-[var(--accent)]/30 via-white/10 to-purple-500/20 shadow-[0_0_80px_-20px_var(--accent)] transition-transform duration-700 group-hover:scale-[1.02]">
                            <div className="relative rounded-[2.9rem] overflow-hidden bg-[var(--bg-card)] aspect-[4/5] shadow-inner">
                                <img
                                    src="https://images.unsplash.com/photo-1576089172869-4f5f6f315620?q=75&w=900&auto=format&fit=crop"
                                    alt="Elite Medical Intelligence"
                                    loading="eager"
                                    decoding="async"
                                    className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-all duration-700 group-hover:scale-105"
                                />

                                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-page)] via-transparent to-transparent opacity-65" />
                                <div className="absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/10 via-transparent to-transparent" />

                                {/* Floating Overlay UI: Health Summary */}
                                <div className="absolute top-8 left-8 p-5 bg-[var(--bg-card)]/85 backdrop-blur-md rounded-3xl border border-white/15 shadow-2xl">
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 tracking-tighter font-black text-xs border border-emerald-500/30">ML</div>
                                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full animate-ping" />
                                        </div>
                                        <div>
                                            <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest opacity-80 mb-0.5">TRIAGE ENGINE</div>
                                            <div className="text-xs font-black text-[var(--text-main)] uppercase tracking-tight">TOP-3 SCREENING</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Floating Overlay UI: Symptom Check */}
                                <div className="absolute bottom-8 right-8 left-8 p-6 bg-black/70 backdrop-blur-md rounded-[2.5rem] border border-white/10 shadow-2xl">
                                    <div className="flex items-start gap-4">
                                        <div className="bg-[var(--accent)]/20 p-4 rounded-2xl w-fit border border-[var(--accent)]/30">
                                            <Brain className="text-[var(--accent)] w-6 h-6" />
                                        </div>
                                        <div className="flex-1">
                                            <h4 className="text-white font-black text-lg mb-1 tracking-tight italic">SYMPTOM SCREENING</h4>
                                            <p className="text-white/70 text-[10px] leading-relaxed font-bold uppercase tracking-widest">Informational Aid • Consult a Doctor</p>
                                            <div className="mt-4 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                                <div className="h-full bg-gradient-to-r from-[var(--accent)] to-purple-500 w-[75%]" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Hero;
