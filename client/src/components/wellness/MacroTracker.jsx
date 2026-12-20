import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Flame, Trash2, Utensils } from 'lucide-react';

const MacroTracker = ({ macros, meals = [], onDeleteMeal, caloriesGoal }) => {
    const data = [
        { name: 'Protein', value: (macros.protein || 0) * 4, color: '#3B82F6' },
        { name: 'Carbs', value: (macros.carbs || 0) * 4, color: '#10B981' },
        { name: 'Fats', value: (macros.fats || 0) * 9, color: '#F59E0B' },
    ];

    const macroCalories = data.reduce((acc, curr) => acc + curr.value, 0);
    const mealCalories = meals.reduce((acc, m) => acc + Number(m.calories || 0), 0);
    const currentCalories = Math.round(mealCalories > 0 ? mealCalories : macroCalories);
    const percentage = caloriesGoal > 0 ? Math.round((currentCalories / caloriesGoal) * 100) : 0;

    return (
        <div className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-[2.5rem] p-8 h-full flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black text-[var(--text-main)] flex items-center gap-3 uppercase italic">
                    <div className="p-2 bg-orange-500/10 rounded-xl text-orange-500"><Flame size={20} /></div>
                    Fuel Intake
                </h3>
                <div className="px-4 py-1.5 bg-[var(--bg-accent)]/40 rounded-full text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-widest">
                    {currentCalories} / {caloriesGoal} KCAL
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 items-center mb-10">
                <div className="relative h-44">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={55}
                                outerRadius={75}
                                paddingAngle={8}
                                dataKey="value"
                                stroke="none"
                                isAnimationActive={false}
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'var(--bg-card)',
                                    border: '1px solid var(--border-color)',
                                    borderRadius: '1rem',
                                    fontSize: '11px',
                                    color: 'var(--text-main)'
                                }}
                                itemStyle={{ color: 'var(--text-main)' }}
                                labelStyle={{ color: 'var(--text-muted)' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-2xl font-black text-[var(--text-main)] italic">{percentage}%</span>
                        <span className="text-[0.6rem] text-[var(--text-muted)] font-bold uppercase tracking-widest">Goal</span>
                    </div>
                </div>

                <div className="space-y-4">
                    {data.map((macro) => (
                        <div key={macro.name} className="flex items-center justify-between p-3 bg-[var(--bg-accent)]/10 rounded-2xl border border-white/5">
                            <div className="flex items-center gap-3">
                                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: macro.color }} />
                                <span className="text-[var(--text-muted)] text-[0.65rem] font-black uppercase tracking-widest">{macro.name}</span>
                            </div>
                            <span className="text-[var(--text-main)] font-black italic">{macro.name === 'Fats' ? Math.round(macro.value / 9) : Math.round(macro.value / 4)}g</span>
                        </div>
                    ))}
                </div>
            </div>

            {/* Meal Records */}
            <div className="flex-1 space-y-3 overflow-y-auto custom-scrollbar max-h-[200px] pr-2">
                <h4 className="text-[0.6rem] font-black text-[var(--text-muted)] uppercase tracking-[0.3em] mb-4 sticky top-0 bg-[var(--bg-card)] py-2">Today's Log</h4>
                {meals.length === 0 ? (
                    <div className="text-center py-6 border border-dashed border-[var(--text-muted)]/20 rounded-3xl">
                        <Utensils className="w-8 h-8 text-[var(--text-muted)]/20 mx-auto mb-2" />
                        <p className="text-[0.6rem] text-[var(--text-muted)] font-black uppercase tracking-widest">Waiting for first meal...</p>
                    </div>
                ) : (
                    meals.map((meal) => (
                        <div key={meal._id} className="flex items-center justify-between p-4 bg-[var(--bg-accent)]/20 rounded-2xl border border-white/5 group hover:border-orange-500/20 transition-all">
                            <div className="flex items-center gap-4">
                                <div className="w-2 h-8 bg-orange-500/10 rounded-full group-hover:bg-orange-500 transition-colors" />
                                <div>
                                    <h5 className="text-xs font-black text-[var(--text-main)] uppercase tracking-tight">{meal.name}</h5>
                                    <p className="text-[0.55rem] text-[var(--text-muted)] font-bold uppercase tracking-widest">{meal.calories} kcal • P: {meal.protein}g</p>
                                </div>
                            </div>
                            <button
                                onClick={() => onDeleteMeal(meal._id)}
                                className="p-2 text-red-500/40 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default MacroTracker;
