import React from 'react';
import { XIcon, TimerIcon } from './Icons';

type SessionEndModalProps = {
  isOpen: boolean;
  onContinue: () => void;
  onEnd: () => void;
};

const SessionEndModal: React.FC<SessionEndModalProps> = ({ isOpen, onContinue, onEnd }) => {
  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={onContinue}
    >
      <div 
        className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md p-8 text-center relative transform transition-all animate-in fade-in-0 zoom-in-95"
        onClick={e => e.stopPropagation()}
      >
        <button onClick={onContinue} className="absolute top-4 right-4 text-slate-500 hover:text-white">
          <XIcon />
        </button>

        <TimerIcon className="w-16 h-16 text-[var(--color-accent-primary)] mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-accent-gradient-from)] to-[var(--color-accent-gradient-to)] mb-4">
          Time's Up!
        </h2>
        
        <p className="text-slate-300 text-lg mb-8">Your focused study session is complete. Would you like to continue practicing or end the session?</p>
        
        <div className="flex gap-4">
            <button
            onClick={onEnd}
            className="flex-1 px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 transition-colors"
            >
            End Session
            </button>
            <button
            onClick={onContinue}
            className="flex-1 px-6 py-3 bg-[var(--color-btn-primary)] text-[var(--color-text-inverted)] font-semibold rounded-lg hover:bg-[var(--color-btn-primary-hover)] transition-colors"
            >
            Continue Practicing
            </button>
        </div>
      </div>
    </div>
  );
};

export default SessionEndModal;