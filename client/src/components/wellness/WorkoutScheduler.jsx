import React from 'react';
import { Calendar, Plus, Clock, Zap } from 'lucide-react';

const WorkoutScheduler = ({ activity, onAddWorkout }) => {
    return (
        <div className="bg-slate-900/50 backdrop-blur-xl border border-white/10 rounded-3xl p-6 h-full">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <Zap className="text-yellow-500" /> Fitness Activity
                </h3>
                <button
                    onClick={onAddWorkout}
                    className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all"
                >
                    <Plus size={20} />
                </button>
            </div>

            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {activity.length === 0 ? (
                    <div className="text-center py-10">
                        <Calendar className="w-12 h-12 text-slate-700 mx-auto mb-3" />
                        <p className="text-slate-500">No activities logged yet.</p>
                    </div>
                ) : (
                    activity.map((item, index) => (
                        <div key={index} className="flex items-center justify-between p-4 bg-slate-800/30 border border-white/5 rounded-2xl group hover:border-blue-500/30 transition-all">
                            <div className="flex items-center gap-4">
                                <div className="p-3 bg-blue-600/10 rounded-xl text-blue-500 group-hover:scale-110 transition-transform">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <h4 className="text-white font-bold">{item.type}</h4>
                                    <p className="text-sm text-slate-500">{item.duration} mins • {item.intensity}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <span className="text-blue-500 font-bold">-{item.caloriesBurned}</span>
                                <p className="text-[10px] text-slate-600 uppercase tracking-widest">kcal</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="mt-8 p-4 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-white/10 rounded-2xl">
                <p className="text-xs text-blue-300 font-medium mb-1">PRO TIP</p>
                <p className="text-sm text-slate-300 italic">"Consistent activity boosts your MedAI health score by 15%!"</p>
            </div>
        </div>
    );
};

export default WorkoutScheduler;
