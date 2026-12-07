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
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-200">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 md:px-10 pt-28 pb-16 text-[var(--text-main)]">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-6">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <Sparkles size={16} className="text-[var(--accent)]" />
                            <span className="text-xs font-black uppercase tracking-[0.25em] text-[var(--accent)]">{aiEngineLabel}</span>
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tighter leading-none">
                            VITALITY <span className="text-[var(--accent)]">HUB</span>
                        </h1>
                        <p className="text-[var(--text-muted)] max-w-md text-base font-medium">
                            Log daily meals and workouts, track habits, and generate personalized 24-hour routines.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3 w-full md:w-auto">
                        <button
                            onClick={() => setShowGuide(true)}
                            className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:border-[var(--accent)] transition-colors"
                        >
                            <Target size={14} className="text-[var(--accent)]" /> Guide
                        </button>
                        <button
                            onClick={() => setShowAddMeal(true)}
                            className="px-5 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:bg-[var(--bg-accent)] transition-colors shadow-md"
                        >
                            <Apple size={16} className="text-orange-500" /> Log Fuel
                        </button>
                        <button
                            onClick={() => setShowAddWorkout(true)}
                            className="px-5 py-3 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg"
                        >
                            <Dumbbell size={16} /> New Session
                        </button>
                        <button
                            onClick={() => navigate('/gym')}
                            className="px-5 py-3 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg"
                        >
                            <Activity size={16} /> Start Gym
                        </button>
                        <button
                            onClick={() => setShowHabitTracker(true)}
                            className="px-5 py-3 bg-indigo-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2 hover:opacity-90 transition-opacity shadow-lg"
                        >
                            <CheckSquare size={16} /> Habits
                        </button>
                    </div>
                </header>

                {fetchError && (
                    <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-4">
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
                <section className="mb-8 overflow-x-auto pb-2 custom-scrollbar">
                    <div className="flex gap-4 min-w-max">
                        <div className="px-4 py-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-3">
                            <span className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] tracking-widest">Quick Fuel:</span>
                            {PRESETS.meals.map((meal, i) => (
                                <button
                                    key={i}
                                    disabled={mutating}
                                    onClick={() => handleQuickLogMeal(meal)}
                                    className="px-3.5 py-1.5 bg-[var(--bg-accent)]/60 hover:bg-[var(--accent)]/20 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                                >
                                    <Plus size={12} className="text-[var(--accent)]" /> {meal.name.split(' (')[0]}
                                </button>
                            ))}
                        </div>
                        <div className="px-4 py-2.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-3">
                            <span className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] tracking-widest">Quick Workouts:</span>
                            {PRESETS.workouts.map((ws, i) => (
                                <button
                                    key={i}
                                    disabled={mutating}
                                    onClick={() => handleQuickLogWorkout(ws)}
                                    className="px-3.5 py-1.5 bg-[var(--bg-accent)]/60 hover:bg-[var(--accent)]/20 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-colors flex items-center gap-1.5 disabled:opacity-50"
                                >
                                    <Plus size={12} className="text-yellow-500" /> {ws.type}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Performance Grids — smooth inline skeleton instead of blocking full screen */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
                    {loading ? (
                        <>
                            <div className="h-[420px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
                            <div className="h-[420px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
                        </>
                    ) : (
                        <>
                            <MacroTracker
                                macros={wellnessData.diet.macros}
                                meals={wellnessData.diet.meals}
                                onDeleteMeal={handleDeleteMeal}
                                caloriesGoal={wellnessData.diet.caloriesGoal}
                            />
                            <WorkoutScheduler
                                activity={wellnessData.workout.activity}
                                onAddWorkout={() => setShowAddWorkout(true)}
                                onDeleteWorkout={handleDeleteWorkout}
                            />
                        </>
                    )}
                </div>

                {/* Insight Engine */}
                <section className="rounded-[2rem] p-8 md:p-10 bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
                    <div className="max-w-2xl">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-[var(--accent)]/15 rounded-full text-[0.65rem] font-black text-[var(--text-main)] mb-4 uppercase tracking-widest border border-[var(--border-color)]">
                            <Sparkles size={13} className="text-[var(--accent)]" /> Cognitive Analysis
                        </div>
                        <h2 className="text-2xl md:text-3xl font-black text-[var(--text-main)] mb-3">
                            Strategic Wellness Insights
                        </h2>
                        <p className="text-[var(--text-muted)] text-lg font-medium leading-relaxed">
                            "{aiInsight}"
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-3 shrink-0">
                        <button
                            onClick={fetchAIInsight}
                            className="px-6 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-black text-xs uppercase tracking-wider rounded-2xl hover:opacity-90 transition-opacity border border-[var(--border-color)]"
                        >
                            Analyze Performance
                        </button>
                        <button
                            onClick={handleGeneratePlan}
                            disabled={generatingPlan}
                            className="px-7 py-4 bg-[var(--accent)] text-[var(--accent-text)] font-black text-xs uppercase tracking-wider rounded-2xl hover:opacity-90 transition-opacity flex items-center gap-2.5 shadow-lg disabled:opacity-50"
                        >
                            {generatingPlan ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                                    Syncing...
                                </>
                            ) : (
                                <>
                                    Generate 24h Plan
                                    <Target size={16} />
                                </>
                            )}
                        </button>
                    </div>
                </section>
            </main>

            {/* Log Meal Modal */}
            {showAddMeal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
                        <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6">Log New Fuel</h2>

                        <div className="mb-6">
                            <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-3">Quick Select</label>
                            <div className="grid grid-cols-2 gap-3">
                                {PRESETS.meals.map((meal, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        disabled={mutating}
                                        onClick={() => handleQuickLogMeal(meal)}
                                        className="p-3 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)]/15 border border-[var(--border-color)] rounded-xl text-left transition-colors disabled:opacity-50"
                                    >
                                        <div className="text-[0.7rem] font-black text-[var(--text-main)] uppercase tracking-tighter truncate">{meal.name}</div>
                                        <div className="text-[0.55rem] text-[var(--text-muted)] font-bold">{meal.calories} kcal • {meal.protein}g P</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full h-px bg-[var(--border-color)]/40 mb-6" />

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
                            <div className="flex gap-4 mt-6">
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

                        <div className="mb-6">
                            <label className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest block mb-3">Quick Start</label>
                            <div className="grid grid-cols-2 gap-3">
                                {PRESETS.workouts.map((ws, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        disabled={mutating}
                                        onClick={() => handleQuickLogWorkout(ws)}
                                        className="p-3 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)]/15 border border-[var(--border-color)] rounded-xl text-left transition-colors disabled:opacity-50"
                                    >
                                        <div className="text-[0.7rem] font-black text-[var(--text-main)] uppercase tracking-tighter truncate">{ws.type}</div>
                                        <div className="text-[0.55rem] text-[var(--text-muted)] font-bold">{ws.duration} min • {ws.intensity}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="w-full h-px bg-[var(--border-color)]/40 mb-6" />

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
                            <div className="flex gap-4 mt-6">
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
                    <div className="w-full max-w-2xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-10 shadow-2xl max-h-[85vh] overflow-y-auto custom-scrollbar">
                        <div className="flex justify-between items-center mb-8">
                            <div className="flex items-center gap-3">
                                <Sparkles className="text-[var(--accent)] w-7 h-7" />
                                <h2 className="text-2xl font-black uppercase italic tracking-tighter">AI Wellness Protocol</h2>
                            </div>
                            <button onClick={() => setShowPlanModal(false)} className="p-2 hover:bg-[var(--bg-accent)] rounded-full transition-colors">
                                <Plus size={22} className="rotate-45" />
                            </button>
                        </div>

                        <div className="space-y-8">
                            <section>
                                <h3 className="text-[0.65rem] font-black text-[var(--accent)] uppercase tracking-[0.3em] mb-3">Daily Routine</h3>
                                <div className="space-y-2.5">
                                    {aiPlan.dailyRoutine?.map((item, i) => (
                                        <div key={i} className="flex items-center gap-4 p-4 bg-[var(--bg-accent)]/30 rounded-2xl border border-[var(--border-color)]">
                                            <div className="text-xs font-black text-[var(--accent)] w-16">{item.time || 'TBD'}</div>
                                            <div className="text-sm font-bold text-[var(--text-main)]">{item.activity || item}</div>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="p-6 bg-[var(--accent)]/5 rounded-2xl border border-[var(--border-color)]">
                                    <h3 className="text-[0.65rem] font-black text-[var(--accent)] uppercase tracking-[0.3em] mb-3">Nutrition Focus</h3>
                                    <p className="text-sm font-medium leading-relaxed opacity-85">{aiPlan.nutrition}</p>
                                </div>
                                <div className="p-6 bg-purple-500/5 rounded-2xl border border-[var(--border-color)]">
                                    <h3 className="text-[0.65rem] font-black text-purple-400 uppercase tracking-[0.3em] mb-3">Workout Engine</h3>
                                    <p className="text-sm font-medium leading-relaxed opacity-85">{aiPlan.workout}</p>
                                </div>
                            </div>

                            <div className="p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/20 flex items-center gap-4">
                                <div className="w-10 h-10 bg-emerald-500/10 rounded-full flex items-center justify-center shrink-0">
                                    <Target className="text-emerald-500 w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-[0.65rem] font-black text-emerald-500 uppercase tracking-[0.3em]">Mindset</h3>
                                    <p className="text-sm italic font-bold opacity-80">"{aiPlan.mindset || aiInsight}"</p>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setShowPlanModal(false)}
                            className="w-full py-4 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-widest mt-8 hover:opacity-90 shadow-lg transition-opacity"
                        >
                            Close Protocol
                        </button>
                    </div>
                </div>
            )}

            {/* Guide Modal */}
            {showGuide && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
                    <div className="w-full max-w-xl bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-10 shadow-2xl">
                        <div className="flex justify-between items-start mb-8">
                            <div>
                                <h2 className="text-2xl font-black italic tracking-tighter uppercase mb-1">Wellness <span className="text-[var(--accent)]">Guide</span></h2>
                                <p className="text-[var(--text-muted)] text-xs font-bold uppercase tracking-widest">Quick Overview</p>
                            </div>
                            <button onClick={() => setShowGuide(false)} className="p-2.5 bg-[var(--bg-accent)] rounded-full"><Plus size={20} className="rotate-45" /></button>
                        </div>

                        <div className="space-y-6">
                            {[
                                { title: '1. Log Fuel', desc: 'Track daily meals and macro breakdowns (Protein, Carbs, Fats).', icon: <Apple size={22} className="text-orange-500" /> },
                                { title: '2. Record Sessions', desc: 'Log workouts or launch the guided Gym timer.', icon: <Dumbbell size={22} className="text-blue-500" /> },
                                { title: '3. AI Recommendations', desc: 'Generate a personalized 24-hour nutrition and recovery routine.', icon: <Sparkles size={22} className="text-purple-500" /> }
                            ].map((step, i) => (
                                <div key={i} className="flex gap-4 items-start">
                                    <div className="w-12 h-12 shrink-0 bg-[var(--bg-accent)] rounded-xl flex items-center justify-center">{step.icon}</div>
                                    <div>
                                        <h3 className="font-black text-[var(--accent)] uppercase tracking-tight text-sm">{step.title}</h3>
                                        <p className="text-[var(--text-muted)] text-sm font-medium">{step.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <button
                            onClick={() => setShowGuide(false)}
                            className="w-full mt-8 py-4 bg-[var(--text-main)] text-[var(--bg-page)] font-black uppercase tracking-widest rounded-2xl text-xs"
                        >
                            Got It
                        </button>
                    </div>
                </div>
            )}

            {/* Habit Tracker Modal */}
            {showHabitTracker && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/75 backdrop-blur-sm">
                    <div className="w-full max-w-4xl h-[80vh] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-3xl p-8 md:p-10 shadow-2xl overflow-hidden">
                        <HabitTracker onClose={() => setShowHabitTracker(false)} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wellness;
