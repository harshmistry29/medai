import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Apple, Dumbbell, Target, Plus, Search, Sparkles } from 'lucide-react';
import useStore from '../store/useStore';
import Navbar from '../components/Navbar';
import MacroTracker from '../components/wellness/MacroTracker';
import WorkoutScheduler from '../components/wellness/WorkoutScheduler';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const Wellness = () => {
    const { user } = useStore();
    const [loading, setLoading] = useState(true);
    const [wellnessData, setWellnessData] = useState({
        diet: { macros: { protein: 0, carbs: 0, fats: 0 }, meals: [], caloriesGoal: 2000 },
        workout: { activity: [], dailyGoal: 500 }
    });

    const [showAddMeal, setShowAddMeal] = useState(false);
    const [showAddWorkout, setShowAddWorkout] = useState(false);

    useEffect(() => {
        fetchTodayData();
    }, []);

    const fetchTodayData = async () => {
        try {
            const token = localStorage.getItem('token');
            const { data } = await axios.get(`${API_URL}/wellness/today`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (data.diet || data.workout) {
                setWellnessData({
                    diet: data.diet || wellnessData.diet,
                    workout: data.workout || wellnessData.workout
                });
            }
        } catch (error) {
            console.error('Error fetching wellness data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddMeal = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const meal = {
            name: formData.get('name'),
            calories: Number(formData.get('calories')),
            protein: Number(formData.get('protein')),
            carbs: Number(formData.get('carbs')),
            fats: Number(formData.get('fats')),
        };

        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/wellness/diet`, meal, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchTodayData();
            setShowAddMeal(false);
        } catch (error) {
            console.error('Error logging meal:', error);
        }
    };

    const handleAddWorkout = async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const workout = {
            type: formData.get('type'),
            duration: Number(formData.get('duration')),
            caloriesBurned: Number(formData.get('caloriesBurned')),
            intensity: formData.get('intensity'),
        };

        try {
            const token = localStorage.getItem('token');
            await axios.post(`${API_URL}/wellness/workout`, workout, {
                headers: { Authorization: `Bearer ${token}` }
            });
            fetchTodayData();
            setShowAddWorkout(false);
        } catch (error) {
            console.error('Error logging workout:', error);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[var(--bg-page)] flex items-center justify-center">
                <Activity className="animate-pulse text-[var(--accent)] w-12 h-12" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] selection:bg-[var(--accent)]/30 transition-colors duration-300">
            <Navbar />

            <main className="max-w-7xl mx-auto px-6 md:px-10 pt-48 pb-20">
                {/* Header Section */}
                <header className="flex flex-col md:flex-row justify-between items-start md:items-end mb-16 gap-8 relative">
                    <div className="absolute -top-12 -left-6 w-32 h-32 bg-[var(--accent)]/5 rounded-full blur-3xl -z-10"></div>

                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-[var(--accent)]/10 rounded-lg">
                                <Sparkles size={20} className="text-[var(--accent)]" />
                            </div>
                            <span className="text-xs font-black uppercase tracking-[0.3em] text-[var(--text-muted)]">Wellness Ecosystem</span>
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black tracking-tighter leading-none">
                            VITALITY <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] via-purple-500 to-indigo-500">
                                OPTIMIZATION
                            </span>
                        </h1>
                        <p className="text-[var(--text-muted)] max-w-md text-lg font-medium">
                            Intelligence-driven health metrics and proactive wellness management.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-4 w-full md:w-auto">
                        <button
                            onClick={() => setShowAddMeal(true)}
                            className="flex-1 md:flex-none px-8 py-4 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:bg-[var(--bg-accent)] transition-all shadow-xl"
                        >
                            <Apple size={18} className="text-orange-500" /> Log Fuel
                        </button>
                        <button
                            onClick={() => setShowAddWorkout(true)}
                            className="flex-1 md:flex-none px-8 py-4 bg-[var(--accent)] text-white rounded-[1.5rem] font-black text-xs uppercase tracking-widest flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-[var(--accent)]/30"
                        >
                            <Dumbbell size={18} /> New Session
                        </button>
                    </div>
                </header>

                {/* Performance Grids */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 mb-16">
                    <div className="transform transition-transform hover:translate-y-[-4px]">
                        <MacroTracker
                            macros={wellnessData.diet.macros}
                            caloriesGoal={wellnessData.diet.caloriesGoal}
                        />
                    </div>
                    <div className="transform transition-transform hover:translate-y-[-4px]">
                        <WorkoutScheduler
                            activity={wellnessData.workout.activity}
                            onAddWorkout={() => setShowAddWorkout(true)}
                        />
                    </div>
                </div>

                {/* Insight Engine */}
                <section className="relative group rounded-[3rem] p-1 bg-gradient-to-br from-[var(--accent)]/20 via-purple-500/10 to-transparent">
                    <div className="bg-[var(--bg-card)] rounded-[2.9rem] p-8 md:p-16 relative overflow-hidden border border-[var(--text-muted)]/5">
                        <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-[var(--accent)]/5 rounded-full blur-3xl"></div>

                        <div className="grid md:grid-cols-2 gap-12 items-center relative z-10">
                            <div>
                                <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-[var(--accent)]/10 rounded-full text-[0.65rem] font-black text-[var(--accent)] mb-8 uppercase tracking-[0.2em] border border-[var(--accent)]/20">
                                    <Sparkles size={14} /> Cognitive Analysis
                                </div>
                                <h2 className="text-3xl md:text-4xl font-black text-[var(--text-main)] mb-6 leading-tight">
                                    Strategic Wellness <br /> Insights
                                </h2>
                                <p className="text-[var(--text-muted)] text-xl font-medium leading-relaxed mb-10 opacity-80">
                                    "Your current metabolic trajectory suggests a requirement for enhanced hydration and steady-state cardiovascular activity."
                                </p>
                                <button className="group/btn px-10 py-5 bg-[var(--text-main)] text-[var(--bg-page)] font-black rounded-2xl hover:scale-105 active:scale-95 transition-all flex items-center gap-4 shadow-2xl">
                                    ACCESS FULL PROTOCOL
                                    <Target size={20} className="group-hover/btn:translate-x-1 transition-transform" />
                                </button>
                            </div>

                            <div className="hidden md:flex justify-center items-center">
                                <div className="relative w-72 h-72">
                                    <div className="absolute inset-0 bg-[var(--accent)]/20 rounded-full animate-ping"></div>
                                    <div className="relative z-10 w-full h-full bg-[var(--bg-accent)] rounded-full flex items-center justify-center border border-[var(--text-muted)]/10 backdrop-blur-3xl">
                                        <Activity size={100} className="text-[var(--accent)] animate-pulse" />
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
                    <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-2xl">
                        <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6">Log New Meal</h2>
                        <form onSubmit={handleAddMeal} className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Meal Name</label>
                                <input name="name" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="e.g., Avocado Toast" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Calories</label>
                                    <input name="calories" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Protein (g)</label>
                                    <input name="protein" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Carbs (g)</label>
                                    <input name="carbs" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Fats (g)</label>
                                    <input name="fats" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                            </div>
                            <div className="flex gap-4 mt-8">
                                <button type="button" onClick={() => setShowAddMeal(false)} className="flex-1 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-bold rounded-2xl">Cancel</button>
                                <button type="submit" className="flex-1 py-4 bg-[var(--accent)] text-white font-bold rounded-2xl shadow-lg shadow-[var(--accent)]/20">Save Meal</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Log Workout Modal */}
            {showAddWorkout && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
                    <div className="w-full max-w-lg bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-3xl p-8 shadow-2xl">
                        <h2 className="text-2xl font-bold text-[var(--text-main)] mb-6">Log Activity</h2>
                        <form onSubmit={handleAddWorkout} className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Exercise Type</label>
                                <input name="type" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="e.g., Morning Run" />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Duration (min)</label>
                                    <input name="duration" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Burned (kcal)</label>
                                    <input name="caloriesBurned" type="number" required className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none" placeholder="0" />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest block mb-2">Intensity</label>
                                <select name="intensity" className="w-full bg-[var(--bg-accent)] border border-[var(--text-muted)]/5 rounded-2xl p-4 text-[var(--text-main)] focus:ring-2 focus:ring-[var(--accent)] outline-none">
                                    <option value="Low">Low</option>
                                    <option value="Moderate">Moderate</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                            <div className="flex gap-4 mt-8">
                                <button type="button" onClick={() => setShowAddWorkout(false)} className="flex-1 py-4 bg-[var(--bg-accent)] text-[var(--text-main)] font-bold rounded-2xl">Cancel</button>
                                <button type="submit" className="flex-1 py-4 bg-[var(--accent)] text-white font-bold rounded-2xl shadow-lg shadow-[var(--accent)]/20">Log Session</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Wellness;
