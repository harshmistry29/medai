import React, { useState, useRef, useEffect } from 'react';
import { Palette, Check } from 'lucide-react';
import useStore from '../store/useStore';

const themes = [
    { id: 'corporate', name: 'Corporate', colors: ['#0F172A', '#F1F5F9', '#2563EB'] },
    { id: 'midnight', name: 'Midnight', colors: ['#020617', '#0F172A', '#3B82F6'] },
    { id: 'noir', name: 'Noir Gold', colors: ['#0B0B0B', '#1C1C1C', '#C9A24D'] },
    { id: 'cloud', name: 'Soft Cloud', colors: ['#F6F8FB', '#FFFFFF', '#8FA3CC'] },
    { id: 'forest', name: 'Forest Clay', colors: ['#1E2D2F', '#3A5A40', '#A3B18A'] },
    { id: 'arctic', name: 'Arctic Blue', colors: ['#F8FAFC', '#FFFFFF', '#1E40AF'] },
    { id: 'neutral', name: 'Neutral', colors: ['#FFFFFF', '#FAFAFA', '#262626'] },
];

const ThemeSwitcher = () => {
    const { theme, setTheme } = useStore();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 hover:bg-white/10 rounded-full text-slate-300 hover:text-white transition-all flex items-center gap-2 group"
                title="Change Theme"
            >
                <Palette className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-12' : 'group-hover:rotate-12'}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-4 w-64 bg-slate-900 border border-white/10 rounded-3xl shadow-2xl p-4 z-[100] backdrop-blur-xl">
                    <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4 px-2">Select Theme</div>
                    <div className="grid gap-2">
                        {themes.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => {
                                    setTheme(t.id);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all ${theme === t.id ? 'bg-blue-600/20 border border-blue-500/50' : 'hover:bg-white/5 border border-transparent'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-1">
                                        {t.colors.map((c, i) => (
                                            <div key={i} className="w-4 h-4 rounded-full border border-black/20" style={{ backgroundColor: c }} />
                                        ))}
                                    </div>
                                    <span className={`text-sm font-bold ${theme === t.id ? 'text-white' : 'text-slate-400'}`}>
                                        {t.name}
                                    </span>
                                </div>
                                {theme === t.id && <Check className="w-4 h-4 text-blue-500" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ThemeSwitcher;
