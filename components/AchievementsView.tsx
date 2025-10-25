import React from 'react';
import type { ViewState, AppState } from '../types';
import { achievementsList } from '../services/achievementsService';
import { AwardIcon, XIcon } from './Icons';

type AchievementsViewProps = {
  appState: AppState;
  setView: (view: ViewState) => void;
};

const AchievementsView: React.FC<AchievementsViewProps> = ({ appState, setView }) => {
  const unlockedCount = appState.unlockedAchievements.length;
  const totalCount = achievementsList.length;

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <AwardIcon className="w-8 h-8 text-amber-400" />
          <div>
            <h2 className="text-3xl font-bold text-slate-200">Achievements</h2>
            <p className="text-slate-400">You've unlocked {unlockedCount} of {totalCount} badges.</p>
          </div>
        </div>
        <button onClick={() => setView({ name: 'dashboard' })} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
          Back to Dashboard
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {achievementsList.map(ach => {
          const isUnlocked = appState.unlockedAchievements.includes(ach.id);
          const Icon = ach.icon;
          return (
            <div
              key={ach.id}
              className={`p-4 rounded-lg flex flex-col items-center text-center transition-all duration-300
                ${isUnlocked
                  ? 'bg-amber-500/10 border border-amber-500/30'
                  : 'bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] opacity-60'
                }`
              }
            >
              <div className={`w-16 h-16 mb-3 rounded-full flex items-center justify-center
                ${isUnlocked ? 'bg-amber-500/20 text-amber-400' : 'bg-[var(--color-bg-tertiary)] text-[var(--color-text-tertiary)]'}`
              }>
                <Icon className="w-8 h-8" />
              </div>
              <h3 className={`font-bold ${isUnlocked ? 'text-amber-300' : 'text-slate-300'}`}>{ach.name}</h3>
              <p className="text-xs text-slate-400 mt-1">{ach.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default AchievementsView;