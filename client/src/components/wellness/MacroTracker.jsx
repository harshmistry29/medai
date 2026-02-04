import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Flame, Droplets, Nut } from 'lucide-react';

const MacroTracker = ({ macros, caloriesGoal }) => {
    const data = [
        { name: 'Protein', value: macros.protein * 4, color: '#3B82F6' },
        { name: 'Carbs', value: macros.carbs * 4, color: '#10B981' },
        { name: 'Fats', value: macros.fats * 9, color: '#F59E0B' },
    ];

    const currentCalories = data.reduce((acc, curr) => acc + curr.value, 0);
    const percentage = Math.round((currentCalories / caloriesGoal) * 100);

    return (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 h-full">
            <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                <Flame className="text-orange-500" /> Daily Macros
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                <div className="relative h-48">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={data}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={80}
                                paddingAngle={5}
                                dataKey="value"
                            >
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip
                                contentStyle={{ backgroundColor: '#0F172A', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px' }}
                                itemStyle={{ color: '#fff' }}
                            />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-bold text-white">{currentCalories}</span>
                        <span className="text-xs text-slate-500 uppercase">kcal</span>
                    </div>
                </div>

                <div className="space-y-4">
                    {data.map((macro) => (
                        <div key={macro.name} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: macro.color }} />
                                <span className="text-slate-400 font-medium">{macro.name}</span>
                            </div>
                            <span className="text-white font-bold">{macro.name === 'Fats' ? Math.round(macro.value / 9) : Math.round(macro.value / 4)}g</span>
                        </div>
                    ))}
                    <div className="pt-4 border-t border-white/5">
                        <div className="flex justify-between text-sm mb-2">
                            <span className="text-slate-500">Goal: {caloriesGoal} kcal</span>
                            <span className="text-blue-500 font-bold">{percentage}%</span>
                        </div>
                        <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-blue-600 h-full transition-all duration-500"
                                style={{ width: `${Math.min(percentage, 100)}%` }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MacroTracker;
