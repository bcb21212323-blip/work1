import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Flashcard, Deck } from '../types';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { getPronunciationFeedback } from '../services/geminiService';
import { MicIcon, StopCircleIcon, LoaderCircleIcon, SparklesIcon, XIcon } from './Icons';
import { shuffleArray } from '../utils/arrayUtils';
import ScoreCircle from './pronunciation-trainer/ScoreCircle';

// --- Main Component ---
type PronunciationTrainerProps = {
  cards: Deck['cards'];
  onComplete: () => void;
};

const PronunciationTrainer: React.FC<PronunciationTrainerProps> = ({ cards, onComplete }) => {
    const [practiceDeck, setPracticeDeck] = useState<Flashcard[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [status, setStatus] = useState<'idle' | 'listening' | 'processing' | 'feedback'>('idle');
    const [feedback, setFeedback] = useState<{ score: number, feedback: string } | null>(null);

    const { transcript, startListening, stopListening, isListening, hasRecognitionSupport, error: speechError } = useSpeechRecognition();
    
    useEffect(() => {
        if (cards.length > 0) {
            setPracticeDeck(shuffleArray(cards));
        }
    }, [cards]);
    
    const currentCard = useMemo(() => practiceDeck[currentIndex], [practiceDeck, currentIndex]);

    const handleRecord = () => {
        setFeedback(null);
        setStatus('listening');
        startListening();
    };
    
    const handleStop = useCallback(() => {
        if (isListening) {
            stopListening();
            setStatus('processing');
        }
    }, [isListening, stopListening]);
    
    useEffect(() => {
        // Automatically transition to processing when recognition ends naturally
        if (!isListening && status === 'listening') {
            setStatus('processing');
        }
        
        // Trigger analysis when listening stops and we are in processing state
        if (!isListening && status === 'processing' && currentCard) {
            const analyze = async () => {
                 // Also prevent API call if transcript is empty
                if (!transcript.trim()) {
                    setFeedback({ score: 0, feedback: "It seems I didn't hear anything. Make sure your microphone is working and try speaking a bit louder." });
                    setStatus('feedback');
                    return;
                }
                const result = await getPronunciationFeedback(currentCard.word, transcript);
                setFeedback(result);
                setStatus('feedback');
            }
            analyze();
        }
    }, [isListening, status, transcript, currentCard]);

    const handleNext = () => {
        setFeedback(null);
        setStatus('idle');
        if (currentIndex < practiceDeck.length - 1) {
            setCurrentIndex(prev => prev + 1);
        } else {
            // Optional: Reshuffle and start over or end session
            setPracticeDeck(shuffleArray(cards)); // reshuffle
            setCurrentIndex(0);
        }
    };
    
    if (!hasRecognitionSupport) {
         return (
            <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
                <h2 className="text-2xl font-bold mb-4">Feature Not Supported</h2>
                <p className="text-slate-400 mb-6">Speech recognition is not available in your browser. Please try Chrome or Safari.</p>
                <button onClick={onComplete} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
                    Back to Dashboard
                </button>
            </div>
        );
    }

    if (practiceDeck.length === 0) {
        return (
            <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
                <h2 className="text-2xl font-bold mb-4">No Cards to Practice</h2>
                <p className="text-slate-400 mb-6">You need at least one card in your deck to use the Pronunciation Trainer.</p>
                <button onClick={onComplete} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
                    Back to Dashboard
                </button>
            </div>
        );
    }
    
    const RecordButton = () => {
        const buttonContent = {
            idle: { icon: <MicIcon className="w-10 h-10" />, text: "Tap to Speak", color: "bg-rose-600 hover:bg-rose-500", disabled: false },
            listening: { icon: <StopCircleIcon className="w-10 h-10" />, text: "Listening...", color: "bg-slate-600 animate-pulse", disabled: false },
            processing: { icon: <LoaderCircleIcon className="w-10 h-10 animate-spin" />, text: "Analyzing...", color: "bg-cyan-700", disabled: true },
            feedback: { icon: <MicIcon className="w-10 h-10" />, text: "Try Again", color: "bg-rose-600 hover:bg-rose-500", disabled: false },
        };
        const { icon, text, color, disabled } = buttonContent[status];
        
        return (
             <button
                onClick={status === 'listening' ? handleStop : handleRecord}
                disabled={disabled}
                className={`w-40 h-40 rounded-full flex flex-col items-center justify-center text-white transition-colors duration-300 ${color} disabled:cursor-not-allowed`}
            >
                {icon}
                <span className="mt-2 text-sm font-semibold">{text}</span>
            </button>
        )
    };

    return (
        <div className="max-w-3xl mx-auto p-6 bg-slate-800/50 border border-slate-700 rounded-lg flex flex-col items-center space-y-8">
            <div className="w-full flex justify-between items-center">
                <h2 className="text-2xl font-bold text-slate-300">Pronunciation Trainer</h2>
                <button onClick={onComplete} className="p-2 text-slate-500 hover:text-white"><XIcon/></button>
            </div>
            
             <div className="w-full text-center">
                 <p className="text-slate-400">Card {currentIndex + 1} of {practiceDeck.length}</p>
                 <div className="w-full bg-slate-700 rounded-full h-2.5 mt-2">
                    <div className="bg-rose-500 h-2.5 rounded-full" style={{ width: `${((currentIndex + 1) / practiceDeck.length) * 100}%` }}></div>
                </div>
            </div>

            <div className="p-8 bg-slate-900/50 w-full rounded-lg text-center">
                <p className="text-slate-400 mb-2">Say this word out loud:</p>
                <h3 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">{currentCard.word}</h3>
            </div>
            
            <div className="flex flex-col md:flex-row items-center justify-center gap-8 w-full min-h-[200px]">
                {status !== 'feedback' ? (
                     <RecordButton />
                ) : feedback && (
                    <>
                       <ScoreCircle score={feedback.score} />
                       <div className="flex-1 w-full p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                            <h4 className="font-semibold text-cyan-400 mb-2 flex items-center gap-2"><SparklesIcon className="w-5 h-5"/> AI Feedback</h4>
                            <p className="text-slate-300 mb-4">{feedback.feedback}</p>
                            <div className="text-xs text-slate-500 italic">You said: "{transcript}"</div>
                       </div>
                    </>
                )}
            </div>
            
             {speechError && <p className="text-sm text-red-400">{speechError}</p>}
            
             <div className="w-full flex justify-end gap-4 pt-4 border-t border-slate-700">
                 <button 
                    onClick={handleRecord}
                    disabled={status === 'listening' || status === 'processing'}
                    className="px-6 py-3 font-semibold rounded-lg bg-slate-600 text-white hover:bg-slate-500 transition-colors disabled:bg-slate-700 disabled:text-slate-500"
                >
                    {status === 'feedback' ? 'Try Again' : 'Record'}
                </button>
                 <button 
                    onClick={handleNext}
                    className="px-6 py-3 font-semibold rounded-lg bg-cyan-600 text-white hover:bg-cyan-500 transition-colors"
                >
                    Next Word
                </button>
            </div>
        </div>
    );
};

export default PronunciationTrainer;