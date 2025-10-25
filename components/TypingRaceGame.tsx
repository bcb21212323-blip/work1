import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Deck } from '../types';
import { TimerIcon, KeyboardIcon, ChevronLeftIcon } from './Icons';
import { shuffleArray } from '../utils/arrayUtils';

type TypingRaceGameProps = {
  cards: Deck['cards'];
  onGameComplete: (stats: { wpm: number; acc: number }) => void;
};

const TypingRaceGame: React.FC<TypingRaceGameProps> = ({ cards, onGameComplete }) => {
  const [gameDeck, setGameDeck] = useState<Deck['cards']>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [gameState, setGameState] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  
  const [stats, setStats] = useState({ wpm: 0, accuracy: 0, correctChars: 0, totalChars: 0, wordsTyped: 0 });
  
  const timerRef = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cards.length > 0) {
      setGameDeck(shuffleArray(cards));
    }
  }, [cards]);

  const startGame = () => {
    setGameState('playing');
    setTimeLeft(60);
    setCurrentIndex(0);
    setUserInput('');
    setStats({ wpm: 0, accuracy: 0, correctChars: 0, totalChars: 0, wordsTyped: 0 });
    inputRef.current?.focus();
    timerRef.current = window.setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          endGame();
          return 0;
        }
        // Recalculate WPM every second
        setStats(s => ({
            ...s,
            wpm: Math.round((s.correctChars / 5) / ((60 - (prev-1)) / 60)) || 0
        }));
        return prev - 1;
      });
    }, 1000);
  };
  
  const endGame = useCallback(() => {
      if (timerRef.current) clearInterval(timerRef.current);
      setGameState('finished');
      const finalWpm = Math.round((stats.correctChars / 5) / 1) || 0;
      const finalAccuracy = Math.round((stats.correctChars / stats.totalChars) * 100) || 0;
      setStats(s => ({...s, wpm: finalWpm, accuracy: finalAccuracy }));
  }, [stats.correctChars, stats.totalChars]);

  const resetGame = () => {
    setGameDeck(shuffleArray(cards));
    setGameState('ready');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const currentWord = gameDeck[currentIndex].word;
    
    if (value.endsWith(' ')) {
      if (value.trim() === currentWord) {
        setStats(s => ({
            ...s,
            correctChars: s.correctChars + currentWord.length + 1, // +1 for space
            totalChars: s.totalChars + currentWord.length + 1,
            wordsTyped: s.wordsTyped + 1
        }));
        
        setCurrentIndex(i => (i + 1) % gameDeck.length);
        setUserInput('');

      }
    } else {
      setUserInput(value);
    }
  };
  
  useEffect(() => {
    return () => {
        if(timerRef.current) clearInterval(timerRef.current);
    }
  }, []);

  const currentCard = gameDeck[currentIndex];
  
  if (cards.length < 5) {
     return (
      <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-2xl font-bold mb-4">Typing Race</h2>
        <p className="text-slate-400 mb-6">You need at least 5 cards to play this game.</p>
        <button onClick={() => onGameComplete({ wpm: 0, acc: 0 })} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
          Back to Games
        </button>
      </div>
    );
  }

  if (gameState === 'ready' || gameState === 'finished') {
    return (
      <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-3xl font-bold mb-4 text-cyan-400">Typing Race</h2>
        {gameState === 'finished' && (
          <div className="mb-8">
            <p className="text-xl text-slate-300 mb-6">Time's up!</p>
            <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 bg-slate-900 rounded-lg">
                    <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-500">{stats.wpm}</p>
                    <p className="text-slate-400">WPM</p>
                </div>
                 <div className="p-4 bg-slate-900 rounded-lg">
                    <p className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-500">{stats.accuracy}%</p>
                    <p className="text-slate-400">Accuracy</p>
                </div>
            </div>
          </div>
        )}
        <div className="flex justify-center gap-4">
          <button onClick={gameState === 'ready' ? startGame : resetGame} className="px-6 py-3 bg-teal-500 text-slate-900 font-semibold rounded-lg hover:bg-teal-400 transition-colors">
            {gameState === 'ready' ? 'Start 60s Race' : 'Play Again'}
          </button>
          <button onClick={() => onGameComplete({ wpm: stats.wpm, acc: stats.accuracy })} className="px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 transition-colors">
            Back to Games
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto flex flex-col items-center gap-6">
       <div className="w-full flex justify-between items-center p-4 bg-slate-800 border border-slate-700 rounded-lg">
            <div className="flex items-center gap-4">
                <button onClick={() => {endGame(); onGameComplete({ wpm: stats.wpm, acc: stats.accuracy })}} className="p-2 rounded-full hover:bg-slate-700 transition-colors" aria-label="Back to practice hub">
                <ChevronLeftIcon className="w-6 h-6 text-slate-400" />
                </button>
                <div className="text-center">
                    <p className="text-slate-400">Time</p>
                    <p className="text-2xl font-bold">{timeLeft}s</p>
                </div>
            </div>
            <div className="text-center">
                <p className="text-slate-400">WPM</p>
                <p className="text-2xl font-bold">{stats.wpm}</p>
            </div>
       </div>
      
      <div className="w-full p-6 text-center bg-slate-900/50 rounded-lg border border-slate-700">
        <p className="text-slate-400 mb-2">Definition:</p>
        <p className="text-xl text-slate-200">{currentCard.definition}</p>
      </div>

      <div className="w-full flex items-center justify-center gap-4 text-3xl p-4 bg-slate-800 rounded-lg">
        <span className="text-cyan-400 font-bold">{currentCard.word}</span>
        <KeyboardIcon className="w-8 h-8 text-slate-500"/>
        <span className="text-slate-300">...</span>
      </div>
      
      <input
        ref={inputRef}
        type="text"
        value={userInput}
        onChange={handleInputChange}
        className="w-full p-4 text-2xl text-center bg-slate-900 border-2 border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500"
        placeholder="Type the word above and press space..."
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck="false"
      />
    </div>
  );
};

export default TypingRaceGame;