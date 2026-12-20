import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Activity, Apple, Dumbbell, Target, Plus, CheckSquare, RefreshCw,
    CalendarClock, Flame, Play, CheckCircle2, AlertCircle
} from 'lucide-react';
import api, { cachedGet, invalidateApiCache } from '../utils/api';
import useStore from '../store/useStore';
import Navbar from '../components/Navbar';
import MacroTracker from '../components/wellness/MacroTracker';
import WorkoutScheduler from '../components/wellness/WorkoutScheduler';
import HabitTracker from '../components/wellness/HabitTracker';

const PRESETS = {
    meals: [
        { name: '2 Hard Boiled Eggs', calories: 155, protein: 13, carbs: 1, fats: 11 },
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

const getLocalDateKey = () => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const PLAN_CONFIG = {
    fat_loss: {
        label: 'Fat Loss',
        calories: 1800,
        macroRatio: { protein: 0.35, carbs: 0.35, fats: 0.30 },
        workoutFocus: '35 min Brisk Walk + 30 min Compound Strength (moderate-high intensity)',
        mindset: 'Aim for steady protein intake and consistent daily steps rather than crash dieting.'
    },
    muscle_gain: {
        label: 'Lean Muscle',
        calories: 2500,
        macroRatio: { protein: 0.32, carbs: 0.45, fats: 0.23 },
        workoutFocus: '45 min Progressive Overload Strength + 10 min Core/Mobility',
        mindset: 'Fuel workouts with complex carbs and space 25-35g protein across 4 meals.'
    },
    maintenance: {
        label: 'Heart & Balance',
        calories: 2100,
        macroRatio: { protein: 0.28, carbs: 0.44, fats: 0.28 },
        workoutFocus: '30 min Zone-2 Cardio + 15 min Stretching or Mobility Flow',
        mindset: 'Keep hydration high, eat minimally processed foods, and protect 7-8 hours of sleep.'
    }
};

const DIET_SUGGESTIONS = {
    veg_paneer: {
        breakfast: { name: 'Oats + Chia + Milk Bowl', calories: 340, protein: 15, carbs: 48, fats: 9 },
        lunch: { name: '150g Grilled Paneer + Dal & Brown Rice', calories: 580, protein: 32, carbs: 56, fats: 22 },
        snack: { name: 'Roasted Chana & Greek Curd', calories: 220, protein: 14, carbs: 24, fats: 6 },
        dinner: { name: 'Tofu / Paneer Stir-Fry + Veggies', calories: 430, protein: 28, carbs: 22, fats: 24 }
    },
    high_protein: {
        breakfast: { name: '3 Boiled Eggs + Whole Grain Toast', calories: 350, protein: 24, carbs: 26, fats: 16 },
        lunch: { name: '180g Chicken Breast + Rice + Salad', calories: 540, protein: 52, carbs: 50, fats: 10 },
        snack: { name: 'Paneer Cubes or Whey Shake', calories: 210, protein: 24, carbs: 8, fats: 8 },
        dinner: { name: 'Grilled Fish / Chicken + Steamed Veggies', calories: 420, protein: 42, carbs: 18, fats: 16 }
    },
    balanced: {
        breakfast: { name: 'Oats with Milk & Seasonal Fruit', calories: 320, protein: 13, carbs: 50, fats: 7 },
        lunch: { name: '2 Rotis + Dal + Sabzi + Curd', calories: 520, protein: 20, carbs: 74, fats: 14 },
        snack: { name: 'Handful of Almonds + Banana', calories: 230, protein: 6, carbs: 28, fats: 11 },
        dinner: { name: '100g Paneer / Lentil Soup + Salad', calories: 390, protein: 22, carbs: 32, fats: 18 }
    }
};

const Wellness = () => {
    const navigate = useNavigate();
    const { token } = useStore();
    const [activeSection, setActiveSection] = useState('tracker'); // 'tracker' | 'habits' | 'planner'
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState(null);
    const [actionFeedback, setActionFeedback] = useState(null);
    const [mutating, setMutating] = useState(false);
    const [wellnessData, setWellnessData] = useState({
        diet: EMPTY_DIET,
        workout: EMPTY_WORKOUT
    });

    const [showAddMeal, setShowAddMeal] = useState(false);
    const [showAddWorkout, setShowAddWorkout] = useState(false);

    // Zero-API Custom Daily Planner State
    const [planGoal, setPlanGoal] = useState('maintenance');
    const [dietStyle, setDietStyle] = useState('veg_paneer');
    const [trainingSplit, setTrainingSplit] = useState('Strength Training');

    const loadToday = useCallback(async ({ signal, force = false } = {}) => {
        setFetchError(null);
        try {
            const dateKey = getLocalDateKey();
            const { data } = await cachedGet('/wellness/today', { params: { date: dateKey }, ttlMs: 30000, signal, force });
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

    const showNotice = (type, text) => {
        setActionFeedback({ type, text });
        setTimeout(() => setActionFeedback(null), 3000);
    };

    const handleQuickLogMeal = async (meal) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.post('/wellness/diet', { ...meal, dateKey: getLocalDateKey() });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
            showNotice('success', `Logged ${meal.name}`);
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to log meal');
        } finally {
            setMutating(false);
        }
    };

    const handleQuickLogWorkout = async (workout) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.post('/wellness/workout', { ...workout, dateKey: getLocalDateKey() });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
            showNotice('success', `Logged ${workout.type}`);
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to log workout');
        } finally {
            setMutating(false);
        }
    };

    const handleDeleteMeal = async (id) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.delete(`/wellness/diet/${id}`, { params: { date: getLocalDateKey() } });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to delete meal');
        } finally {
            setMutating(false);
        }
    };

    const handleDeleteWorkout = async (id) => {
        if (mutating) return;
        setMutating(true);
        try {
            const { data } = await api.delete(`/wellness/workout/${id}`, { params: { date: getLocalDateKey() } });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to delete workout');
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
            const { data } = await api.post('/wellness/diet', { ...meal, dateKey: getLocalDateKey() });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, diet: data || prev.diet }));
            setShowAddMeal(false);
            showNotice('success', `Saved ${meal.name}`);
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to save meal');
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
            const { data } = await api.post('/wellness/workout', { ...workout, dateKey: getLocalDateKey() });
            invalidateApiCache('/wellness/today');
            setWellnessData((prev) => ({ ...prev, workout: data || prev.workout }));
            setShowAddWorkout(false);
            showNotice('success', `Logged ${workout.type}`);
        } catch (error) {
            showNotice('error', error.response?.data?.message || 'Failed to log workout');
        } finally {
            setMutating(false);
        }
    };

    const todaySummary = useMemo(() => {
        const macros = wellnessData.diet?.macros || {};
        const protein = Math.round(Number(macros.protein || 0));
        const carbs = Math.round(Number(macros.carbs || 0));
        const fats = Math.round(Number(macros.fats || 0));
        const caloriesIn = (wellnessData.diet?.meals || []).reduce((sum, m) => sum + Number(m.calories || 0), 0) || (protein * 4 + carbs * 4 + fats * 9);
        const burned = (wellnessData.workout?.activity || []).reduce((sum, w) => sum + Number(w.caloriesBurned || 0), 0);
        return { protein, carbs, fats, caloriesIn, burned };
    }, [wellnessData]);

    const generatedPlan = useMemo(() => {
        const cfg = PLAN_CONFIG[planGoal];
        const meals = DIET_SUGGESTIONS[dietStyle];
        const targetProtein = Math.round((cfg.calories * cfg.macroRatio.protein) / 4);
        const targetCarbs = Math.round((cfg.calories * cfg.macroRatio.carbs) / 4);
        const targetFats = Math.round((cfg.calories * cfg.macroRatio.fats) / 9);
        const remainingCalories = Math.max(0, cfg.calories - todaySummary.caloriesIn);
        const remainingProtein = Math.max(0, targetProtein - todaySummary.protein);

        return {
            ...cfg,
            targetProtein,
            targetCarbs,
            targetFats,
            remainingCalories,
            remainingProtein,
            meals,
            schedule: [
                { time: '07:30 AM', title: 'Hydration & Mobility', detail: '500ml water + 5-min joint warmup', meal: null },
                { time: '08:30 AM', title: `Breakfast: ${meals.breakfast.name}`, detail: `${meals.breakfast.calories} kcal • ${meals.breakfast.protein}g protein`, meal: meals.breakfast },
                { time: '01:30 PM', title: `Lunch: ${meals.lunch.name}`, detail: `${meals.lunch.calories} kcal • ${meals.lunch.protein}g protein`, meal: meals.lunch },
                { time: '05:30 PM', title: `Pre-Workout Snack: ${meals.snack.name}`, detail: `${meals.snack.calories} kcal • ${meals.snack.protein}g protein`, meal: meals.snack },
                {
                    time: '06:30 PM',
                    title: `Training: ${trainingSplit}`,
                    detail: cfg.workoutFocus,
                    workout: {
                        type: trainingSplit,
                        duration: trainingSplit === 'Yoga Flow' ? 25 : 40,
                        caloriesBurned: trainingSplit === 'Strength Training' ? 300 : trainingSplit === 'Brisk Walk' ? 180 : 100,
                        intensity: trainingSplit === 'Strength Training' ? 'High' : trainingSplit === 'Brisk Walk' ? 'Moderate' : 'Low'
                    }
                },
                { time: '08:30 PM', title: `Dinner: ${meals.dinner.name}`, detail: `${meals.dinner.calories} kcal • ${meals.dinner.protein}g protein`, meal: meals.dinner }
            ]
        };
    }, [planGoal, dietStyle, trainingSplit, todaySummary]);

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 md:px-10 pt-36 pb-20 text-[var(--text-main)]">
                {/* Compact Header + Direct Navigation */}
                <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-10 gap-6">
                    <div>
                        <div className="flex items-center gap-2 text-[var(--accent)] font-black text-xs uppercase tracking-[0.3em] mb-3">
                            <Target size={14} /> Daily Wellness Hub
                        </div>
                        <h1 className="text-4xl md:text-5xl font-black tracking-tighter leading-none">
                            FUEL, HABITS &amp; <span className="text-[var(--accent)] italic">TRAINING</span>
                        </h1>
                        <p className="text-[var(--text-muted)] mt-3 text-sm md:text-base font-medium max-w-xl">
                            Log meals and workouts, keep daily habit streaks, run your guided gym timer, or follow a zero-cost daily routine planner.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                        <button
                            onClick={() => setShowAddMeal(true)}
                            className="flex-1 sm:flex-none px-5 py-3.5 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:border-[var(--accent)] transition-all shadow-lg"
                        >
                            <Apple size={16} className="text-orange-500" /> Log Fuel
                        </button>
                        <button
                            onClick={() => setShowAddWorkout(true)}
                            className="flex-1 sm:flex-none px-5 py-3.5 bg-[var(--accent)] text-[var(--accent-text)] rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-xl"
                        >
                            <Dumbbell size={16} /> Log Output
                        </button>
                        <button
                            onClick={() => navigate('/gym')}
                            className="flex-1 sm:flex-none px-5 py-3.5 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-emerald-600 transition-all shadow-xl"
                        >
                            <Play size={16} /> Start Gym Timer
                        </button>
                    </div>
                </header>

                {/* Primary Sub-Navigation Tabs + Live Snapshot */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2rem] p-3 shadow-xl">
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: 'tracker', label: 'Fuel & Output', icon: <Flame size={15} /> },
                            { id: 'habits', label: 'Track Habits', icon: <CheckSquare size={15} /> },
                            { id: 'planner', label: 'Daily Planner', icon: <CalendarClock size={15} /> }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveSection(tab.id)}
                                className={`px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-2 transition-all ${activeSection === tab.id
                                    ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-md'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-accent)]/40'
                                    }`}
                            >
                                {tab.icon} {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 px-4 py-1 text-xs font-black uppercase tracking-wider text-[var(--text-muted)]">
                        <span>Intake: <strong className="text-[var(--text-main)]">{todaySummary.caloriesIn} kcal</strong></span>
                        <span>•</span>
                        <span>Protein: <strong className="text-[var(--accent)]">{todaySummary.protein}g</strong></span>
                        <span>•</span>
                        <span>Burned: <strong className="text-emerald-500">{todaySummary.burned} kcal</strong></span>
                    </div>
                </div>

                {actionFeedback && (
                    <div className={`mb-6 p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${actionFeedback.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-500' : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'}`}>
                        {actionFeedback.type === 'error' ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
                        <span>{actionFeedback.text}</span>
                    </div>
                )}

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

                {activeSection === 'tracker' && (
                    <>
                        {/* Quick Presets Bar */}
                        <section className="mb-10 overflow-x-auto pb-2 custom-scrollbar">
                            <div className="flex gap-4 min-w-max">
                                <div className="px-4 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-3">
                                    <span className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] tracking-widest mr-1">Quick Fuel:</span>
                                    {PRESETS.meals.map((meal, i) => (
                                        <button
                                            key={i}
                                            disabled={mutating}
                                            onClick={() => handleQuickLogMeal(meal)}
                                            className="px-3.5 py-2 bg-[var(--bg-accent)]/40 hover:bg-[var(--accent)]/15 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-all flex items-center gap-1.5 disabled:opacity-50"
                                        >
                                            <Plus size={12} className="text-[var(--accent)]" /> {meal.name.split(' (')[0]}
                                        </button>
                                    ))}
                                </div>
                                <div className="px-4 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl flex items-center gap-3">
                                    <span className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] tracking-widest mr-1">Quick Output:</span>
                                    {PRESETS.workouts.map((ws, i) => (
                                        <button
                                            key={i}
                                            disabled={mutating}
                                            onClick={() => handleQuickLogWorkout(ws)}
                                            className="px-3.5 py-2 bg-[var(--bg-accent)]/40 hover:bg-emerald-500/15 border border-[var(--border-color)] rounded-xl text-xs font-bold text-[var(--text-main)] transition-all flex items-center gap-1.5 disabled:opacity-50"
                                        >
                                            <Plus size={12} className="text-emerald-500" /> {ws.type}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* Performance Grids */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-12">
                            {loading ? (
                                <>
                                    <div className="h-[460px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
                                    <div className="h-[460px] bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 animate-pulse" />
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

                        {/* Guided Gym Launcher Banner */}
                        <section className="p-8 rounded-[2.5rem] bg-[var(--bg-card)] border border-[var(--border-color)] shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                            <div>
                                <h3 className="text-2xl font-black tracking-tight mb-1 flex items-center gap-3">
                                    <Activity className="text-emerald-500" /> Ready for a Timed Workout?
                                </h3>
                                <p className="text-sm text-[var(--text-muted)] font-medium">
                                    Launch the guided interval workout timer and save your completed session back to Physical Output with one click.
                                </p>
                            </div>
                            <button
                                onClick={() => navigate('/gym')}
                                className="px-7 py-4 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shrink-0"
                            >
                                <Play size={16} /> Open Start Gym
                            </button>
                        </section>
                    </>
                )}

                {activeSection === 'habits' && (
                    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 md:p-10 shadow-2xl min-h-[540px]">
                        <HabitTracker />
                    </section>
                )}

                {activeSection === 'planner' && (
                    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 md:p-10 shadow-2xl space-y-8">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div>
                                <h2 className="text-3xl font-black tracking-tight uppercase italic">Custom Daily Planner</h2>
                                <p className="text-sm text-[var(--text-muted)] mt-1">
                                    Instant personalized meal &amp; training schedule based on your goals and today&apos;s logs (runs 100% locally with zero API quota).
                                </p>
                            </div>
                        </div>

                        {/* Planner Controls */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 rounded-3xl bg-[var(--bg-accent)]/25 border border-[var(--border-color)]">
                            <div>
                                <label className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--text-muted)] block mb-2">Goal</label>
                                <select
                                    value={planGoal}
                                    onChange={(e) => setPlanGoal(e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 text-xs font-bold text-[var(--text-main)] outline-none"
                                >
                                    <option value="fat_loss">Fat Loss (1800 kcal)</option>
                                    <option value="maintenance">Heart &amp; Balance (2100 kcal)</option>
                                    <option value="muscle_gain">Lean Muscle (2500 kcal)</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--text-muted)] block mb-2">Diet Style</label>
                                <select
                                    value={dietStyle}
                                    onChange={(e) => setDietStyle(e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 text-xs font-bold text-[var(--text-main)] outline-none"
                                >
                                    <option value="veg_paneer">Veg + Paneer / Dairy</option>
                                    <option value="high_protein">High Protein (Eggs / Chicken)</option>
                                    <option value="balanced">Balanced Home Meals</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-[0.65rem] font-black uppercase tracking-widest text-[var(--text-muted)] block mb-2">Workout Split</label>
                                <select
                                    value={trainingSplit}
                                    onChange={(e) => setTrainingSplit(e.target.value)}
                                    className="w-full bg-[var(--bg-card)] border border-[var(--border-color)] rounded-xl p-3 text-xs font-bold text-[var(--text-main)] outline-none"
                                >
                                    <option value="Strength Training">Strength Training</option>
                                    <option value="Brisk Walk">Brisk Walk / Cardio</option>
                                    <option value="Yoga Flow">Yoga / Mobility Flow</option>
                                </select>
                            </div>
                        </div>

                        {/* Macro Target Cards */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="p-5 rounded-2xl bg-[var(--bg-accent)]/25 border border-[var(--border-color)]">
                                <div className="text-[0.6rem] font-black uppercase tracking-widest text-[var(--text-muted)]">Calorie Target</div>
                                <div className="text-2xl font-black mt-1">{generatedPlan.calories} kcal</div>
                                <div className="text-xs text-[var(--accent)] font-bold mt-1">{generatedPlan.remainingCalories} kcal remaining</div>
                            </div>
                            <div className="p-5 rounded-2xl bg-[var(--bg-accent)]/25 border border-[var(--border-color)]">
                                <div className="text-[0.6rem] font-black uppercase tracking-widest text-[var(--text-muted)]">Protein Target</div>
                                <div className="text-2xl font-black mt-1">{generatedPlan.targetProtein}g</div>
                                <div className="text-xs text-blue-500 font-bold mt-1">{generatedPlan.remainingProtein}g left today</div>
                            </div>
                            <div className="p-5 rounded-2xl bg-[var(--bg-accent)]/25 border border-[var(--border-color)]">
                                <div className="text-[0.6rem] font-black uppercase tracking-widest text-[var(--text-muted)]">Carbs Target</div>
                                <div className="text-2xl font-black mt-1">{generatedPlan.targetCarbs}g</div>
                                <div className="text-xs text-emerald-500 font-bold mt-1">Logged: {todaySummary.carbs}g</div>
                            </div>
                            <div className="p-5 rounded-2xl bg-[var(--bg-accent)]/25 border border-[var(--border-color)]">
                                <div className="text-[0.6rem] font-black uppercase tracking-widest text-[var(--text-muted)]">Fats Target</div>
                                <div className="text-2xl font-black mt-1">{generatedPlan.targetFats}g</div>
                                <div className="text-xs text-amber-500 font-bold mt-1">Logged: {todaySummary.fats}g</div>
                            </div>
                        </div>

                        {/* Timed Routine List with One-Click Log */}
                        <div className="space-y-3">
                            {generatedPlan.schedule.map((item, idx) => (
                                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-[var(--bg-accent)]/20 border border-[var(--border-color)]">
                                    <div className="flex items-start sm:items-center gap-4">
                                        <span className="px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-[0.65rem] font-black text-[var(--accent)] shrink-0">
                                            {item.time}
                                        </span>
                                        <div>
                                            <div className="text-sm font-black text-[var(--text-main)]">{item.title}</div>
                                            <div className="text-xs text-[var(--text-muted)] font-medium">{item.detail}</div>
                                        </div>
                                    </div>
                                    {item.meal && (
                                        <button
                                            disabled={mutating}
                                            onClick={() => handleQuickLogMeal(item.meal)}
                                            className="px-4 py-2 bg-[var(--bg-card)] hover:bg-[var(--accent)] hover:text-[var(--accent-text)] border border-[var(--border-color)] rounded-xl text-[0.65rem] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shrink-0 disabled:opacity-50"
                                        >
                                            <Plus size={12} /> Log Meal
                                        </button>
                                    )}
                                    {item.workout && (
                                        <button
                                            disabled={mutating}
                                            onClick={() => handleQuickLogWorkout(item.workout)}
                                            className="px-4 py-2 bg-emerald-500/15 hover:bg-emerald-500 text-emerald-500 hover:text-white border border-emerald-500/30 rounded-xl text-[0.65rem] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shrink-0 disabled:opacity-50"
                                        >
                                            <Plus size={12} /> Log Workout
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-500">
                            Guidance: {generatedPlan.mindset}
                        </div>
                    </section>
                )}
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
                                    <input name="calories" type="number" min="0" max="10000" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Protein (g)</label>
                                    <input name="protein" type="number" min="0" max="500" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Carbs (g)</label>
                                    <input name="carbs" type="number" min="0" max="1000" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Fats (g)</label>
                                    <input name="fats" type="number" min="0" max="500" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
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
                                        className="p-3 bg-[var(--bg-accent)]/40 hover:bg-emerald-500/15 border border-[var(--border-color)] rounded-xl text-left transition-all disabled:opacity-50"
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
                                    <input name="duration" type="number" min="0" max="1440" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Burned (kcal)</label>
                                    <input name="caloriesBurned" type="number" min="0" max="10000" required className="w-full bg-[var(--bg-accent)] border border-[var(--border-color)] rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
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
        </div>
    );
};

export default Wellness;
