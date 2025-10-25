import React, { useMemo } from 'react';
import type { AppState, ViewState } from '../types';
import { FlameIcon, StarIcon, ZapIcon, BookCopyIcon } from './Icons';

type DashboardProps = {
  appState: AppState;
  setView: (view: ViewState) => void;
};

const StatCard = ({ title, value, icon, colorClass, secondaryIcon }: { title: string, value: string | number, icon: React.ReactNode, colorClass: string, secondaryIcon: React.ReactNode }) => (
  <div className="bg-[var(--color-bg-tertiary)] p-6 rounded-xl border border-[var(--color-border-primary)] flex flex-col justify-between">
    <div className="flex justify-between items-center text-[var(--color-text-secondary)]">
      <div className="flex items-center gap-2">
        {icon}
        <span>{title}</span>
      </div>
      {secondaryIcon}
    </div>
    <p className={`text-5xl font-bold mt-2 ${colorClass}`}>{value}</p>
  </div>
);

const WeeklyActivityChart = ({ dailyProgress }: { dailyProgress: { [date: string]: number } }) => {
    const weeklyData = useMemo(() => {
        const data = [];
        const dayAbbreviations = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const today = new Date();
        const dayOfWeek = today.getDay(); // Sunday is 0, Monday is 1
        const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1; // Start week on Monday

        for (let i = 0; i < 7; i++) {
            const date = new Date();
            date.setDate(today.getDate() - (offset - i));
            const dateString = date.toISOString().split('T')[0];
            data.push({
                label: dayAbbreviations[i],
                progress: dailyProgress[dateString] || 0
            });
        }
        return data;
    }, [dailyProgress]);

    const maxProgress = Math.max(...weeklyData.map(d => d.progress), 1, 24); // Set a minimum max of 24 for consistent scale

    return (
        <div className="bg-[var(--color-bg-tertiary)] p-6 rounded-xl border border-[var(--color-border-primary)]">
            <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-6">Weekly Activity</h3>
            <div className="h-48 flex items-end justify-around gap-2 relative">
                 <div className="absolute top-0 left-0 bottom-0 flex flex-col justify-between text-xs text-[var(--color-text-tertiary)] -ml-8 text-right w-6 h-full">
                    <span>{maxProgress}</span>
                    <span>{Math.round(maxProgress * 0.75)}</span>
                    <span>{Math.round(maxProgress * 0.5)}</span>
                    <span>{Math.round(maxProgress * 0.25)}</span>
                    <span>0</span>
                </div>
                {weeklyData.map((day, index) => {
                    const height = (day.progress / maxProgress) * 100;
                    return (
                        <div key={index} className="flex-1 flex flex-col items-center justify-end h-full group">
                            <div 
                                className="w-full max-w-[40px] bg-[var(--color-accent-secondary)] rounded-md group-hover:opacity-80 transition-all"
                                style={{ height: `${height}%`, minHeight: '4px' }}
                                title={`${day.progress} cards reviewed`}
                            />
                            <span className="text-sm text-[var(--color-text-secondary)] mt-2">{day.label}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


const Dashboard: React.FC<Omit<DashboardProps, 'setView'>> = ({ appState }) => {
  const { srsStreak, decks, dailyProgress } = appState;

  const cardsStudied = useMemo(() => {
      // FIX: Add explicit types to the reduce function parameters to avoid type inference issues.
      return Object.values(dailyProgress).reduce((sum: number, count: number) => sum + count, 0);
  }, [dailyProgress]);

  const wordsSaved = useMemo(() => {
      return decks.reduce((sum, deck) => sum + deck.cards.length, 0);
  }, [decks]);

  return (
    <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <StatCard title="Current Streak" value={`${srsStreak.current} days`} icon={<div/>} secondaryIcon={<FlameIcon className="w-5 h-5 text-[var(--color-accent-primary)]"/>} colorClass="text-[var(--color-accent-primary)]" />
            <StatCard title="Longest Streak" value={`${srsStreak.longest} days`} icon={<div/>} secondaryIcon={<StarIcon className="w-5 h-5 text-[var(--color-accent-secondary)]"/>} colorClass="text-[var(--color-accent-secondary)]" />
            <StatCard title="Cards Studied" value={cardsStudied} icon={<div/>} secondaryIcon={<ZapIcon className="w-5 h-5 text-[var(--color-warning)]"/>} colorClass="text-[var(--color-warning)]" />
            <StatCard title="Words Saved" value={wordsSaved} icon={<div/>} secondaryIcon={<BookCopyIcon className="w-5 h-5 text-sky-400"/>} colorClass="text-sky-400" />
        </div>
        <WeeklyActivityChart dailyProgress={dailyProgress} />
    </div>
  );
};

export default Dashboard;