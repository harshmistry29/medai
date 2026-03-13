import React from 'react';

export const Layout = ({ children }) => {
    return (
        <div className="relative w-full min-h-screen bg-[#0a0c10] text-[#f8fafc] overflow-x-hidden selection:bg-[#3b82f6]/30 selection:text-white font-sans">
            {/* Subtle Gradient Background */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-[#3b82f6]/10 blur-[120px] rounded-full" />
                <div className="absolute bottom-[20%] -right-[10%] w-[30%] h-[30%] bg-[#10b981]/5 blur-[100px] rounded-full" />
            </div>

            {/* Content Container */}
            <div className="relative z-10 w-full min-h-screen flex flex-col">
                {children}
            </div>
        </div>
    );
};
