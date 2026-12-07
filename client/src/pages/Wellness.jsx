import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Apple, Dumbbell, Target, Plus, Sparkles, CheckSquare, RefreshCw } from 'lucide-react';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import useStore from '../store/useStore';
import Navbar from '../components/Navbar';
import MacroTracker from '../components/wellness/MacroTracker';
import WorkoutScheduler from '../components/wellness/WorkoutScheduler';
import HabitTracker from '../components/wellness/HabitTracker';

const PRESETS = {
    meals: [
        { name: '2 Hard Boiled Eggs', calories: 155, protein: 13, carbs: 1.1, fats: 11 },
        { name: '100g Paneer (Grilled)', calories: 265, protein: 18, carbs: 1, fats: 20 },
        { name: 'Chicken Breast (150g)', calories: 247, protein: 46, carbs: 0, fats: 5 },
        { name: 'Oats with Milk', calories: 300, protein: 12, carbs: 45, fats: 6 }
    ],
    workouts: [
        { type: 'Strength Training', duration: 45, caloriesBurned: 300, intensity: 'High' },
        { type: 'Brisk Walk', duration: 30, caloriesBurned: 150, intensity: 'Moderate' },
        { type: 'Yoga Flow', duration: 20, caloriesBurned: 80, intensity: 'Low' }
    ]
};

const EMPTY_DIET = { macros: { protein: 0, carbs: 0, fats: 0 }, meals: [], caloriesGoal: 2000 };
const EMPTY_WORKOUT = { activity: [], dailyGoal: 500 };

const InsightDisplay = ({ aiInsight, generatingPlan, onAnalyze, onGeneratePlan }) => (
    <div>
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[var(--accent)]/15 rounded-full text-[0.65rem] font-black text-[var(--text-main)] mb-8 uppercase tracking-[0.2em] border border-[var(--border-color)]">
            <Sparkles size={14} className="text-[var(--accent)]" /> Cognitive Analysis
        </div>
        <h2 className="text-3xl md:text-4xl font-black text-[var(--text-main)] mb-6 leading-tight">
            Strategic Wellness <br /> Insights
        </h2>
        <p className="text-[var(--text-muted)] text-xl font-medium leading-relaxed mb-10 opacity-85 min-h-[3rem]">
            "{aiInsight}"
        </p>
        <div className="flex flex-wrap gap-4">
            <button
                onClick={onAnalyze}
                className="px-8 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-black rounded-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-4 border border-[var(--border-color)] shadow-xl"
            >
                ANALYZE PERFORMANCE
            </button>
            <button
                onClick={onGeneratePlan}
                disabled={generatingPlan}
                className="px-10 py-5 bg-[var(--text-main)] text-[var(--bg-page)] font-black rounded-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-4 shadow-2xl disabled:opacity-50"
            >
                {generatingPlan ? (
                    <>
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        SYNCING...
                    </>
                ) : (
                    <>
                        ACCESS FULL PROTOCOL
                        <Target size={20} />
                    </>
                )}
            </button>
        </div>
    </div>
);

const Wellness = () => {
    const navigate = useNavigate();
    const { aiMode, token } = useStore();
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [mutating, setMutating] = useState(false);
    const [wellnessData, setWellnessData] = useState({
        diet: EMPTY_DIET,
        workout: EMPTY_WORKOUT
    });

    const [showAddMeal, setShowAddMeal] = useState(false);
    const [showAddWorkout, setShowAddWorkout] = useState(false);
    const [aiPlan, setAiPlan] = useState(null);
    const [generatingPlan, setGeneratingPlan] = useState(false);
    const [showPlanModal, setShowPlanModal] = useState(false);
    const [showGuide, setShowGuide] = useState(false);
    const [showHabitTracker, setShowHabitTracker] = useState(false);
    const [aiInsight, setAiInsight] = useState('Click Analyze Performance to synthesize today’s telemetry.');
    const aiEngineLabel = aiMode === 'local' ? 'Local Ollama AI Engine' : 'Gemini Cloud AI Engine';

    const loadToday = useCallback(async ({ signal, force = false } = {}) => {
        setFetchError(null);
        try {
            const { data } = await cachedGet('/wellness/today', { ttlMs: 30000, signal, force });
            setWellnessData({
                diet: data.diet || EMPTY_DIET,
                workout: data.workout || EMPTY_WORKOUT
            });
        } catch (error) {
            if (error.name !== 'AbortError' && error.name !== 'CanceledError') {
                setFetchError(error.response?.data?.message || 'Unable to sync today’s wellness logs with backend.');
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!token) return;
        const controller = new AbortController();
        loadToday({ signal: controller.signal });
        return () => controller.abort();
    }, [token, loadToday]);

    const fetchAIInsight = useCallback(async () => {
        setAiInsight("Analyzing today's telemetry...");
        try {
            const { data } = await api.post('/ai/wellness-insight', {
                diet: wellnessData.diet,
                workout: wellnessData.workout,
                aiMode
            });
            setAiInsight(data.insight);
        } catch {
            setAiInsight('Strategic insight unavailable. Please check your network connection.');
        }
    }, [wellnessData.diet, wellnessData.workout, aiMode]);

    const handleQuickLogMeal = async (meal) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.post('/wellness/diet', meal);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
        } catch (error) {
            console.debug('Quick log meal failed', error);
        } finally {
            setMutating(false);
        }
    };

    const handleQuickLogWorkout = async (workout) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.post('/wellness/workout', workout);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
        } catch (error) {
            console.debug('Quick log workout failed', error);
        } finally {
            setMutating(false);
        }
    };

    const handleDeleteMeal = async (id) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.delete(`/wellness/diet/${id}`);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
        } catch (error) {
            console.debug('Delete meal failed', error);
        } finally {
            setMutating(false);
        }
    };

    const handleDeleteWorkout = async (id) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.delete(`/wellness/workout/${id}`);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
        } catch (error) {
            console.debug('Delete workout failed', error);
        } finally {
            setMutating(false);
        }
    };

    const handleAddMeal = async (e) => {
        e.preventDefault();
        if (mutating) return;
        const formData = new FormData(e.target);
        const meal = {
            name: formData.get('name'),
            calories: Number(formData.get('calories')),
            protein: Number(formData.get('protein')),
            carbs: Number(formData.get('carbs')),
            fats: Number(formData.get('fats'))
        };

        setMutating(true);
        try {
            const { data } = await api.post('/wellness/diet', meal);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
            setShowAddMeal(false);
        } catch (error) {
            console.error('Error logging meal:', error);
        } finally {
            setMutating(false);
        }
    };

    const handleAddWorkout = async (e) => {
        e.preventDefault();
        if (mutating) return;
        const formData = new FormData(e.target);
        const workout = {
            type: formData.get('type'),
            duration: Number(formData.get('duration')),
            caloriesBurned: Number(formData.get('caloriesBurned')),
            intensity: formData.get('intensity')
        };

        setMutating(true);
        try {
            const { data } = await api.post('/wellness/workout', workout);
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
            setShowAddWorkout(false);
        } catch (error) {
            console.error('Error logging workout:', error);
        } finally {
            setMutating(false);
        }
    };

    const handleGeneratePlan = useCallback(async () => {
        setGeneratingPlan(true);
        try {
            const { data } = await api.post('/ai/generate-plan', {
                goal: 'Optimize strength and metabolic vitality',
                currentStats: wellnessData,
                preferences: 'High protein, include Eggs/Paneer, emphasis on Strength Training',
                aiMode
            });
            setAiPlan(data);
            setShowPlanModal(true);
        } catch (error) {
            console.error('Plan generation failed:', error);
        } finally {
            setGeneratingPlan(false);
        }
    }, [wellnessData, aiMode]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 md:px-10 pt-40 pb-20 text-[var(--text-main)]">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8 relative">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[var(--accent)]/15 rounded-lg">
                                <Sparkles size={20} className="text-[var(--accent)]" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.3em] text-[var(--accent)]">{aiEngineLabel}</span>
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black tracking-tighter leading-none">
                            VITALITY <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500">
                                OPTIMIZATION
                            </span>
                        </h1>
                        <p className="text-[var(--text-muted)] max-w-md text-lg font-medium">
                            Welcome to your health command center. Track your fuel, monitor output, and generate AI-driven longevity protocols.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-4 w-full md:w-auto">
                        <button
                            onClick={() => setShowGuide(true)}
                            className="flex-1 md:flex-none px-6 py-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[1.5rem] font-black text-[0.6rem] uppercase tracking-widest flex items-center justify-center gap-2 hover:border-[var(--accent)] transition-all"
                        >
                            <Target size={14} className="text-[var(--accent)]" /> How it Works
                        </button>
                        <button
                            onClick={() => setShowAddMeal(true)}
                            className="flex-1 md:flex-none px-8 py-4 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-[var(--bg-accent)] transition-all shadow-xl"
                        >
                            <Apple size={18} className="text-orange-500" /> Log Fuel
                        </button>
                        <button
                            onClick={() => setShowAddWorkout(true)}
                            className="flex-1 md:flex-none px-8 py-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-[var(--accent)]/30"
                        >
                            <Dumbbell size={18} /> New Session
                        </button>
                        <button
                            onClick={() => navigate('/gym')}
                            className="flex-1 md:flex-none px-8 py-4 bg-emerald-500 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-emerald-500/30"
                        >
                            <Activity size={18} /> Start Gym
                        </button>
                        <button
                            onClick={() => setShowHabitTracker(true)}
                            className="flex-1 md:flex-none px-8 py-4 bg-indigo-500 text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-indigo-500/30"
                        >
                            <CheckSquare size={18} /> Track Habits
                        </button>
                    </div>
                </header>

                {fetchError && (
                    <div className="mb-8 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
                        <span className="text-xs font-bold text-amber-500">{fetchError}</span>
                        <button
                            onClick={() => loadToday({ force: true })}
                            className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-black text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                        >
                            <RefreshCw size={12} /> Retry
                        </button>
                    </div>
                )}

                {/* Quick Presets Bar */}
                <section className="mb-12 overflow-x-auto pb-4 custom-scrollbar">
                    <div className="flex gap-4 min-w-max">
                        <div className="px-4 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-4">
                            <span className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] tracking-widest mr-2">Quick Fuel:</span>
                            {PRESETS.meals.map((meal, i) => (
                                <button
                                    key={i}
                                    disabled={mutating}
                                    onClick={() => handleQuickLogMeal(meal)}
                                    className="px-4 py-2 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)]/15 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-all flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Plus size={12} className="text-[var(--accent)]" /> {meal.name.split(' (')[0]}
                                </button>
                            ))}
                        </div>
                        <div className="px-4 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-4">
                            <span className="text-[0.6rem] font-black uppercase text-[var(--text-muted)] tracking-widest mr-2">Quick Sessions:</span>
                            {PRESETS.workouts.map((ws, i) => (
                                <button
                                    key={i}
                                    disabled={mutating}
                                    onClick={() => handleQuickLogWorkout(ws)}
                                    className="px-4 py-2 bg-[var(--bg-accent)]/40 hover:bg-yellow-500/15 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-all flex items-center gap-2 disabled:opacity-50"
                                >
                                    <Plus size={12} className="text-yellow-500" /> {ws.type}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Performance Grids — smooth inline skeleton instead of blocking full screen */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
                    {loading ? (
                        <>
                            <div className="h-[460px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
                            <div className="h-[460px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
                        </>
                    ) : (
                        <>
                            <div className="transform transition-transform hover:translate-y-[-4px]">
                                <MacroTracker
                                    macros={wellnessData.diet.macros}
                                    meals={wellnessData.diet.meals}
                                    onDeleteMeal={handleDeleteMeal}
                                    caloriesGoal={wellnessData.diet.caloriesGoal}
                                />
                            </div>
                            <div className="transform transition-transform hover:translate-y-[-4px]">
                                <WorkoutScheduler
                                    activity={wellnessData.workout.activity}
                                    onAddWorkout={() => setShowAddWorkout(true)}
                                    onDeleteWorkout={handleDeleteWorkout}
                                />
                            </div>
                        </>
                    )}
                </div>

                {/* Ecosystem Briefing */}
                <section className="mb-20 grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { title: 'Macro Tracking', desc: 'Log your daily meals to monitor protein, carbs, and fats. Essential for metabolic alignment.', icon: <Apple className="text-orange-500" /> },
                        { title: 'Physical Output', desc: 'Track every workout to calculate your daily caloric burn and cardiovascular intensity.', icon: <Dumbbell className="text-blue-500" /> },
                        { title: 'AI Protocols', desc: "Use the 'Strategic Insights' below to generate a data-backed routine tailored to your goals.", icon: <Sparkles className="text-purple-500" /> }
                    ].map((item, i) => (
                        <div key={i} className="p-6 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl hover:border-[var(--accent)]/40 transition-all shadow-lg">
                            <div className="w-10 h-10 bg-[var(--bg-accent)] rounded-xl flex items-center justify-center mb-4">{item.icon}</div>
                            <h3 className="text-sm font-black uppercase tracking-widest mb-2">{item.title}</h3>
                            <p className="text-xs text-[var(--text-muted)] leading-relaxed font-medium">{item.desc}</p>
                        </div>
                    ))}
                </section>

                {/* Insight Engine */}
                <section className="relative group rounded-[3rem] p-1 bg-gradient-to-br from-[var(--accent)]/25 via-purple-500/15 to-transparent shadow-2xl">
                    <div className="bg-[var(--bg-card)] rounded-[2.9rem] p-8 md:p-16 relative overflow-hidden border border-[var(--border-color)]">
                        <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
                            <InsightDisplay
                                aiInsight={aiInsight}
                                generatingPlan={generatingPlan}
                                onAnalyze={fetchAIInsight}
                                onGeneratePlan={handleGeneratePlan}
                            />

                            <div className="hidden md:flex justify-center items-center">
                                <div className="relative w-72 h-72">
                                    <div className="relative z-10 w-full h-full bg-[var(--bg-accent)] rounded-full flex items-center justify-center border border-[var(--border-color)] shadow-2xl">
                                        <Activity size={100} className="text-[var(--accent)]" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>

            {/* Log Meal Modal */}
            {showAddMeal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6">Log New Fuel</h2>

                        <div className="mb-8">
                            <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-4">Quick Select</label>
                            <div className="grid grid-cols-2 gap-3">
                                {PRESETS.meals.map((meal, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        disabled={mutating}
                                        onClick={() => handleQuickLogMeal(meal)}
                                        className="p-3 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)]/15 border border-[var(--border-color)] rounded-xl text-left transition-all disabled:opacity-50"
                                    >
                                        <div className="text-[0.7rem] font-black text-[var(--text-main)] uppercase tracking-tighter truncate">{meal.name}</div>
                                        <div className="text-[0.55rem] text-[var(--text-muted)] font-bold">{meal.calories} kcal • {meal.protein}g P</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full h-px bg-[var(--border-color)]/40 mb-8" />

                        <form onSubmit={handleAddMeal} className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Manual Entry</label>
                                <input name="name" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="e.g., Avocado Toast" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Calories</label>
                                    <input name="calories" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Protein (g)</label>
                                    <input name="protein" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Carbs (g)</label>
                                    <input name="carbs" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Fats (g)</label>
                                    <input name="fats" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                            </div>
                            <div className="flex gap-4 mt-8">
                                <button type="button" onClick={() => setShowAddMeal(false)} className="flex-1 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-bold rounded-2xl">Cancel</button>
                                <button type="submit" disabled={mutating} className="flex-1 py-4 bg-[var(--accent)] text-[var(--accent-text)] font-bold rounded-2xl shadow-lg disabled:opacity-50">Save Fuel</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Log Workout Modal */}
            {showAddWorkout && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6">Log Activity</h2>

                        <div className="mb-8">
                            <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-4">Quick Start</label>
                            <div className="grid grid-cols-2 gap-3">
                                {PRESETS.workouts.map((ws, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        disabled={mutating}
                                        onClick={() => handleQuickLogWorkout(ws)}
                                        className="p-3 bg-[var(--bg-accent)]/40 hover:bg-yellow-500/15 border border-[var(--border-color)] rounded-xl text-left transition-all disabled:opacity-50"
                                    >
                                        <div className="text-[0.7rem] font-black text-[var(--text-main)] uppercase tracking-tighter truncate">{ws.type}</div>
                                        <div className="text-[0.55rem] text-[var(--text-muted)] font-bold">{ws.duration} min • {ws.intensity}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full h-px bg-[var(--border-color)]/40 mb-8" />

                        <form onSubmit={handleAddWorkout} className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Exercise Type</label>
                                <input name="type" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="e.g., Morning Run" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Duration (min)</label>
                                    <input name="duration" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Burned (kcal)</label>
                                    <input name="caloriesBurned" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Intensity</label>
                                <select name="intensity" className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none">
                                    <option value="Low">Low</option>
                                    <option value="Moderate">Moderate</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                            <div className="flex gap-4 mt-8">
                                <button type="button" onClick={() => setShowAddWorkout(false)} className="flex-1 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-bold rounded-2xl">Cancel</button>
                                <button type="submit" disabled={mutating} className="flex-1 py-4 bg-[var(--accent)] text-[var(--accent-text)] font-bold rounded-2xl shadow-lg disabled:opacity-50">Log Session</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* AI Plan Modal */}
            {showPlanModal && aiPlan && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
                    <div className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-10 sm:p-12 shadow-2xl max-h-[85vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center mb-10">
                            <div className="flex items-center gap-3">
                                <Sparkles className="text-[var(--accent)] w-8 h-8" />
                                <h2 className="text-3xl font-black uppercase italic tracking-tighter">AI Wellness Protocol</h2>
                            </div>
                            <button onClick={() => setShowPlanModal(false)} className="p-2 hover:bg-[var(--bg-accent)] rounded-full transition-all">
                                <Plus size={24} className="rotate-45" />
                            </button>
                        </div>

                        <div className="space-y-10">
                            <section>
                                <h3 className="text-[0.6rem] font-black text-[var(--accent)] uppercase tracking-[0.4em] mb-4">Daily Routine</h3>
                                <div className="space-y-3">
                                    {aiPlan.dailyRoutine?.map((item, i) => (
                                        <div key={i} className="flex items-center gap-4 p-4 bg-[var(--bg-accent)]/30 rounded-2xl border border-[var(--border-color)]">
                                            <div className="text-[0.65rem] font-black text-[var(--accent)] w-16">{item.time || 'TBD'}</div>
                                            <div className="text-sm font-bold text-[var(--text-main)]">{item.activity || item}</div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="p-8 bg-[var(--accent)]/5 rounded-[2rem] border border-[var(--border-color)]">
                                    <h3 className="text-[0.6rem] font-black text-[var(--accent)] uppercase tracking-[0.4em] mb-4">Nutrition Focus</h3>
                                    <p className="text-sm font-medium leading-relaxed opacity-85">{aiPlan.nutrition}</p>
                                </div>
                                <div className="p-8 bg-purple-500/5 rounded-[2rem] border border-purple-500/20">
                                    <h3 className="text-[0.6rem] font-black text-purple-400 uppercase tracking-[0.4em] mb-4">Workout Engine</h3>
                                    <p className="text-sm font-medium leading-relaxed opacity-85">{aiPlan.workout}</p>
                                </div>
                            </div>

                            <div className="p-8 bg-emerald-500/5 rounded-[2.5rem] border border-emerald-500/20 flex items-center gap-6">
                                <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center shrink-0">
                                    <Target className="text-emerald-500 w-6 h-6" />
                                </div>
                                <div>
                                    <h3 className="text-[0.6rem] font-black text-emerald-500 uppercase tracking-[0.4em]">Neural Mindset</h3>
                                    <p className="text-sm italic font-bold opacity-80">"{aiPlan.mindset || aiInsight}"</p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowPlanModal(false)}
                            className="w-full py-5 bg-[var(--accent)] text-[var(--accent-text)] rounded-[1.5rem] font-black text-xs uppercase tracking-[0.3em] mt-10 hover:scale-[1.02] shadow-2xl transition-all"
                        >
                            Commit to Protocol
                        </button>
                    </div>
                </div>
            )}

            {/* Ecosystem Guide Modal */}
            {showGuide && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm">
                    <div className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-12 shadow-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500" />

                        <div className="flex justify-between items-start mb-10">
                            <div>
                                <h2 className="text-3xl font-black italic tracking-tighter uppercase mb-2">Ecosystem <span className="text-[var(--accent)]">Protocol</span></h2>
                                <p className="text-[var(--text-muted)] text-sm font-bold uppercase tracking-widest">A Guide to Vitality Optimization</p>
                            </div>
                            <button onClick={() => setShowGuide(false)} className="p-3 bg-[var(--bg-accent)] rounded-full hover:scale-110 transition-all"><Plus size={24} className="rotate-45" /></button>
                        </div>

                        <div className="space-y-8">
                            {[
                                { title: '1. Log Your Fuel', desc: "Use 'Log Fuel' to enter meals. The system tracks your macros (Protein, Carbs, Fats) to align with your metabolic goals.", icon: <Apple size={24} className="text-orange-500" /> },
                                { title: '2. Record Sessions', desc: "Use 'New Session' to track physical activity. We calculate burned calories and impact on your daily energy balance.", icon: <Dumbbell size={24} className="text-blue-500" /> },
                                { title: '3. Strategic Insights', desc: "Once you have logged data, use 'Access Full Protocol'. Our AI analyzes your history and generates a 24-hour bio-optimization plan.", icon: <Sparkles size={24} className="text-purple-500" /> }
                            ].map((step, i) => (
                                <div key={i} className="flex gap-6 items-start group">
                                    <div className="w-14 h-14 shrink-0 bg-[var(--bg-accent)] rounded-2xl flex items-center justify-center group-hover:scale-110 transition-all border border-[var(--border-color)]">{step.icon}</div>
                                    <div className="space-y-1">
                                        <h3 className="font-black text-[var(--accent)] uppercase tracking-tight italic">{step.title}</h3>
                                        <p className="text-[var(--text-muted)] text-sm font-medium leading-relaxed">{step.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowGuide(false)}
                            className="w-full mt-12 py-5 bg-[var(--text-main)] text-[var(--bg-page)] font-black italic uppercase tracking-widest rounded-2xl hover:scale-[1.02] active:scale-95 transition-all shadow-2xl"
                        >
                            Initialize Journey
                        </button>
                    </div>
                </div>
            )}

            {/* Habit Tracker Modal */}
            {showHabitTracker && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
                    <div className="w-full max-w-4xl h-[80vh] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[3rem] p-8 md:p-12 shadow-2xl relative overflow-hidden">
                        <HabitTracker onClose={() => setShowHabitTracker(false)} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wellness;
