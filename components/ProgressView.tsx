import React, { useMemo, useState } from 'react';
import { EditIcon, FlameIcon, AwardIcon } from './Icons';
import type { AppState, ViewState } from '../types';

type ProgressViewProps = {
  appState: AppState;
  setView: (view: ViewState) => void;
  onUpdateSRSGoal: (newGoal: number) => void;
};

const ProgressView: React.FC<ProgressViewProps> = ({ appState, setView, onUpdateSRSGoal }) => {
  const { dailyProgress, sessionSettings, srsStreak, readingStreak } = appState;
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [newGoal, setNewGoal] = useState(sessionSettings.srsGoal.toString());

  const { todayProgress, averageProgress, weeklyData } = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayCount = dailyProgress[today] || 0;

    const progressValues = Object.values(dailyProgress);
    // FIX: Add explicit types to the reduce function parameters to avoid type inference issues.
    const avg = progressValues.length > 0 ? Math.round(progressValues.reduce((a: number, b: number) => a + b, 0) / progressValues.length) : 0;

    const data = [];
    const dayAbbreviations = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateString = date.toISOString().split('T')[0];
        const progress = dailyProgress[dateString] || 0;
        const heightPercentage = sessionSettings.srsGoal > 0 ? Math.min((progress / sessionSettings.srsGoal) * 100, 100) : 0;
        
        data.push({
            label: dayAbbreviations[date.getDay()],
            progress,
            height: heightPercentage,
            isToday: i === 0
        });
    }

    return { todayProgress: todayCount, averageProgress: avg, weeklyData: data };
  }, [dailyProgress, sessionSettings.srsGoal]);


  const handleGoalUpdate = () => {
    const goalValue = parseInt(newGoal, 10);
    if (!isNaN(goalValue) && goalValue > 0) {
        onUpdateSRSGoal(goalValue);
    } else {
        setNewGoal(sessionSettings.srsGoal.toString());
    }
    setIsEditingGoal(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleGoalUpdate();
    if (e.key === 'Escape') setIsEditingGoal(false);
  };

  return (
    <div className="space-y-6">
        <div className="p-6 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg space-y-6">
            <h2 className="text-xl font-bold text-slate-200 text-center">Daily Training Statistics</h2>

            <div className="flex justify-between items-start text-slate-400">
                <div className="text-sm">
                    <span>Average </span>
                    <span className="font-bold text-white">{averageProgress}</span>
                    <span> words</span>
                </div>
                <div className="flex items-center gap-2">
                <div className="text-right">
                        <p className="text-sm">Daily Goal</p>
                        {isEditingGoal ? (
                            <input 
                                type="number"
                                value={newGoal}
                                onChange={(e) => setNewGoal(e.target.value)}
                                onBlur={handleGoalUpdate}
                                onKeyDown={handleKeyDown}
                                autoFocus
                                className="w-16 bg-slate-900 border border-slate-600 rounded-md text-center text-xl font-bold text-white focus:ring-cyan-500 focus:border-cyan-500"
                            />
                        ) : (
                            <p className="text-2xl font-bold text-white">{sessionSettings.srsGoal}</p>
                        )}
                        <p className="text-xs text-slate-500">words</p>
                </div>
                <button onClick={() => setIsEditingGoal(e => !e)} className="p-1 text-slate-400 hover:text-white self-center">
                        <EditIcon className="w-5 h-5"/>
                    </button>
                </div>
            </div>

            <div className="space-y-1">
                <div className="flex justify-between items-center text-xs text-slate-400">
                    <span className="flex-shrink-0 pr-2">{sessionSettings.srsGoal}</span>
                    <div className="border-t border-dashed border-slate-600 w-full"></div>
                </div>
                <div className="h-24 flex justify-around items-end gap-2 px-2">
                {weeklyData.map((day, index) => (
                    <div key={index} title={`${day.progress} words`} className="w-full flex flex-col items-center justify-end h-full group">
                        <div
                            className={`w-full max-w-[12px] rounded-t-sm transition-colors duration-200 ${day.isToday ? 'bg-cyan-400 group-hover:bg-cyan-300' : 'bg-slate-600 group-hover:bg-slate-500'}`}
                            style={{ height: `${day.height}%`, minHeight: '2px' }}
                        ></div>
                    </div>
                ))}
                </div>
                <div className="border-t border-solid border-slate-700 w-full"></div>
                <div className="flex justify-around items-center text-xs text-slate-500 px-2 pt-1">
                    {weeklyData.map((day, index) => (
                        <span key={index} className={`w-full text-center ${day.isToday ? 'text-cyan-400 font-bold' : ''}`}>{day.label}</span>
                    ))}
                </div>
            </div>

            <div className="border-t border-slate-700 pt-4 flex flex-col items-center">
                <p className="text-slate-400">Today</p>
                <p className="text-6xl font-bold text-white">{todayProgress}</p>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg text-center">
                <p className="text-sm text-slate-400 flex items-center justify-center gap-1"><FlameIcon className="w-4 h-4 text-orange-400"/> SRS Streak</p>
                <p className="text-3xl font-bold">{srsStreak.current} <span className="text-base font-normal">days</span></p>
            </div>
            <div className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg text-center">
                <p className="text-sm text-slate-400 flex items-center justify-center gap-1"><FlameIcon className="w-4 h-4 text-orange-400"/> Reading Streak</p>
                <p className="text-3xl font-bold">{readingStreak.current} <span className="text-base font-normal">days</span></p>
            </div>
        </div>

        <button onClick={() => setView({ name: 'achievements' })} className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-600/20 border border-amber-500/30 text-amber-300 font-semibold rounded-md hover:bg-amber-600/30 transition-colors">
            <AwardIcon className="w-5 h-5" />
            View My Achievements
        </button>
    </div>
  );
};

export default ProgressView;