import React, { useMemo } from 'react';
import type { AppState, ViewState } from '../types';
import { ZapIcon } from './Icons';

const DonutChart = ({ segments, totalValue, size = 120, strokeWidth = 15 }: { segments: { percentage: number, color: string }[], totalValue: number, size?: number, strokeWidth?: number }) => {
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    let accumulatedPercentage = 0;

    return (
        <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <circle
                    className="stroke-current text-[var(--color-border-primary)]"
                    strokeWidth={strokeWidth}
                    fill="transparent"
                    r={radius}
                    cx={size / 2}
                    cy={size / 2}
                />
                {segments.map((segment, index) => {
                    const offset = circumference - (segment.percentage / 100 * circumference);
                    const rotation = accumulatedPercentage * 3.6; // Convert percentage to degrees
                    accumulatedPercentage += segment.percentage;

                    return (
                        <circle
                            key={index}
                            className="transform-gpu transition-all duration-700 ease-out"
                            stroke={segment.color}
                            strokeWidth={strokeWidth}
                            strokeDasharray={circumference}
                            strokeDashoffset={offset}
                            strokeLinecap="round"
                            fill="transparent"
                            r={radius}
                            cx={size / 2}
                            cy={size / 2}
                            style={{ transform: `rotate(${rotation - 90}deg)`, transformOrigin: '50% 50%' }}
                        />
                    );
                })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold text-[var(--color-text-primary)]">{totalValue}%</span>
                <span className="text-sm text-[var(--color-text-secondary)]">Accuracy</span>
            </div>
        </div>
    );
};

const StatRow = ({ label, value, total, color, percentage }: { label: string, value: number, total: number, color: string, percentage: number }) => {
    return (
        <div className="space-y-1.5">
            <div className="flex justify-between items-baseline">
                <p className="text-base font-semibold text-[var(--color-text-primary)]">{label}</p>
                <p className="text-base font-mono font-medium text-[var(--color-text-secondary)]">
                    <span className="text-[var(--color-text-primary)]">{value}</span> / {total}
                </p>
            </div>
            <div className="w-full bg-[var(--color-border-primary)] rounded-full h-2.5">
                <div 
                    className="h-2.5 rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${percentage}%`, backgroundColor: color }}
                />
            </div>
        </div>
    );
};


const PracticeDashboard: React.FC<{ appState: AppState, setView: (view: ViewState) => void }> = ({ appState }) => {
    const { gameStats } = appState;

    // FIX: Rename `key` to `id` to avoid conflicts with React's reserved `key` prop.
    const gameData = useMemo(() => [
        { id: 'definitionMatch', name: 'Definition Match', stats: gameStats.definitionMatch, color: '#f59e0b' }, // amber-500
        { id: 'fillInTheBlank', name: 'Fill in the Blank', stats: gameStats.fillInTheBlank, color: '#16a34a' }, // green-600
        { id: 'wordScramble', name: 'Word Scramble', stats: gameStats.wordScramble, color: '#3b82f6' }, // blue-500
        { id: 'imageQuiz', name: 'Image Quiz', stats: gameStats.imageQuiz, color: '#f97316' }, // orange-500
        { id: 'sentenceCraft', name: 'Sentence Craft', stats: gameStats.sentenceCraft, color: '#ef4444' } // red-500
    ], [gameStats]);

    const { totalCorrect, totalAttempted, overallPercentage, segments } = useMemo(() => {
        const totalCorrect = gameData.reduce((sum, game) => sum + game.stats.correct, 0);
        const totalAttempted = gameData.reduce((sum, game) => sum + game.stats.total, 0);
        const overallPercentage = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0;

        const segments = gameData.map(game => ({
            percentage: totalAttempted > 0 ? (game.stats.correct / totalAttempted) * 100 : 0,
            color: game.color
        })).filter(s => s.percentage > 0);

        return { totalCorrect, totalAttempted, overallPercentage, segments };
    }, [gameData]);
    
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-3">
                <ZapIcon className="w-8 h-8 text-[var(--color-accent-primary)]" />
                <h2 className="text-2xl font-bold text-[var(--color-text-primary)]">Game Stats</h2>
            </div>
            <div className="p-6 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-xl flex flex-col items-center space-y-8">
                <DonutChart segments={segments} totalValue={overallPercentage} />
                <div className="w-full space-y-5">
                    {/* FIX: Explicitly type the 'game' parameter to fix type inference issue in the map callback. */}
                    {gameData.map((game: typeof gameData[0]) => (
                        <StatRow 
                            key={game.id}
                            label={game.name}
                            value={game.stats.correct}
                            total={game.stats.total}
                            color={game.color}
                            percentage={game.stats.total > 0 ? (game.stats.correct / game.stats.total) * 100 : 0}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
};

export default PracticeDashboard;