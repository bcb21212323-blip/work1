import React, { useState } from 'react';
import type { ViewState, SessionSettings, Theme } from '../types';
import { TimerIcon, StopCircleIcon } from './Icons';

type SettingsScreenProps = {
    setView: (view: ViewState) => void;
    sessionSettings: SessionSettings;
    onUpdateSessionSettings: (settings: SessionSettings) => void;
    isSessionActive: boolean;
    timeLeft: string;
    onStartSession: (minutes: number) => void;
    onStopSession: () => void;
};

const SettingsScreen: React.FC<SettingsScreenProps> = ({ 
    setView, 
    sessionSettings, 
    onUpdateSessionSettings,
    isSessionActive,
    timeLeft,
    onStartSession,
    onStopSession
}) => {
    const [settings, setSettings] = useState(sessionSettings);
    const [isSaved, setIsSaved] = useState(false);
    const [customHours, setCustomHours] = useState('1');

    const handleSave = () => {
        onUpdateSessionSettings(settings);
        setIsSaved(true);
        setTimeout(() => setIsSaved(false), 2000);
    };

    const handleThemeChange = (theme: Theme) => {
        setSettings(s => ({...s, theme}));
    }

    const handleStart = () => {
        const hours = parseFloat(customHours);
        if (!isNaN(hours) && hours > 0) {
            const minutes = Math.round(hours * 60);
            onStartSession(minutes);
            setView({ name: 'dashboard' }); // Go back to dashboard after starting
        }
    }

    return (
        <div className="max-w-2xl mx-auto p-6 bg-[var(--color-bg-secondary-translucent)] border border-[var(--color-border-primary)] rounded-lg space-y-8">
            <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">Settings</h2>
            
            <div className="border-t border-[var(--color-border-primary)] pt-8">
                 <h2 className="text-xl font-bold mb-4 text-[var(--color-text-primary)] flex items-center gap-2"><TimerIcon className="w-5 h-5"/> Study Session Timer</h2>
                 {isSessionActive ? (
                     <div className="flex items-center justify-between p-4 bg-[var(--color-bg-tertiary)] rounded-lg">
                        <div>
                             <p className="text-sm font-medium text-[var(--color-text-secondary)]">Session active</p>
                             <p className="text-2xl font-bold text-[var(--color-text-primary)]">{timeLeft} remaining</p>
                        </div>
                        <button onClick={onStopSession} className="flex items-center gap-2 px-4 py-2 bg-red-600/80 text-white font-semibold rounded-md hover:bg-red-600">
                           <StopCircleIcon className="w-5 h-5"/> Stop
                        </button>
                     </div>
                 ) : (
                     <div>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-3">Set a duration for your focused study session.</p>
                        <div className="flex items-center gap-3">
                            <input
                                type="number"
                                value={customHours}
                                onChange={(e) => setCustomHours(e.target.value)}
                                min="0.1"
                                step="0.1"
                                className="w-24 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-secondary)] rounded-md px-3 py-2 text-center font-semibold focus:ring-2 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)]"
                                aria-label="Study session duration in hours"
                            />
                            <span className="text-[var(--color-text-secondary)]">hours</span>
                            <button 
                                onClick={handleStart} 
                                className="flex-1 px-4 py-2 bg-[var(--color-btn-primary)] text-[var(--color-text-inverted)] font-semibold rounded-md hover:bg-[var(--color-btn-primary-hover)] transition-colors"
                            >
                                Start Session
                            </button>
                        </div>
                     </div>
                 )}
            </div>

            <div className="border-t border-[var(--color-border-primary)] pt-8">
                 <h2 className="text-xl font-bold mb-4 text-[var(--color-text-primary)]">Appearance</h2>
                 <div>
                    <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-2">Theme</label>
                    <div className="flex gap-4">
                        <button onClick={() => handleThemeChange('light')} className={`p-2 rounded-lg border-2 ${settings.theme === 'light' ? 'border-[var(--color-accent-primary)]' : 'border-transparent'}`}>
                            <div className="w-16 h-10 rounded-md bg-[#f8fafc] border border-[#e2e8f0] flex items-center justify-center text-[#0f172a] text-xs">Light</div>
                        </button>
                         <button onClick={() => handleThemeChange('dark')} className={`p-2 rounded-lg border-2 ${settings.theme === 'dark' ? 'border-[var(--color-accent-primary)]' : 'border-transparent'}`}>
                            <div className="w-16 h-10 rounded-md bg-[#0f172a] border border-[#334155] flex items-center justify-center text-[#f8fafc] text-xs">Dark</div>
                        </button>
                         <button onClick={() => handleThemeChange('black')} className={`p-2 rounded-lg border-2 ${settings.theme === 'black' ? 'border-[var(--color-accent-primary)]' : 'border-transparent'}`}>
                            <div className="w-16 h-10 rounded-md bg-[#000000] border border-[#262626] flex items-center justify-center text-[#e5e5e5] text-xs">Black</div>
                        </button>
                    </div>
                 </div>
            </div>
            
            <div className="flex items-center gap-4 pt-8 border-t border-[var(--color-border-primary)]">
                <button
                    onClick={() => setView({ name: 'dashboard' })}
                    className="flex-1 px-4 py-2 bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)] rounded-md hover:bg-[var(--color-border-primary)] transition-colors"
                    >
                    Back to Dashboard
                </button>
                 <button
                    onClick={handleSave}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 font-semibold rounded-md transition-colors ${isSaved ? 'bg-[var(--color-success)] text-white' : 'bg-[var(--color-btn-primary)] text-[var(--color-text-inverted)] hover:bg-[var(--color-btn-primary-hover)]'}`}
                >
                    {isSaved ? 'Saved!' : 'Save Settings'}
                </button>
            </div>
        </div>
    );
};

export default SettingsScreen;
