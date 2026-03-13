import React from 'react';

export const ExerciseGraphic = ({ exerciseName }) => {
    return (
        <div className="w-full h-full flex items-center justify-center text-[#3b82f6] p-8">
            <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-full h-full opacity-80 drop-shadow-[0_0_10px_rgba(0,243,255,0.5)]"
            >
                <circle cx="12" cy="12" r="10" />
                <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                <line x1="9" y1="9" x2="9.01" y2="9" />
                <line x1="15" y1="9" x2="15.01" y2="9" />
            </svg>
        </div>
    );
};
