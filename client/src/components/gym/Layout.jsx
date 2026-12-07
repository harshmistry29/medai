import React from 'react';

export const Layout = ({ children }) => {
    return (
        <div
            className="relative w-full min-h-screen bg-[#0a0c10] text-[#f8fafc] overflow-x-hidden selection:bg-[#3b82f6]/30 selection:text-white font-sans"
            style={{
                backgroundImage: 'radial-gradient(circle at 15% 15%, rgba(59,130,246,0.10), transparent 45%), radial-gradient(circle at 85% 80%, rgba(16,185,129,0.06), transparent 40%)'
            }}
        >
            <div className="relative z-10 w-full min-h-screen flex flex-col">
                {children}
            </div>
        </div>
    );
};
