import React from 'react';
import { useWorkoutStore } from '../../store/gym/workoutStore';
import { Play, Pause, SkipForward, RotateCcw, RotateCw } from 'lucide-react';

export const Controls = () => {
    const { status, togglePlay, skip, restart, resetCurrentStep } = useWorkoutStore();

    return (
        <div className="fixed bottom-12 left-0 w-full px-6 flex justify-center z-40">
            <div className="flex items-center gap-4 bg-[#11141b]/95 px-6 py-4 rounded-[32px] border border-white/10 shadow-2xl">
                <button
                    onClick={restart}
                    className="p-4 text-[#94a3b8] hover:text-white hover:bg-white/5 hover:scale-110 active:scale-90 transition-all rounded-full"
                    title="Restart Session"
                >
                    <RotateCcw size={20} />
                </button>

                <div className="w-[1px] h-8 bg-white/10 mx-2" />

                <button
                    onClick={resetCurrentStep}
                    className="p-4 text-[#94a3b8] hover:text-[#3b82f6] hover:scale-110 active:scale-90 transition-all rounded-full"
                    title="Restart Current Exercise"
                >
                    <RotateCw size={22} />
                </button>

                <button
                    onClick={togglePlay}
                    className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 shadow-xl ${status === 'running'
                        ? 'bg-transparent border-2 border-[#3b82f6] text-[#3b82f6] shadow-[#3b82f6]/20 hover:bg-[#3b82f6]/10'
                        : 'bg-white text-black hover:bg-gray-200 border-2 border-white shadow-white/10'
                        }`}
                >
                    {status === 'running' ? (
                        <Pause size={28} fill="currentColor" />
                    ) : (
                        <Play size={28} fill="currentColor" className="ml-1" />
                    )}
                </button>

                <button
                    onClick={skip}
                    className="p-4 text-[#94a3b8] hover:text-white hover:bg-white/5 hover:scale-110 active:scale-90 transition-all rounded-full group"
                    title="Next Step"
                >
                    <SkipForward size={20} fill="currentColor" className="group-hover:translate-x-0.5 transition-transform" />
                </button>
            </div>
        </div>
    );
};
