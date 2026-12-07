import React, { useState, useRef, useEffect } from 'react';
import { Palette } from 'lucide-react';
import useStore from '../store/useStore';

const themes = [
    { id: 'corporate', name: 'Corporate', colors: ['#0F172A', '#F1F5F9', '#2563EB'] },
    { id: 'midnight', name: 'Black & Yellow', colors: ['#09090B', '#1B1B20', '#FACC15'] },
    { id: 'noir', name: 'Brutalist Paper', colors: ['#FFFBEB', '#111827', '#FFD33D'] },
    { id: 'cloud', name: 'Soft Cloud', colors: ['#F6F8FB', '#FFFFFF', '#8FA3CC'] },
    { id: 'forest', name: 'Forest Clay', colors: ['#1E2D2F', '#3A5A40', '#A3B18A'] },
    { id: 'arctic', name: 'Arctic Blue', colors: ['#F8FAFC', '#FFFFFF', '#1E40AF'] },
    { id: 'neutral', name: 'Neutral', colors: ['#FFFFFF', '#FAFAFA', '#262626'] }
];

const ThemeSwitcher = () => {
    const { theme, setTheme } = useStore();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        if (!isOpen) return;
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-3 bg-[var(--bg-accent)] hover:bg-[var(--accent)]/10 rounded-2xl text-[var(--text-muted)] hover:text-[var(--accent)] transition-all flex items-center gap-2 group border border-[var(--text-muted)]/10"
                title="Change Theme"
                aria-label="Change Theme"
            >
                <Palette className={`w-5 h-5 transition-transform ${isOpen ? 'rotate-12' : 'group-hover:rotate-12'}`} />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-6 w-72 bg-[var(--bg-card)] border border-[var(--text-muted)]/20 rounded-[2.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.3)] p-5 z-[100] backdrop-blur-3xl">
                    <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-6 px-3 opacity-60 flex items-center gap-2">
                        <div className="w-1 h-1 rounded-full bg-[var(--accent)]" />
                        Select Environment
                    </div>
                    <div className="grid gap-3">
                        {themes.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => {
                                    setTheme(t.id);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center justify-between p-4 rounded-3xl transition-all ${theme === t.id
                                    ? 'bg-[var(--accent)]/10 border border-[var(--accent)]/30'
                                    : 'hover:bg-[var(--bg-accent)] border border-transparent'
                                    }`}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="flex -space-x-1.5">
                                        {t.colors.map((c, i) => (
                                            <div key={i} className="w-5 h-5 rounded-full border-2 border-[var(--bg-card)] shadow-sm" style={{ backgroundColor: c }} />
                                        ))}
                                    </div>
                                    <span className={`text-sm font-black tracking-tight ${theme === t.id ? 'text-[var(--text-main)]' : 'text-[var(--text-main)] opacity-70'}`}>
                                        {t.name}
                                    </span>
                                </div>
                                {theme === t.id && <div className="w-2 h-2 rounded-full bg-[var(--accent)] shadow-[0_0_10px_var(--accent)]" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ThemeSwitcher;
