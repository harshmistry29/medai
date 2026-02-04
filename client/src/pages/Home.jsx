import React from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import { Brain, Calendar, ShieldCheck, Zap } from 'lucide-react';

const Home = () => {
    const features = [
        {
            icon: <Brain className="w-8 h-8 text-blue-400" />,
            title: "AI Analysis",
            desc: "Instant symptom checking using medical-grade AI algorithms."
        },
        {
            icon: <Calendar className="w-8 h-8 text-purple-400" />,
            title: "Easy Booking",
            desc: "Quick and seamless appointment scheduling with top specialists."
        },
        {
            icon: <ShieldCheck className="w-8 h-8 text-emerald-400" />,
            title: "Secure & Private",
            desc: "Your medical data is encrypted and completely private with us."
        },
        {
            icon: <Zap className="w-8 h-8 text-orange-400" />,
            title: "Real-time Chat",
            desc: "Instant responses to your health queries with our MediBot."
        }
    ];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-200 selection:bg-blue-500/30">
            <Navbar />
            <Hero />

            {/* Features Grid */}
            <section className="py-24 px-6 relative">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16">
                        <h2 className="text-4xl font-bold text-white mb-4">Everything you need for your health</h2>
                        <p className="text-slate-400 max-w-2xl mx-auto">MedAI brings the latest technology to your fingertips, ensuring you get the best healthcare experience.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {features.map((f, i) => (
                            <div key={i} className="p-8 rounded-3xl bg-slate-900/50 border border-white/5 hover:border-blue-500/30 transition-all group">
                                <div className="mb-6 inline-block p-4 rounded-2xl bg-slate-800 group-hover:bg-blue-600/10 transition-colors">
                                    {f.icon}
                                </div>
                                <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
                                <p className="text-slate-400 leading-relaxed">{f.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="py-12 px-6 border-t border-white/5 bg-slate-950">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="flex items-center gap-2">
                        <span className="text-2xl font-bold text-white tracking-tight">Med<span className="text-blue-500">AI</span></span>
                    </div>
                    <div className="flex gap-8 text-slate-500 text-sm">
                        <a href="#" className="hover:text-white transition-colors">Terms</a>
                        <a href="#" className="hover:text-white transition-colors">Privacy</a>
                        <a href="#" className="hover:text-white transition-colors">Support</a>
                    </div>
                    <p className="text-slate-500 text-sm">&copy; 2026 MedAI Tech. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
};

export default Home;
