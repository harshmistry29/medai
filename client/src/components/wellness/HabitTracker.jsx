import React, { useState, useEffect, useCallback } from 'react';
import {
    Plus, Trash2, Circle, Flame, Check, X, Target, Heart,
    Apple, Dumbbell, LayoutDashboard, Activity, Stethoscope, AlertCircle
} from 'lucide-react';
import api from '../../utils/api';
import HabitHeatmap from './HabitHeatmap';

const CATEGORY_ICONS = {
    Medical: <Heart size={16} className="text-red-500" />,
    Diet: <Apple size={16} className="text-orange-500" />,
    Exercise: <Dumbbell size={16} className="text-blue-500" />,
    Other: <Target size={16} className="text-[var(--accent)]" />
};

const SUGGESTIONS = [
    { title: 'Take Morning Medication', category: 'Medical' },
    { title: 'Drink 2L Water', category: 'Diet' },
    { title: 'No Sugar Today', category: 'Diet' },
    { title: '30min Cardio', category: 'Exercise' },
    { title: 'Stretch Routine', category: 'Exercise' }
];

const getTodayStr = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
};

// Normalize DB habit array logs to the { 'YYYY-MM-DD': true } shape expected by HabitHeatmap
const toLogMap = (logs) => {
    if (!logs) return {};
    if (!Array.isArray(logs)) return logs;
    const map = {};
    for (const d of logs) map[d] = true;
    return map;
};

const HabitTracker = ({ onClose }) => {
    const [habits, setHabits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [newHabit, setNewHabit] = useState('');
    const [newCategory, setNewCategory] = useState('Medical');
    const [activeTab, setActiveTab] = useState('dashboard');
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const fetchHabits = useCallback(async (signal) => {
        setError(null);
        try {
            const { data } = await api.get('/wellness/habits', { signal });
            setHabits(Array.isArray(data) ? data : []);
        } catch (err) {
            if (err.name !== 'AbortError' && err.name !== 'CanceledError') {
                setError(err.response?.data?.message || 'Unable to load habits from server.');
            }
        } finally {
            if (!signal?.aborted) setLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        fetchHabits(controller.signal);
        return () => controller.abort();
    }, [fetchHabits]);

    const createHabit = async (title, category) => {
        const cleanTitle = String(title || '').trim();
        if (!cleanTitle) return;
        setError(null);
        try {
            const { data } = await api.post('/wellness/habits', { title: cleanTitle, category });
            setHabits((prev) => [...prev, data]);
            setNewHabit('');
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to add habit.');
        }
    };

    const addHabit = (e) => {
        e.preventDefault();
        createHabit(newHabit, newCategory);
    };

    const deleteHabit = async (id) => {
        setBusyId(id);
        setError(null);
        try {
            await api.delete(`/wellness/habits/${id}`);
            setHabits((prev) => prev.filter((h) => h._id !== id));
            setConfirmDeleteId(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to delete habit.');
        } finally {
            setBusyId(null);
        }
    };

    const toggleLog = async (id) => {
        const todayStr = getTodayStr();
        setBusyId(id);
        setError(null);
        try {
            const { data } = await api.post(`/wellness/habits/${id}/toggle`, { date: todayStr });
            setHabits((prev) => prev.map((h) => (h._id === id ? data : h)));
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update habit log.');
        } finally {
            setBusyId(null);
        }
    };

    const calculateStreak = (logMap) => {
        if (!logMap || Object.keys(logMap).length === 0) return 0;

        let streak = 0;
        const checkDate = new Date();
        const todayStr = getTodayStr();

        if (!logMap[todayStr]) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
            if (!logMap[yesterdayStr]) return 0;
        }

        while (true) {
            const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
            if (logMap[dateStr]) {
                streak += 1;
                checkDate.setDate(checkDate.getDate() - 1);
            } else {
                break;
            }
        }
        return streak;
    };

    const heatmapHabits = habits.map((h) => ({ ...h, id: h._id, logs: toLogMap(h.logs) }));

    return (
        <div className="w-full flex flex-col h-full">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <h2 className="text-3xl font-black text-[var(--text-main)] uppercase tracking-tighter">Wellness Habits</h2>
                    <p className="text-[var(--text-muted)] text-xs font-bold uppercase tracking-widest mt-1">
                        Cloud-synced medical, diet, and exercise routines
                    </p>
                </div>
                {onClose && (
                    <button onClick={onClose} className="p-2 bg-[var(--bg-accent)] rounded-full hover:scale-110 transition-all text-[var(--text-muted)] hover:text-white">
                        <X size={24} />
                    </button>
                )}
            </div>

            {error && (
                <div className="mb-4 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-500 text-xs font-bold flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            <div className="flex gap-4 mb-6 border-b border-white/5 pb-2">
                <button
                    onClick={() => setActiveTab('dashboard')}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all border-b-2 ${activeTab === 'dashboard' ? 'text-[var(--accent)] border-[var(--accent)]' : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]'}`}
                >
                    <LayoutDashboard size={16} /> Daily Log
                </button>
                <button
                    onClick={() => setActiveTab('heatmap')}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-bold uppercase tracking-widest transition-all border-b-2 ${activeTab === 'heatmap' ? 'text-[var(--accent)] border-[var(--accent)]' : 'text-[var(--text-muted)] border-transparent hover:text-[var(--text-main)]'}`}
                >
                    <Activity size={16} /> Heatmap
                </button>
            </div>

            {activeTab === 'dashboard' ? (
                <>
                    <form onSubmit={addHabit} className="flex gap-3 mb-6 flex-wrap">
                        <input
                            type="text"
                            value={newHabit}
                            onChange={(e) => setNewHabit(e.target.value)}
                            placeholder="New Habit (e.g., Take Vitamins)"
                            maxLength={120}
                            className="flex-1 min-w-[200px] bg-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none"
                        />
                        <select
                            value={newCategory}
                            onChange={(e) => setNewCategory(e.target.value)}
                            className="bg-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none"
                        >
                            <option value="Medical">Medical</option>
                            <option value="Diet">Diet</option>
                            <option value="Exercise">Exercise</option>
                            <option value="Other">Other</option>
                        </select>
                        <button type="submit" className="px-6 py-4 bg-[var(--accent)] text-[var(--accent-text)] font-black rounded-2xl shadow-lg shadow-[var(--accent)]/20 hover:scale-105 active:scale-95 transition-transform flex items-center gap-2">
                            <Plus size={20} /> Add
                        </button>
                    </form>

                    {!loading && habits.length === 0 && (
                        <div className="mb-6">
                            <p className="text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-widest mb-3">Quick Suggestions</p>
                            <div className="flex flex-wrap gap-2">
                                {SUGGESTIONS.map((sug, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        onClick={() => createHabit(sug.title, sug.category)}
                                        className="px-4 py-2 bg-[var(--bg-accent)]/50 hover:bg-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
                                    >
                                        {CATEGORY_ICONS[sug.category]} {sug.title}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
                        {loading ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {[1, 2].map((i) => <div key={i} className="h-32 rounded-3xl bg-[var(--bg-accent)]/25 animate-pulse" />)}
                            </div>
                        ) : habits.length === 0 ? (
                            <div className="py-12 text-center border-2 border-dashed border-[var(--text-muted)]/20 rounded-3xl">
                                <p className="text-[var(--text-muted)] font-medium">No habits tracked yet.</p>
                                <p className="text-[var(--text-muted)] font-medium">Add one above to start building your routine!</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {habits.map((habit) => {
                                    const logMap = toLogMap(habit.logs);
                                    const logged = Boolean(logMap[getTodayStr()]);
                                    const streak = calculateStreak(logMap);

                                    return (
                                        <div key={habit._id} className={`p-5 rounded-3xl border transition-all ${logged ? 'bg-[var(--bg-accent)]/30 border-[var(--accent)]/30' : 'bg-[var(--bg-card)] border-[var(--text-muted)]/10'}`}>
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-[var(--bg-accent)] rounded-lg">
                                                        {CATEGORY_ICONS[habit.category] || CATEGORY_ICONS.Other}
                                                    </div>
                                                    <div>
                                                        <h3 className={`font-black text-lg ${logged ? 'text-[var(--text-main)] line-through opacity-70' : 'text-[var(--text-main)]'}`}>
                                                            {habit.title}
                                                        </h3>
                                                        <div className="flex items-center gap-2">
                                                            <p className="text-[0.65rem] font-bold text-[var(--text-muted)] uppercase tracking-widest">{habit.category}</p>
                                                            {habit.assignedByDoctorId && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-500 text-[0.55rem] font-black uppercase tracking-wider">
                                                                    <Stethoscope size={10} /> Doctor Assigned
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                                {confirmDeleteId === habit._id ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <button
                                                            disabled={busyId === habit._id}
                                                            onClick={() => deleteHabit(habit._id)}
                                                            className="px-2 py-1 rounded-lg bg-red-500 text-white text-[10px] font-black uppercase"
                                                        >
                                                            Delete
                                                        </button>
                                                        <button onClick={() => setConfirmDeleteId(null)} className="px-2 py-1 rounded-lg bg-[var(--bg-accent)] text-[var(--text-muted)] text-[10px] font-bold uppercase">
                                                            Cancel
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button onClick={() => setConfirmDeleteId(habit._id)} className="text-[var(--text-muted)] hover:text-red-500 transition-colors p-1" title="Delete habit">
                                                        <Trash2 size={16} />
                                                    </button>
                                                )}
                                            </div>

                                            <div className="flex items-center justify-between mt-4">
                                                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                                                    <Flame size={16} className={streak > 0 ? 'text-orange-500' : ''} />
                                                    <span className={`text-xs font-bold ${streak > 0 ? 'text-[var(--text-main)]' : ''}`}>
                                                        {streak} day streak
                                                    </span>
                                                </div>

                                                <button
                                                    disabled={busyId === habit._id}
                                                    onClick={() => toggleLog(habit._id)}
                                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all disabled:opacity-50 ${logged ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'bg-[var(--text-main)] text-[var(--bg-page)]'}`}
                                                >
                                                    {logged ? (
                                                        <><Check size={14} /> Done</>
                                                    ) : (
                                                        <><Circle size={14} /> Log</>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                    <HabitHeatmap habits={heatmapHabits} />
                </div>
            )}
        </div>
    );
};

export default HabitTracker;
