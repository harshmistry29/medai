import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, Stethoscope, ShieldCheck } from 'lucide-react';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <div className="relative pt-32 pb-20 px-6 overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-[var(--accent)]/10 blur-[120px] rounded-full" />
            <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-purple-600/5 blur-[100px] rounded-full" />

            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--accent)] text-sm font-medium mb-6">
                            <Brain className="w-4 h-4" />
                            AI-Powered Healthcare for everyone
                        </div>

                        <h1 className="text-6xl md:text-7xl font-bold text-[var(--text-main)] mb-6 leading-tight">
                            The Future of <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-cyan-300">
                                Personalized
                            </span> <br />
                            Telemedicine
                        </h1>

                        <p className="text-xl text-[var(--text-muted)] mb-8 max-w-lg leading-relaxed">
                            Book appointments with top specialists and get instant health insights using our advanced AI-diagnostic tools.
                        </p>

                        <div className="flex flex-wrap gap-4">
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="px-8 py-4 bg-[var(--accent)] hover:opacity-90 text-white rounded-2xl font-bold transition-all transform hover:scale-105 flex items-center gap-2 shadow-lg shadow-[var(--accent)]/25"
                            >
                                Check Symptoms <ArrowRight className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-8 py-4 bg-[var(--bg-accent)] hover:bg-[var(--bg-card)] text-[var(--text-main)] rounded-2xl font-bold transition-all border border-[var(--text-muted)]/20"
                            >
                                Find a Doctor
                            </button>
                        </div>

                        <div className="mt-12 grid grid-cols-3 gap-8">
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-[var(--text-main)]">50k+</span>
                                <span className="text-[var(--text-muted)] text-sm uppercase tracking-wider">Patients</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-[var(--text-main)]">1.2k+</span>
                                <span className="text-[var(--text-muted)] text-sm uppercase tracking-wider">Doctors</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-[var(--text-main)]">99%</span>
                                <span className="text-[var(--text-muted)] text-sm uppercase tracking-wider">Accuracy</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="relative rounded-3xl overflow-hidden border border-[var(--text-muted)]/10 shadow-2xl bg-[var(--bg-card)] group">
                            <div className="absolute inset-0 bg-gradient-to-tr from-[var(--accent)]/20 to-transparent pointer-events-none" />
                            <img
                                src="https://images.unsplash.com/photo-1576091160550-217359f4ecf8?q=80&w=2070&auto=format&fit=crop"
                                alt="Telemedicine"
                                className="w-full h-[500px] object-cover group-hover:scale-105 transition-transform duration-700"
                            />
                            <div className="absolute bottom-6 left-6 right-6 p-6 bg-[var(--bg-card)]/90 backdrop-blur-xl rounded-2xl border border-[var(--text-muted)]/10">
                                <div className="flex items-center gap-4 mb-3">
                                    <div className="bg-[var(--accent)]/20 p-2 rounded-lg"><Stethoscope className="text-[var(--accent)]" /></div>
                                    <span className="text-[var(--text-main)] font-semibold">Instant Diagnostics</span>
                                </div>
                                <p className="text-[var(--text-muted)] text-sm">Analyze your symptoms in seconds with our med-trained LLMs.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Hero;
