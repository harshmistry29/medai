import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, Stethoscope, ShieldCheck } from 'lucide-react';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <div className="relative pt-48 pb-32 px-6 overflow-hidden bg-[var(--bg-page)]">
            {/* Dynamic Background Elements */}
            <div className="absolute top-0 right-[-10%] -z-10 w-[800px] h-[800px] bg-[var(--accent)]/10 blur-[150px] rounded-full animate-pulse" />
            <div className="absolute bottom-[-10%] left-[-10%] -z-10 w-[600px] h-[600px] bg-indigo-600/5 blur-[120px] rounded-full" />
            <div className="absolute top-[20%] left-[50%] -translate-x-1/2 -z-10 w-[1000px] h-[400px] bg-[var(--accent)]/5 skew-y-12 blur-[100px]" />

            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-12 gap-16 items-center">

                    {/* Left Column: Content */}
                    <div className="lg:col-span-7 relative z-10">
                        <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-[var(--bg-card)] border border-[var(--text-muted)]/10 text-[var(--accent)] text-xs font-black uppercase tracking-[0.2em] mb-10 shadow-xl backdrop-blur-md">
                            <div className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping"></div>
                            Next-Gen Medical Intelligence
                        </div>

                        <h1 className="text-7xl md:text-8xl font-black text-[var(--text-main)] mb-10 leading-[0.9] tracking-tighter">
                            THE <span className="italic">FUTURE</span> <br />
                            OF <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500">HUMAN</span> <br />
                            VITALITY
                        </h1>

                        <p className="text-xl md:text-2xl text-[var(--text-muted)] mb-12 max-w-xl leading-relaxed font-medium opacity-80">
                            Experience medical-grade AI diagnostics and elite specialist coordination in one unified ecosystem.
                        </p>

                        <div className="flex flex-wrap gap-6 text-sm">
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="px-10 py-5 bg-[var(--accent)] text-white rounded-[1.5rem] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 flex items-center gap-3 shadow-2xl shadow-[var(--accent)]/40 group"
                            >
                                Start Analysis <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </button>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-10 py-5 bg-[var(--bg-card)] text-[var(--text-main)] rounded-[1.5rem] font-black uppercase tracking-widest transition-all border border-[var(--text-muted)]/10 hover:bg-[var(--bg-accent)] flex items-center gap-3 shadow-xl backdrop-blur-lg"
                            >
                                Secure a Specialist
                            </button>
                        </div>

                        {/* Social Proof / Metrics */}
                        <div className="mt-20 pt-10 border-t border-[var(--text-muted)]/10 grid grid-cols-3 gap-12">
                            {[
                                { label: 'Active Users', val: '50K+' },
                                { label: 'Verified MDs', val: '1.2K' },
                                { label: 'Sync Rate', val: '99.8%' }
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
                        <div className="relative z-20 rounded-[3rem] p-1 bg-gradient-to-br from-[var(--accent)]/30 via-white/5 to-purple-500/20 shadow-[0_0_100px_-20px_var(--accent)] transition-transform duration-700 group-hover:scale-[1.02]">
                            <div className="relative rounded-[2.9rem] overflow-hidden bg-[var(--bg-card)] aspect-[4/5] shadow-inner">
                                <img
                                    src="https://images.unsplash.com/photo-1576089172869-4f5f6f315620?q=80&w=2070&auto=format&fit=crop"
                                    alt="Elite Medical Intelligence"
                                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-all duration-1000 group-hover:scale-110"
                                />

                                {/* Gradient Overlays */}
                                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-page)] via-transparent to-transparent opacity-60"></div>
                                <div className="absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/10 via-transparent to-transparent"></div>

                                {/* Floating Overlay UI: Health Index */}
                                <div className="absolute top-8 left-8 p-5 bg-[var(--bg-card)]/40 backdrop-blur-3xl rounded-3xl border border-white/10 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-1000">
                                    <div className="flex items-center gap-4">
                                        <div className="relative">
                                            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-500 tracking-tighter font-black text-xs border border-emerald-500/30">98%</div>
                                            <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full animate-ping"></div>
                                        </div>
                                        <div>
                                            <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest opacity-60 mb-0.5">VITALITY INDEX</div>
                                            <div className="text-xs font-black text-[var(--text-main)] italic uppercase tracking-tighter">OPTIMAL PROTOCOL</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Floating Overlay UI: Neural Link */}
                                <div className="absolute bottom-8 right-8 left-8 p-6 bg-black/40 backdrop-blur-3xl rounded-[2.5rem] border border-white/5 shadow-2xl group/card hover:bg-black/60 transition-all">
                                    <div className="flex items-start gap-4">
                                        <div className="bg-[var(--accent)]/20 p-4 rounded-2xl w-fit border border-[var(--accent)]/30">
                                            <Brain className="text-[var(--accent)] w-6 h-6 animate-pulse" />
                                        </div>
                                        <div>
                                            <h4 className="text-white font-black text-lg mb-1 tracking-tighter italic">NEURAL DIAGNOSTICS</h4>
                                            <p className="text-white/40 text-[10px] leading-relaxed font-bold uppercase tracking-widest">Biometric Synthesis Active</p>
                                            <div className="mt-4 h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                                <div className="h-full bg-gradient-to-r from-[var(--accent)] to-purple-500 w-[75%] animate-pulse"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Background Decoration */}
                        <div className="absolute -top-10 -right-10 w-64 h-64 bg-[var(--accent)]/10 rounded-full blur-[100px] -z-10 animate-pulse" />
                        <div className="absolute -bottom-10 -left-10 w-64 h-64 bg-purple-500/10 rounded-full blur-[100px] -z-10 border border-white/5" />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Hero;
