import React from 'react';
import { motion } from 'framer-motion';
import { Play, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const LandingPage = ({ onStart }) => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col items-center justify-center min-h-screen w-full px-6 max-w-5xl mx-auto relative">
            <button
                onClick={() => navigate('/wellness')}
                className="absolute top-10 left-6 flex items-center gap-2 text-[#94a3b8] hover:text-white transition-all font-black text-[10px] uppercase tracking-widest group"
            >
                <ChevronLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Back to Wellness
            </button>

            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="text-center space-y-6"
            >
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#3b82f6]/10 border border-[#3b82f6]/20 text-[#3b82f6] text-[10px] font-bold uppercase tracking-widest mb-4">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#3b82f6] animate-pulse" />
                    Elite Performance Protocol
                </div>

                <h1 className="text-6xl md:text-8xl font-black tracking-tight text-white leading-[1.1] uppercase italic">
                    Master Your <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#3b82f6] to-blue-400">Movement.</span>
                </h1>

                <p className="text-lg md:text-xl text-[#94a3b8] max-w-2xl mx-auto leading-relaxed font-medium opacity-80">
                    A professional-grade guided training system designed for athletes. Focus on form, precision, and peak performance.
                </p>

                <motion.div
                    className="pt-10 flex flex-col sm:flex-row items-center justify-center gap-6"
                >
                    <button
                        onClick={onStart}
                        className="group flex items-center gap-3 px-8 py-4 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all duration-300 shadow-xl shadow-[#3b82f6]/20 hover:shadow-[#3b82f6]/40"
                    >
                        <span>BEGIN PROTOCOL</span>
                        <Play size={18} fill="currentColor" className="group-hover:translate-x-1 transition-transform" />
                    </button>

                    <div className="text-[10px] font-mono text-[#94a3b8] uppercase tracking-[0.2em] animate-pulse font-bold">
                        System Ready // Waiting for Initialization
                    </div>
                </motion.div>
            </motion.div>

            {/* Bottom Info Overlay */}
            <div className="fixed bottom-10 left-0 w-full px-10 hidden md:flex justify-between items-center opacity-30 pointer-events-none">
                <div className="text-[10px] font-mono font-bold">ID: WORKOUT_CMD_E_1.0</div>
                <div className="text-[10px] font-mono font-bold">HealthSense AI NATIVE ADAPTATION</div>
            </div>
        </div>
    );
};
