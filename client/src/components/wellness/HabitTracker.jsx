import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Circle, Flame, Check, X, Target, Heart, Apple, Dumbbell, LayoutDashboard, Activity } from 'lucide-react';
import HabitHeatmap from './HabitHeatmap';

const CATEGORY_ICONS = {
  Medical: <Heart size={16} className="text-red-500" />,
  Diet: <Apple size={16} className="text-orange-500" />,
  Exercise: <Dumbbell size={16} className="text-blue-500" />,
  Other: <Target size={16} className="text-[var(--accent)]" />
};

const SUGGESTIONS = [
  { title: "Take Morning Medication", category: "Medical" },
  { title: "Drink 2L Water", category: "Diet" },
  { title: "No Sugar Today", category: "Diet" },
  { title: "30min Cardio", category: "Exercise" },
  { title: "Stretch Routine", category: "Exercise" }
];

const loadSavedHabits = () => {
  try {
    const saved = localStorage.getItem('wellness_habits');
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
};

const HabitTracker = ({ onClose }) => {
  const [habits, setHabits] = useState(loadSavedHabits);
  const [newHabit, setNewHabit] = useState('');
  const [newCategory, setNewCategory] = useState('Medical');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  useEffect(() => {
    localStorage.setItem('wellness_habits', JSON.stringify(habits));
  }, [habits]);

  const addHabit = (e) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    
    const habit = {
      id: crypto.randomUUID(),
      title: newHabit,
      category: newCategory,
      createdAt: new Date().toISOString(),
      logs: {} 
    };
    
    setHabits([...habits, habit]);
    setNewHabit('');
  };

  const addSuggested = (suggestion) => {
    const habit = {
      id: crypto.randomUUID(),
      title: suggestion.title,
      category: suggestion.category,
      createdAt: new Date().toISOString(),
      logs: {} 
    };
    setHabits([...habits, habit]);
  };

  const deleteHabit = (id) => {
    setHabits(habits.filter(h => h.id !== id));
    setConfirmDeleteId(null);
  };

  const getTodayStr = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  };

  const toggleLog = (id) => {
    const todayStr = getTodayStr();
    
    setHabits(habits.map(habit => {
      if (habit.id === id) {
        const newLogs = { ...habit.logs };
        if (newLogs[todayStr]) {
          delete newLogs[todayStr];
        } else {
          newLogs[todayStr] = true;
        }
        return { ...habit, logs: newLogs };
      }
      return habit;
    }));
  };

  const calculateStreak = (logs) => {
    if (!logs || Object.keys(logs).length === 0) return 0;
    
    let streak = 0;
    let checkDate = new Date();
    let todayStr = getTodayStr();
    
    if (!logs[todayStr]) {
      checkDate.setDate(checkDate.getDate() - 1);
      const yesterdayStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
      if (!logs[yesterdayStr]) return 0;
    }

    while (true) {
      const dateStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
      if (logs[dateStr]) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const isLoggedToday = (logs) => {
    if (!logs) return false;
    return !!logs[getTodayStr()];
  };

  return (
    <div className="w-full flex flex-col h-full">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-3xl font-black text-[var(--text-main)] uppercase tracking-tighter">Wellness Habits</h2>
          <p className="text-[var(--text-muted)] text-sm font-bold uppercase tracking-widest mt-1">Track medical, diet, and exercise routines</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-2 bg-[var(--bg-accent)] rounded-full hover:scale-110 transition-all text-[var(--text-muted)] hover:text-white">
            <X size={24} />
          </button>
        )}
      </div>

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

          {/* Suggestions */}
          {habits.length === 0 && (
            <div className="mb-6">
              <p className="text-[0.65rem] font-black text-[var(--text-muted)] uppercase tracking-widest mb-3">Quick Suggestions</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((sug, i) => (
                  <button 
                    key={i} 
                    type="button"
                    onClick={() => addSuggested(sug)}
                    className="px-4 py-2 bg-[var(--bg-accent)]/50 hover:bg-[var(--bg-accent)] border border-[var(--text-muted)]/10 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"
                  >
                    {CATEGORY_ICONS[sug.category]} {sug.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Habits List */}
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-4">
            {habits.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed border-[var(--text-muted)]/20 rounded-3xl">
                <p className="text-[var(--text-muted)] font-medium">No habits tracked yet.</p>
                <p className="text-[var(--text-muted)] font-medium">Add one above to start building your routine!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {habits.map(habit => {
                  const logged = isLoggedToday(habit.logs);
                  const streak = calculateStreak(habit.logs);
                  
                  return (
                    <div key={habit.id} className={`p-5 rounded-3xl border transition-all ${logged ? 'bg-[var(--bg-accent)]/30 border-[var(--accent)]/30' : 'bg-[var(--bg-card)] border-[var(--text-muted)]/10'}`}>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-[var(--bg-accent)] rounded-lg">
                            {CATEGORY_ICONS[habit.category] || CATEGORY_ICONS['Other']}
                          </div>
                          <div>
                            <h3 className={`font-black text-lg ${logged ? 'text-[var(--text-main)] line-through opacity-70' : 'text-[var(--text-main)]'}`}>
                              {habit.title}
                            </h3>
                            <p className="text-[0.65rem] font-bold text-[var(--text-muted)] uppercase tracking-widest">{habit.category}</p>
                          </div>
                        </div>
                        {confirmDeleteId === habit.id ? (
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => deleteHabit(habit.id)} className="px-2 py-1 rounded-lg bg-red-500 text-white text-[10px] font-black uppercase">Delete</button>
                            <button onClick={() => setConfirmDeleteId(null)} className="px-2 py-1 rounded-lg bg-[var(--bg-accent)] text-[var(--text-muted)] text-[10px] font-bold uppercase">Cancel</button>
                          </div>
                        ) : (
                          <button onClick={() => setConfirmDeleteId(habit.id)} className="text-[var(--text-muted)] hover:text-red-500 transition-colors p-1" title="Delete habit">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                      
                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-2 text-[var(--text-muted)]">
                          <Flame size={16} className={streak > 0 ? "text-orange-500" : ""} />
                          <span className={`text-xs font-bold ${streak > 0 ? "text-[var(--text-main)]" : ""}`}>
                            {streak} day streak
                          </span>
                        </div>
                        
                        <button 
                          onClick={() => toggleLog(habit.id)}
                          className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all ${logged ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'bg-[var(--text-main)] text-[var(--bg-page)]'}`}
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
          <HabitHeatmap habits={habits} />
        </div>
      )}
    </div>
  );
};

export default HabitTracker;
