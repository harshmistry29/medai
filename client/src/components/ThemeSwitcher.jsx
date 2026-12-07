import React, { useState, useRef, useEffect } from 'react';
import { Palette } from 'lucide-react';
import useStore from '../store/useStore';

const themes = [
    { id: 'midnight', name: 'Black & Yellow', colors: ['#09090B', '#1B1B20', '#FACC15'] },
    { id: 'noir', name: 'Brutalist Paper', colors: ['#FFFBEB', '#111827', '#FFD33D'] },
    { id: 'corporate', name: 'Corporate', colors: ['#0F172A', '#F1F5F9', '#2563EB'] },
    { id: 'cloud', name: 'Soft Cloud', colors: ['#F0F4F8', '#FFFFFF', '#486581'] },
    { id: 'forest', name: 'Forest Clay', colors: ['#F2F2EB', '#354F52', '#2F5D50'] },
    { id: 'arctic', name: 'Arctic Blue', colors: ['#F8FAFC', '#FFFFFF', '#1E40AF'] },
    { id: 'neutral', name: 'Neutral', colors: ['#FFFFFF', '#FAFAFA', '#171717'] }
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
                className="p-2.5 bg-[var(--bg-accent)] hover:bg-[var(--accent)]/20 rounded-xl text-[var(--text-main)] transition-colors flex items-center gap-2 border border-[var(--border-color)]"
                title="Change Theme"
                aria-label="Change Theme"
            >
                <Palette className="w-5 h-5" />
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-3 w-64 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl shadow-2xl p-4 z-[100]">
                    <div className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.25em] mb-3 px-2">
                        Select Theme
                    </div>
                    <div className="grid gap-1.5">
                        {themes.map((t) => (
                            <button
                                key={t.id}
                                onClick={() => {
                                    setTheme(t.id);
                                    setIsOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl transition-colors ${theme === t.id
                                    ? 'bg-[var(--accent)]/20 border border-[var(--border-color)]'
                                    : 'hover:bg-[var(--bg-accent)] border border-transparent'
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex -space-x-1.5">
                                        {t.colors.map((c, i) => (
                                            <div key={i} className="w-4 h-4 rounded-full border border-[var(--border-color)]" style={{ backgroundColor: c }} />
                                        ))}
                                    </div>
                                    <span className={`text-xs font-bold ${theme === t.id ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>
                                        {t.name}
                                    </span>
                                </div>
                                {theme === t.id && <div className="w-2 h-2 rounded-full bg-[var(--accent)] border border-[var(--border-color)]" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ThemeSwitcher;
