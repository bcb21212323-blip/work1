import React, { useMemo, useState } from 'react';
import { EditIcon } from './Icons';

type DailyStatsProps = {
  dailyProgress: { [date: string]: number };
  dailyGoal: number;
  onUpdateDailyGoal: (newGoal: number) => void;
};

const DailyStats: React.FC<DailyStatsProps> = ({ dailyProgress, dailyGoal, onUpdateDailyGoal }) => {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [newGoal, setNewGoal] = useState(dailyGoal.toString());

  const { todayProgress, averageProgress, weeklyData } = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayCount = dailyProgress[today] || 0;

    const progressValues = Object.values(dailyProgress);
    // FIX: Add explicit types to the reduce function parameters to avoid type inference issues.
    const avg = progressValues.length > 0 ? Math.round(progressValues.reduce((a: number, b: number) => a + b, 0) / progressValues.length) : 0;

    const data = [];
    const dayAbbreviations = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateString = date.toISOString().split('T')[0];
        const progress = dailyProgress[dateString] || 0;
        const heightPercentage = dailyGoal > 0 ? Math.min((progress / dailyGoal) * 100, 100) : 0;
        
        data.push({
            label: dayAbbreviations[date.getDay()],
            progress,
            height: heightPercentage,
            isToday: i === 0
        });
    }

    return { todayProgress: todayCount, averageProgress: avg, weeklyData: data };
  }, [dailyProgress, dailyGoal]);

  const handleGoalUpdate = () => {
    const goalValue = parseInt(newGoal, 10);
    if (!isNaN(goalValue) && goalValue > 0) {
      onUpdateDailyGoal(goalValue);
    }
    setIsEditingGoal(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleGoalUpdate();
    }
  };

  return (
    <div className="p-6 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg space-y-6">
      <h2 className="text-xl font-bold text-slate-300 text-left">Daily Practice Statistics</h2>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center justify-center gap-2 p-3 bg-[var(--color-bg-tertiary)] rounded-lg">
          <div className="text-center">
            <p className="text-sm text-slate-400">Daily Goal</p>
            {isEditingGoal ? (
               <input 
                type="number"
                value={newGoal}
                onChange={(e) => setNewGoal(e.target.value)}
                onBlur={handleGoalUpdate}
                onKeyDown={handleKeyDown}
                autoFocus
                className="w-20 bg-slate-900 border border-slate-600 rounded-md px-2 py-0 text-center text-xl font-bold text-white focus:ring-cyan-500 focus:border-cyan-500"
              />
            ) : (
                <p className="text-2xl font-bold text-white">{dailyGoal}</p>
            )}
            <p className="text-xs text-slate-500">words</p>
          </div>
          <button onClick={() => setIsEditingGoal(true)} className="p-1 text-slate-400 hover:text-white self-start">
            <EditIcon className="w-5 h-5"/>
          </button>
        </div>
        <div className="flex flex-col items-center justify-center p-3">
          <p className="text-sm text-slate-400">Average</p>
          <p className="text-2xl font-bold text-white mt-1">{averageProgress} <span className="text-base font-normal">words</span></p>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span className="flex-shrink-0 pr-2">{dailyGoal}</span>
          <div className="border-t border-dashed border-slate-600 w-full"></div>
        </div>
        <div className="h-24 flex justify-around items-end gap-2 px-2">
          {weeklyData.map((day, index) => (
            <div key={index} title={`${day.progress} words`} className="flex-1 flex flex-col items-center justify-end h-full group">
              <div
                className={`w-1/2 max-w-[10px] rounded-t-md group-hover:bg-cyan-300 ${day.isToday ? 'bg-cyan-400' : 'bg-slate-600'}`}
                style={{ height: `${day.height}%`, transition: 'height 0.3s ease-out' }}
              ></div>
            </div>
          ))}
        </div>
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span className="flex-shrink-0 pr-2">0</span>
          <div className="border-t border-solid border-slate-600 w-full"></div>
        </div>
         <div className="flex justify-around items-center text-xs text-slate-500 px-2">
             {weeklyData.map((day, index) => (
                <span key={index} className={`flex-1 text-center py-1 border-t-2 ${day.isToday ? 'text-cyan-400 font-bold border-cyan-400' : 'border-slate-700'}`}>{day.label}</span>
            ))}
        </div>
      </div>

      <div className="border-t border-slate-700 pt-4 flex flex-col items-center">
        <p className="text-slate-400">Today</p>
        <p className="text-5xl font-bold text-white">{todayProgress}</p>
      </div>
    </div>
  );
};

export default DailyStats;