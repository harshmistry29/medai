import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain } from 'lucide-react';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <div
            className="relative pt-32 pb-20 px-6 overflow-hidden bg-[var(--bg-page)]"
            style={{
                backgroundImage: 'radial-gradient(circle at 82% 20%, color-mix(in srgb, var(--accent) 12%, transparent), transparent 48%)'
            }}
        >
            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-12 gap-12 items-center">
                    {/* Left Column: Content */}
                    <div className="lg:col-span-7 relative z-10">
                        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-[var(--bg-card)] border border-[var(--text-muted)]/15 text-[var(--accent)] text-xs font-black uppercase tracking-[0.2em] mb-8 shadow-md">
                            <span className="w-2 h-2 rounded-full bg-[var(--accent)]" />
                            Next-Gen Medical Intelligence
                        </div>

                        <h1 className="text-5xl sm:text-6xl md:text-7xl font-black text-[var(--text-main)] mb-8 leading-[0.95] tracking-tighter">
                            THE <span className="italic">FUTURE</span> <br />
                            OF <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500">HUMAN</span> <br />
                            VITALITY
                        </h1>

                        <p className="text-lg md:text-xl text-[var(--text-muted)] mb-10 max-w-xl leading-relaxed font-medium opacity-85">
                            Instant ML symptom assessment, AI health guidance, personal wellness tracking, and specialist consultations in one fast workspace.
                        </p>

                        <div className="flex flex-wrap gap-4 text-sm">
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="px-8 py-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black uppercase tracking-widest transition-transform hover:scale-[1.03] active:scale-95 flex items-center gap-3 shadow-lg shadow-[var(--accent)]/25 group"
                            >
                                Start Analysis <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </button>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-8 py-4 bg-[var(--bg-card)] text-[var(--text-main)] rounded-2xl font-black uppercase tracking-widest transition-colors border border-[var(--text-muted)]/15 hover:bg-[var(--bg-accent)] flex items-center gap-3 shadow-md"
                            >
                                Find a Specialist
                            </button>
                        </div>

                        <div className="mt-14 pt-8 border-t border-[var(--text-muted)]/10 grid grid-cols-3 gap-8">
                            {[
                                { label: 'ML Symptoms', val: '132' },
                                { label: 'Conditions', val: '41' },
                                { label: 'AI Modes', val: 'Cloud + Local' }
                            ].map((s, i) => (
                                <div key={i}>
                                    <div className="text-2xl md:text-3xl font-black text-[var(--text-main)] mb-1 tracking-tighter">{s.val}</div>
                                    <div className="text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-[0.18em]">{s.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Right Column: Lightweight Visual Card */}
                    <div className="lg:col-span-5 relative group">
                        <div className="relative rounded-[2.5rem] p-1 bg-gradient-to-br from-[var(--accent)]/30 via-white/5 to-purple-500/20 shadow-2xl">
                            <div className="relative rounded-[2.4rem] overflow-hidden bg-[var(--bg-card)] aspect-[4/5]">
                                <img
                                    src="https://images.unsplash.com/photo-1576089172869-4f5f6f315620?q=75&w=800&auto=format&fit=crop"
                                    alt="MedAI Clinical Intelligence"
                                    loading="eager"
                                    decoding="async"
                                    className="w-full h-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                                />

                                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-page)]/90 via-transparent to-transparent"></div>

                                <div className="absolute top-6 left-6 px-4 py-3 bg-[var(--bg-card)]/90 rounded-2xl border border-white/10 shadow-lg flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 font-black text-xs border border-emerald-500/30">
                                        ML
                                    </div>
                                    <div>
                                        <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest">DIAGNOSTIC ENGINE</div>
                                        <div className="text-xs font-black text-[var(--text-main)] uppercase tracking-tight">READY</div>
                                    </div>
                                </div>

                                <div className="absolute bottom-6 right-6 left-6 p-5 bg-black/75 rounded-3xl border border-white/10 shadow-xl">
                                    <div className="flex items-center gap-4">
                                        <div className="bg-[var(--accent)]/20 p-3 rounded-xl border border-[var(--accent)]/30">
                                            <Brain className="text-[var(--accent)] w-6 h-6" />
                                        </div>
                                        <div>
                                            <h4 className="text-white font-black text-base tracking-tight">NEURAL DIAGNOSTICS</h4>
                                            <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest">Instant Triage & Wellness Sync</p>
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
