import React, { useState, useMemo } from 'react';
import { subDays, format, isBefore, isSameDay, parseISO, startOfDay } from 'date-fns';
import { CheckCircle2, Circle } from 'lucide-react';

const getLevelColor = (count) => {
  if (count === 0) return 'transparent';
  if (count === 1) return '#d1fae5';
  if (count === 2) return '#6ee7b7';
  if (count === 3) return '#10b981';
  return '#047857';
};

const HabitHeatmap = ({ habits }) => {
  const [tooltip, setTooltip] = useState({
    visible: false,
    x: 0,
    y: 0,
    dateFormatted: '',
    completedHabits: [],
    uncompletedHabits: [],
    count: 0
  });

  // Precompute 182-day grid only when habits change, not on every tooltip hover
  const weeks = useMemo(() => {
    if (!habits || habits.length === 0) return [];

    const today = new Date();
    const todayStart = startOfDay(today);
    const todayIso = format(today, 'yyyy-MM-dd');

    const parsedHabits = habits.map((habit) => ({
      title: habit.title,
      createdDateStr: format(parseISO(habit.createdAt || new Date().toISOString()), 'yyyy-MM-dd'),
      logs: habit.logs || {}
    }));

    const days = Array.from({ length: 182 }, (_, i) => {
      const dateObj = subDays(today, 181 - i);
      const dateStr = format(dateObj, 'yyyy-MM-dd');
      const isFuture = isBefore(todayStart, startOfDay(dateObj)) && !isSameDay(today, dateObj);

      const completedHabits = [];
      const uncompletedHabits = [];

      for (const habit of parsedHabits) {
        const existed = habit.createdDateStr <= dateStr || dateStr === todayIso;
        const hasLog = Boolean(habit.logs[dateStr]);

        if ((existed && !isFuture) || hasLog) {
          if (hasLog) {
            completedHabits.push(habit.title);
          } else if (!isFuture) {
            uncompletedHabits.push(habit.title);
          }
        }
      }

      return {
        dateObj,
        dateFormatted: format(dateObj, 'MMMM do, yyyy'),
        dateStr,
        count: completedHabits.length,
        completedHabits,
        uncompletedHabits
      };
    });

    const grouped = [];
    for (let i = 0; i < days.length; i += 7) {
      grouped.push(days.slice(i, i + 7));
    }
    return grouped;
  }, [habits]);

  if (!habits || habits.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center border-2 border-dashed border-[var(--text-muted)]/20 rounded-3xl mt-4">
        <p className="text-[var(--text-muted)] font-medium mb-2">Heatmap is empty.</p>
        <p className="text-[var(--text-muted)] text-sm">Add habits to start visualizing your consistency!</p>
      </div>
    );
  }

  const handleMouseEnter = (e, dayData) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipHalfW = 130;
    const rawX = rect.left + rect.width / 2;
    const clampedX = Math.max(tooltipHalfW + 12, Math.min(window.innerWidth - tooltipHalfW - 12, rawX));
    const showBelow = rect.top < 160;
    setTooltip({
      visible: true,
      x: clampedX,
      y: showBelow ? rect.bottom + 12 : rect.top - 10,
      below: showBelow,
      dateFormatted: dayData.dateFormatted,
      completedHabits: dayData.completedHabits,
      uncompletedHabits: dayData.uncompletedHabits,
      count: dayData.count
    });
  };

  const handleMouseLeave = () => {
    setTooltip((prev) => ({ ...prev, visible: false }));
  };

  return (
    <div className="relative mt-8">
      <div className="bg-[var(--bg-accent)]/30 border border-white/5 rounded-3xl p-6 overflow-x-auto custom-scrollbar relative">
        <div className="flex gap-1.5 min-w-max pb-2">
          {weeks.map((week, wIndex) => (
            <div key={wIndex} className="flex flex-col gap-1.5">
              {week.map((dayData) => (
                <div
                  key={dayData.dateStr}
                  onMouseEnter={(e) => handleMouseEnter(e, dayData)}
                  onMouseLeave={handleMouseLeave}
                  className="w-4 h-4 rounded cursor-pointer transition-transform hover:scale-125"
                  style={{
                    backgroundColor: getLevelColor(dayData.count),
                    border: dayData.count === 0 ? '1px solid var(--text-muted)' : 'none',
                    opacity: dayData.count === 0 ? 0.2 : 1
                  }}
                />
              ))}
            </div>
          ))}
        </div>

        <div className="flex justify-between items-center mt-6 text-xs text-[var(--text-muted)] font-bold uppercase tracking-widest">
          <span>Past 6 Months</span>
          <div className="flex items-center gap-2">
            <span>Less</span>
            <div className="w-3.5 h-3.5 border border-[var(--text-muted)] opacity-20 rounded" />
            <div className="w-3.5 h-3.5 bg-emerald-100 rounded" />
            <div className="w-3.5 h-3.5 bg-emerald-300 rounded" />
            <div className="w-3.5 h-3.5 bg-emerald-500 rounded" />
            <div className="w-3.5 h-3.5 bg-emerald-700 rounded" />
            <span>More</span>
          </div>
        </div>
      </div>

      {tooltip.visible && (
        <div
          className={`fixed z-[9999] bg-[var(--bg-card)] border border-[var(--border-color)] shadow-2xl p-4 rounded-2xl w-[260px] pointer-events-none transform -translate-x-1/2 ${tooltip.below ? '' : '-translate-y-full'}`}
          style={{ top: tooltip.y, left: tooltip.x }}
        >
          <div className="font-bold text-[var(--text-main)] mb-1">{tooltip.dateFormatted}</div>
          <div className="text-xs text-[var(--text-muted)] mb-3">{tooltip.count} habit{tooltip.count !== 1 ? 's' : ''} completed</div>

          <div className="space-y-2">
            {(tooltip.completedHabits.length > 0 || tooltip.uncompletedHabits.length > 0) && (
              <>
                <div className="text-[0.65rem] font-black uppercase text-[var(--text-muted)] tracking-widest border-b border-white/5 pb-1 mb-2">Habits</div>
                {tooltip.completedHabits.map((title, i) => (
                  <div key={`ch-${i}`} className="flex items-center gap-2 text-sm text-[var(--text-main)]">
                    <CheckCircle2 size={14} className="text-emerald-500" /> {title}
                  </div>
                ))}
                {tooltip.uncompletedHabits.map((title, i) => (
                  <div key={`uh-${i}`} className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <Circle size={14} className="text-[var(--text-muted)]/50" /> {title}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HabitHeatmap;
