import React from 'react';
import { useWorkoutStore } from '../../store/gym/workoutStore';
import { motion, AnimatePresence } from 'framer-motion';

export const ExerciseDisplay = () => {
    const { currentStep, nextStep } = useWorkoutStore();

    if (!currentStep) return null;

    return (
        <div className="flex flex-col items-center text-center w-full max-w-4xl mx-auto px-4 pb-20">
            {/* Phase & Set Info - Compact */}
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-flex items-center gap-4 px-4 py-2 rounded-full bg-white/[0.03] border border-white/[0.05] shadow-inner mb-6"
            >
                <div className="flex flex-col items-center">
                    <span className="text-[8px] font-mono text-[#94a3b8] uppercase tracking-widest mb-0.5">Phase</span>
                    <span className="text-xs font-black text-white uppercase">{currentStep.phase}</span>
                </div>
                <div className="w-[1px] h-6 bg-white/10" />
                <div className="flex flex-col items-center">
                    <span className="text-[8px] font-mono text-[#94a3b8] uppercase tracking-widest mb-0.5">Set</span>
                    <span className="text-xs font-black text-white uppercase">{currentStep.currentSet} <span className="text-[#94a3b8]">/</span> {currentStep.totalSets}</span>
                </div>
            </motion.div>

            {/* Main Exercise Name - Rescaled */}
            <AnimatePresence mode='wait'>
                <motion.div
                    key={currentStep.exerciseName}
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    className="mb-8"
                >
                    <h1 className="text-4xl md:text-6xl lg:text-7xl font-black uppercase leading-[0.9] tracking-tighter text-white italic">
                        {currentStep.exerciseName}
                    </h1>
                    {currentStep.description && (
                        <p className="mt-4 text-[#94a3b8] max-w-lg mx-auto text-sm leading-relaxed font-medium opacity-80">
                            {currentStep.description}
                        </p>
                    )}
                </motion.div>
            </AnimatePresence>

            {/* Up Next - Compact */}
            {nextStep && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.3 }}
                    className="mt-6 pt-4 border-t border-white/[0.03] flex items-center gap-3"
                >
                    <span className="text-[9px] font-mono uppercase tracking-widest text-[#94a3b8]">Next Protocol:</span>
                    <span className="text-lg font-black uppercase tracking-tight text-white">
                        {nextStep.exerciseName}
                    </span>
                </motion.div>
            )}
        </div>
    );
};
