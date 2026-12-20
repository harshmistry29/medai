import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useWorkoutStore } from '../store/gym/workoutStore';
import { TimerDisplay } from '../components/gym/TimerDisplay';
import { ExerciseDisplay } from '../components/gym/ExerciseDisplay';
import { Controls } from '../components/gym/Controls';
import { ProgressBar } from '../components/gym/ProgressBar';
import { LandingPage } from '../components/gym/LandingPage';
import { Layout } from '../components/gym/Layout';
import api, { invalidateApiCache } from '../utils/api';

const GymRoutine = () => {
    const navigate = useNavigate();
    const { init, cleanup, togglePlay, skip, restart, resetCurrentStep, status } = useWorkoutStore();
    const [hasStarted, setHasStarted] = useState(false);
    const [savingWorkout, setSavingWorkout] = useState(false);
    const [savedWorkout, setSavedWorkout] = useState(false);
    const [saveError, setSaveError] = useState(null);

    useEffect(() => {
        init();
        return () => cleanup();
    }, [init, cleanup]);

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

    const handleSaveToWellness = async () => {
        if (savingWorkout || savedWorkout) return;
        setSavingWorkout(true);
        setSaveError(null);
        try {
            const now = new Date();
            const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            await api.post('/wellness/workout', {
                type: 'Guided Gym Routine',
                duration: 35,
                caloriesBurned: 260,
                intensity: 'High',
                dateKey
            });
            invalidateApiCache('/wellness/today');
            setSavedWorkout(true);
        } catch (err) {
            setSaveError(err.response?.data?.message || 'Failed to sync session to Wellness.');
        } finally {
            setSavingWorkout(false);
        }
    };

    return (
        <Layout>
            {!hasStarted ? (
                <div className="w-full h-full transition-opacity duration-300 relative">
                    <button
                        onClick={() => navigate('/wellness')}
                        className="fixed top-6 left-6 z-30 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center gap-2 backdrop-blur-md border border-white/10"
                    >
                        <ArrowLeft size={14} /> Back to Wellness
                    </button>
                    <LandingPage onStart={() => setHasStarted(true)} />
                </div>
            ) : (
                <div className="flex flex-col min-h-screen w-full relative overflow-hidden bg-black transition-opacity duration-300">
                    <header className="absolute top-0 left-0 w-full p-8 md:p-12 flex justify-between items-start z-20 pointer-events-none">
                        <div className="flex flex-col gap-1 pointer-events-auto">
                            <span className="text-[10px] font-mono font-bold text-[#3b82f6] tracking-[0.3em] uppercase">Control System</span>
                            <div className="flex items-center gap-2">
                                <div className={`w-1.5 h-1.5 rounded-full ${status === 'running' ? 'bg-[#3b82f6]' : 'bg-red-500'}`} />
                                <span className="text-xs font-black text-white tracking-widest">{status === 'running' ? 'OPERATIONAL' : 'HALTED'}</span>
                            </div>
                        </div>
                        <button
                            onClick={() => navigate('/wellness')}
                            className="pointer-events-auto px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-mono uppercase tracking-widest flex items-center gap-2 border border-white/10"
                        >
                            <ArrowLeft size={12} /> Wellness
                        </button>
                    </header>

                    <ProgressBar />

                    <main className="flex-grow flex flex-col items-center justify-center w-full max-w-5xl mx-auto px-6 py-20 relative z-10">
                        {status === 'completed' ? (
                            <div className="flex flex-col items-center justify-center text-center space-y-6">
                                <div className="w-20 h-20 rounded-full bg-[#3b82f6]/10 flex items-center justify-center border border-[#3b82f6]/20 mb-2 shadow-2xl shadow-[#3b82f6]/20">
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="text-[#3b82f6]"><polyline points="20 6 9 17 4 12"></polyline></svg>
                                </div>
                                <h1 className="text-6xl md:text-8xl font-black uppercase text-white tracking-tighter italic">Done.</h1>
                                <p className="text-[#94a3b8] font-mono tracking-[0.2em] text-[10px] uppercase">Session completed</p>

                                {saveError && (
                                    <p className="text-xs text-red-400 font-bold">{saveError}</p>
                                )}

                                <div className="flex flex-wrap justify-center gap-4 pt-2">
                                    <button
                                        onClick={handleSaveToWellness}
                                        disabled={savingWorkout || savedWorkout}
                                        className="px-7 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest text-xs transition-colors shadow-xl flex items-center gap-2 disabled:opacity-70"
                                    >
                                        <CheckCircle2 size={16} />
                                        {savedWorkout ? 'Saved to Wellness Output' : savingWorkout ? 'Saving...' : 'Log 260 kcal to Wellness'}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setSavedWorkout(false);
                                            restart();
                                        }}
                                        className="px-7 py-4 bg-white text-black rounded-xl font-black uppercase tracking-widest text-xs hover:bg-gray-200 transition-colors shadow-xl"
                                    >
                                        Restart
                                    </button>
                                    <button
                                        onClick={() => navigate('/wellness')}
                                        className="px-7 py-4 bg-white/10 text-white border border-white/15 rounded-xl font-black uppercase tracking-widest text-xs hover:bg-white/20 transition-colors"
                                    >
                                        Back to Wellness
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center space-y-12 w-full">
                                <TimerDisplay />
                                <ExerciseDisplay />
                            </div>
                        )}
                    </main>

                    {status !== 'completed' && <Controls />}
                </div>
            )}
        </Layout>
    );
};

export default GymRoutine;
