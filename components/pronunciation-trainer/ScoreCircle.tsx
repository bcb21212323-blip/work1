import React from 'react';

type ScoreCircleProps = {
    score: number;
};

const ScoreCircle: React.FC<ScoreCircleProps> = ({ score }) => {
    const circumference = 2 * Math.PI * 54; // 2 * pi * radius
    const offset = circumference - (score / 100) * circumference;

    const getScoreColor = () => {
        if (score >= 85) return 'stroke-green-400';
        if (score >= 60) return 'stroke-yellow-400';
        return 'stroke-red-400';
    };

    return (
        <div className="relative w-40 h-40">
            <svg className="w-full h-full" viewBox="0 0 120 120">
                <circle
                    className="stroke-slate-700"
                    strokeWidth="12"
                    fill="transparent"
                    r="54"
                    cx="60"
                    cy="60"
                />
                <circle
                    className={`transform -rotate-90 origin-center transition-all duration-1000 ease-out ${getScoreColor()}`}
                    strokeWidth="12"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    fill="transparent"
                    r="54"
                    cx="60"
                    cy="60"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <span className={`text-4xl font-bold ${getScoreColor().replace('stroke-', 'text-')}`}>{score}%</span>
                 <span className="text-sm text-slate-400">Accuracy</span>
            </div>
        </div>
    );
};

export default ScoreCircle;
