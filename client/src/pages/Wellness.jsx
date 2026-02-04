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
        <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-main)] transition-colors duration-300">
            <Navbar />
            <div className="p-6 md:p-10 pt-40">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
                        <div>
                            <div className="flex items-center gap-2 text-[var(--accent)] mb-2">
                                <Sparkles size={18} />
                                <span className="text-sm font-bold uppercase tracking-widest">Wellness Center</span>
                            </div>
                            <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter">
                                OPTIMIZE YOUR <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--accent)] to-purple-500">VITALITY</span>
                            </h1>
                        </div>

                        <div className="flex gap-4 w-full md:w-auto">
                            <button
                                onClick={() => setShowAddMeal(true)}
                                className="flex-1 md:flex-none px-6 py-3 bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-[var(--bg-accent)] transition-all"
                            >
                                <Apple size={20} className="text-green-500" /> Log Meal
                            </button>
                            <button
                                onClick={() => setShowAddWorkout(true)}
                                className="flex-1 md:flex-none px-6 py-3 bg-[var(--accent)] rounded-2xl font-bold flex items-center justify-center gap-2 hover:opacity-90 shadow-lg shadow-[var(--accent)]/20 transition-all"
                            >
                                <Dumbbell size={20} /> Log Workout
                            </button>
                        </div>
                    </div>

                    {/* Main Stats Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
                        <MacroTracker
                            macros={wellnessData.diet.macros}
                            caloriesGoal={wellnessData.diet.caloriesGoal}
                        />
                        <WorkoutScheduler
                            activity={wellnessData.workout.activity}
                            onAddWorkout={() => setShowAddWorkout(true)}
                        />
                    </div>

                    {/* AI Insights Banner */}
                    <div className="relative group overflow-hidden bg-gradient-to-r from-[var(--accent)] to-purple-600 rounded-3xl p-1 shadow-2xl transition-all hover:scale-[1.01]">
                        <div className="bg-[var(--bg-card)] rounded-[calc(1.5rem-2px)] p-8 md:p-12 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-110 transition-transform text-[var(--text-main)]">
                                <Activity size={200} />
                            </div>
                            <div className="relative z-10 max-w-2xl">
                                <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-bold text-white mb-6 uppercase tracking-wider backdrop-blur-md">
                                    <Sparkles size={12} /> MedAI Suggestion
                                </div>
                                <h2 className="text-2xl md:text-3xl font-bold text-[var(--text-main)] mb-4">Personalized Wellness Recommendations</h2>
                                <p className="text-[var(--text-muted)] text-lg leading-relaxed mb-8">
                                    Based on your recent symptom checks, we recommend increasing your water intake and focusing on low-intensity movement today.
                                </p>
                                <button className="px-8 py-4 bg-white text-slate-950 font-black rounded-2xl hover:bg-slate-100 transition-all flex items-center gap-3">
                                    View Full Plan <Target size={20} />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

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
        </div>
    );
};

export default Wellness;
