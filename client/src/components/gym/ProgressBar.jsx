import React from 'react';
import { useWorkoutStore } from '../../store/gym/workoutStore';
import { motion } from 'framer-motion';

export const ProgressBar = () => {
    const { currentStep } = useWorkoutStore();

    if (!currentStep) return null;

    const progress = (currentStep.currentSet / currentStep.totalSets) * 100;

    return (
        <div className="fixed top-0 left-0 w-full h-1.5 bg-white/5 z-50 overflow-hidden">
            <motion.div
                className={`h-full ${currentStep.type === 'rest' ? 'bg-orange-500' : 'bg-[#3b82f6]'} shadow-[0_0_15px_currentColor] opacity-80`}
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            />
        </div>
    );
};
