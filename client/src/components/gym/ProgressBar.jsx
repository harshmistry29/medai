import React from 'react';
import { useWorkoutStore } from '../../store/gym/workoutStore';

export const ProgressBar = () => {
    const { currentStep } = useWorkoutStore();

    if (!currentStep) return null;

    const progress = (currentStep.currentSet / currentStep.totalSets) * 100;

    return (
        <div className="fixed top-0 left-0 w-full h-1.5 bg-white/5 z-50 overflow-hidden">
            <div
                className={`h-full transition-all duration-300 ease-out ${currentStep.type === 'rest' ? 'bg-orange-500' : 'bg-[#3b82f6]'} opacity-90`}
                style={{ width: `${progress}%` }}
            />
        </div>
    );
};
