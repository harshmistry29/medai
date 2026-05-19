import React, { useState, useEffect } from 'react';
import { useWorkoutStore } from '../store/gym/workoutStore';
import { TimerDisplay } from '../components/gym/TimerDisplay';
import { ExerciseDisplay } from '../components/gym/ExerciseDisplay';
import { Controls } from '../components/gym/Controls';
import { ProgressBar } from '../components/gym/ProgressBar';
import { LandingPage } from '../components/gym/LandingPage';
import { Layout } from '../components/gym/Layout';
import { AnimatePresence, motion } from 'framer-motion';

const GymRoutine = () => {
    const { init, togglePlay, skip, restart, resetCurrentStep, status } = useWorkoutStore();
    const [hasStarted, setHasStarted] = useState(false);

    useEffect(() => {
        init();
    }, [init]);

    // Keyboard Controls
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.code === 'Space') {
                e.preventDefault();
                togglePlay();
            } else if (e.code === 'ArrowRight') {
                skip();
            } else if (e.code === 'KeyR') {
                resetCurrentStep();
            } else if (e.code === 'KeyS' && e.shiftKey) {
                restart();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [togglePlay, skip, restart, resetCurrentStep]);

    return (
        <Layout>
            <AnimatePresence mode="wait">
                {!hasStarted ? (
                    <motion.div
                        key="landing"
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full h-full"
                    >
                        <LandingPage onStart={() => setHasStarted(true)} />
                    </motion.div>
                ) : (
                    <motion.div
                        key="workout"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.8 }}
                        className="flex flex-col min-h-screen w-full relative overflow-hidden bg-black"
                    >
                        {/* Top Navigation / Status */}
                        <header className="absolute top-0 left-0 w-full p-8 md:p-12 flex justify-between items-start z-20 pointer-events-none">
                            <div className="flex flex-col gap-1 pointer-events-auto">
                                <span className="text-[10px] font-mono font-bold text-[#3b82f6] tracking-[0.3em] uppercase">Control System</span>
                                <div className="flex items-center gap-2">
                                    <div className={`w-1.5 h-1.5 rounded-full ${status === 'running' ? 'bg-[#3b82f6] shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-red-500'}`} />
                                    <span className="text-xs font-black text-white tracking-widest">{status === 'running' ? 'OPERATIONAL' : 'HALTED'}</span>
                                </div>
                            </div>
                            <div className="text-right hidden sm:block">
                                <span className="text-[10px] font-mono text-[#94a3b8] tracking-[0.2em] uppercase">Gym Elite v5.0 // HealthSense AI NATIVE</span>
                            </div>
                        </header>

                        <ProgressBar />

                        <main className="flex-grow flex flex-col items-center justify-center w-full max-w-5xl mx-auto px-6 py-20 relative z-10">
                            {status === 'completed' ? (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    className="flex flex-col items-center justify-center text-center space-y-8"
                                >
                                    <div className="w-20 h-20 rounded-full bg-[#3b82f6]/10 flex items-center justify-center border border-[#3b82f6]/20 mb-4 shadow-2xl shadow-[#3b82f6]/20">
                                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-[#3b82f6]"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                    </div>
                                    <h1 className="text-6xl md:text-8xl font-black uppercase text-white tracking-tighter italic">Done.</h1>
                                    <p className="text-[#94a3b8] font-mono tracking-[0.2em] text-[10px] uppercase">Session fully executed</p>
                                    <button
                                        onClick={() => restart()}
                                        className="px-8 py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest hover:bg-gray-200 transition-all shadow-xl"
                                    >
                                        RESET SYSTEM
                                    </button>
                                </motion.div>
                            ) : (
                                <div className="flex flex-col items-center space-y-12 w-full">
                                    <TimerDisplay />
                                    <ExerciseDisplay />
                                </div>
                            )}
                        </main>

                        {status !== 'completed' && <Controls />}
                    </motion.div>
                )}
            </AnimatePresence>
        </Layout>
    );
};

export default GymRoutine;
