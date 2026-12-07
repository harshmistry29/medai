import React from 'react';
import { useWorkoutStore } from '../../store/gym/workoutStore';

export const TimerDisplay = () => {
    const { remainingMs, status, currentStep, stepProgress } = useWorkoutStore();

    const totalSeconds = Math.ceil(remainingMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    const isRest = currentStep?.type === 'rest';

    return (
        <div className="relative flex flex-col items-center group mb-10">
            <div
                className={`font-black text-[7rem] md:text-[10rem] lg:text-[12rem] leading-[0.8] tracking-tighter tabular-nums select-none transition-colors duration-300 ${isRest ? 'text-[#94a3b8]/50' : 'text-white'}`}
                style={{ fontVariantNumeric: 'tabular-nums' }}
            >
                {formattedTime}
            </div>

            <div className="w-64 h-1.5 bg-white/5 rounded-full mt-8 overflow-hidden relative border border-white/5">
                <div
                    className={`h-full absolute left-0 top-0 rounded-full transition-[width] duration-100 ease-linear ${isRest ? 'bg-blue-400' : 'bg-[#3b82f6]'}`}
                    style={{ width: `${Math.min(100, Math.max(0, stepProgress * 100))}%` }}
                />
            </div>

            <div className="mt-6 flex flex-col items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10">
                    <span className={`w-1.5 h-1.5 rounded-full ${status === 'running' ? (isRest ? 'bg-blue-400' : 'bg-[#3b82f6]') : 'bg-red-500'}`} />
                    <span className="text-[10px] font-mono text-white tracking-[0.2em] uppercase font-bold">
                        {isRest ? 'RECOVERY ACTIVE' : (status === 'running' ? 'PERFORMANCE PHASE' : 'PAUSED')}
                    </span>
                </div>
            </div>
        </div>
    );
};
