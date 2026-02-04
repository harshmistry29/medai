import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Brain, Stethoscope, ShieldCheck } from 'lucide-react';

const Hero = () => {
    const navigate = useNavigate();

    return (
        <div className="relative pt-32 pb-20 px-6 overflow-hidden">
            {/* Background Glow */}
            <div className="absolute top-0 right-0 -z-10 w-[500px] h-[500px] bg-blue-600/20 blur-[120px] rounded-full" />
            <div className="absolute bottom-0 left-0 -z-10 w-[400px] h-[400px] bg-purple-600/10 blur-[100px] rounded-full" />

            <div className="max-w-7xl mx-auto">
                <div className="grid lg:grid-cols-2 gap-12 items-center">
                    <div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-sm font-medium mb-6">
                            <Brain className="w-4 h-4" />
                            AI-Powered Healthcare for everyone
                        </div>

                        <h1 className="text-6xl md:text-7xl font-bold text-white mb-6 leading-tight">
                            The Future of <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                                Personalized
                            </span> <br />
                            Telemedicine
                        </h1>

                        <p className="text-xl text-slate-400 mb-8 max-w-lg leading-relaxed">
                            Book appointments with top specialists and get instant health insights using our advanced AI-diagnostic tools.
                        </p>

                        <div className="flex flex-wrap gap-4">
                            <button
                                onClick={() => navigate('/ai-check')}
                                className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition-all transform hover:scale-105 flex items-center gap-2 shadow-lg shadow-blue-600/25"
                            >
                                Check Symptoms <ArrowRight className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => navigate('/doctors')}
                                className="px-8 py-4 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-bold transition-all border border-slate-700"
                            >
                                Find a Doctor
                            </button>
                        </div>

                        <div className="mt-12 grid grid-cols-3 gap-8">
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-white">50k+</span>
                                <span className="text-slate-500 text-sm uppercase tracking-wider">Patients</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-white">1.2k+</span>
                                <span className="text-slate-500 text-sm uppercase tracking-wider">Doctors</span>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-3xl font-bold text-white">99%</span>
                                <span className="text-slate-500 text-sm uppercase tracking-wider">Accuracy</span>
                            </div>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl bg-slate-900 group">
                            <div className="absolute inset-0 bg-gradient-to-tr from-blue-600/20 to-transparent pointer-events-none" />
                            <img
                                src="https://images.unsplash.com/photo-1576091160550-217359f4ecf8?q=80&w=2070&auto=format&fit=crop"
                                alt="Telemedicine"
                                className="w-full h-[500px] object-cover group-hover:scale-105 transition-transform duration-700"
                            />
                            <div className="absolute bottom-6 left-6 right-6 p-6 bg-slate-900/90 backdrop-blur-xl rounded-2xl border border-white/10">
                                <div className="flex items-center gap-4 mb-3">
                                    <div className="bg-blue-500/20 p-2 rounded-lg"><Stethoscope className="text-blue-400" /></div>
                                    <span className="text-white font-semibold">Instant Diagnostics</span>
                                </div>
                                <p className="text-slate-400 text-sm">Analyze your symptoms in seconds with our med-trained LLMs.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Hero;
