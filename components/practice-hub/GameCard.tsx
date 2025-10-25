import React from 'react';

type GameCardProps = {
    title: string;
    description: string;
    icon: React.ReactNode;
    onClick: () => void;
    disabled: boolean;
    disabledText: string;
};

const GameCard: React.FC<GameCardProps> = ({ title, description, icon, onClick, disabled, disabledText }) => {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className="w-full p-6 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg text-left flex items-start gap-4 hover:bg-[var(--color-bg-tertiary)] hover:border-[var(--color-accent-primary)]/50 transition-all duration-200 disabled:hover:bg-[var(--color-bg-secondary)] disabled:border-[var(--color-border-primary)] disabled:cursor-not-allowed group"
        >
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-[var(--color-bg-tertiary)] flex items-center justify-center text-[var(--color-accent-primary)] group-hover:bg-[var(--color-accent-primary)]/20 transition-colors group-disabled:text-[var(--color-text-tertiary)] group-disabled:group-hover:bg-[var(--color-bg-tertiary)]">
                {icon}
            </div>
            <div className="flex-grow">
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] group-disabled:text-[var(--color-text-tertiary)]">{title}</h3>
                <p className="text-sm text-[var(--color-text-secondary)] group-disabled:text-slate-600">{description}</p>
                {disabled && <p className="text-xs text-yellow-500 mt-1">{disabledText}</p>}
            </div>
        </button>
    );
};

export default GameCard;