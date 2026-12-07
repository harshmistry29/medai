import React from 'react';
import { Calendar, Plus, Clock, Zap, Trash2 } from 'lucide-react';

const WorkoutScheduler = ({ activity = [], onAddWorkout, onDeleteWorkout }) => {
    return (
        <div className="bg-[var(--bg-card)] border border-[var(--text-muted)]/10 rounded-[2.5rem] p-8 h-full flex flex-col shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between mb-8">
                <h3 className="text-xl font-black text-[var(--text-main)] flex items-center gap-3 uppercase italic">
                    <div className="p-2 bg-yellow-500/10 rounded-xl text-yellow-500"><Zap size={20} /></div>
                    Physical Output
                </h3>
                <button
                    onClick={onAddWorkout}
                    className="p-3 bg-[var(--accent)] hover:scale-105 text-[var(--accent-text)] rounded-2xl transition-transform shadow-lg shadow-[var(--accent)]/20"
                >
                    <Plus size={20} />
                </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pr-2 max-h-[350px]">
                {activity.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-[var(--text-muted)]/20 rounded-[2rem]">
                        <Calendar className="w-12 h-12 text-[var(--text-muted)]/10 mx-auto mb-4" />
                        <p className="text-[0.65rem] text-[var(--text-muted)] font-black uppercase tracking-[0.2em]">No sessions recorded</p>
                    </div>
                ) : (
                    activity.map((item) => (
                        <div key={item._id} className="flex items-center justify-between p-5 bg-[var(--bg-accent)]/20 border border-white/5 rounded-3xl group hover:border-[var(--accent)]/30 transition-all">
                            <div className="flex items-center gap-5">
                                <div className="p-4 bg-[var(--bg-card)] rounded-2xl text-[var(--accent)] shadow-inner group-hover:scale-105 transition-transform">
                                    <Clock size={20} />
                                </div>
                                <div>
                                    <h4 className="text-sm font-black text-[var(--text-main)] uppercase tracking-tight">{item.type}</h4>
                                    <p className="text-[0.6rem] text-[var(--text-muted)] font-bold uppercase tracking-widest mt-1 opacity-70">
                                        {item.duration} MINS • {item.intensity} INTENSITY
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-6">
                                <div className="text-right">
                                    <span className="text-lg font-black text-[var(--accent)] italic">-{item.caloriesBurned}</span>
                                    <p className="text-[0.5rem] text-[var(--text-muted)] font-black uppercase tracking-widest">KCAL</p>
                                </div>
                                <button
                                    onClick={() => onDeleteWorkout(item._id)}
                                    className="p-2 text-red-500/20 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="mt-8 p-6 bg-gradient-to-br from-[var(--accent)]/10 to-transparent border border-[var(--accent)]/10 rounded-3xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                    <Zap size={40} />
                </div>
                <p className="text-[0.55rem] text-[var(--accent)] font-black uppercase tracking-[0.3em] mb-2">Performance Tip</p>
                <p className="text-xs text-[var(--text-muted)] font-medium leading-relaxed italic opacity-80">
                    "Consistent activity markers increase your global health score by an average of 12% monthly."
                </p>
            </div>
        </div>
    );
};

export default WorkoutScheduler;
