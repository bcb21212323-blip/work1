import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Deck, Flashcard } from '../types';
import { CheckCircleIcon, XIcon, ChevronLeftIcon } from './Icons';
import { shuffleArray } from '../utils/arrayUtils';

type WordScrambleGameProps = {
  cards: Deck['cards'];
  onGameComplete: (stats: { correct: number; total: number }) => void;
  onCorrectAnswer: () => void;
};

const scrambleWord = (word: string): string => {
  if (word.length <= 1) return word;
  let scrambled: string;
  do {
    scrambled = shuffleArray(word.split('')).join('');
  } while (scrambled === word);
  return scrambled;
};

const WordScrambleGame: React.FC<WordScrambleGameProps> = ({ cards, onGameComplete, onCorrectAnswer }) => {
  const [questions, setQuestions] = useState<{ word: string; definition: string; scrambled: string }[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);

  const setupGame = useCallback(() => {
    if (cards.length > 0) {
      const gameDeck = shuffleArray(cards).slice(0, 10);
      setQuestions(
        // FIX: Add explicit type to map callback parameter to fix type inference issue.
        gameDeck.map((card: Flashcard) => ({
          word: card.word,
          definition: card.definition,
          scrambled: scrambleWord(card.word),
        }))
      );
      setCurrentIndex(0);
      setScore(0);
      setUserInput('');
      setFeedback(null);
    }
  }, [cards]);

  useEffect(() => {
    setupGame();
  }, [setupGame]);

  const currentQuestion = useMemo(() => questions[currentIndex], [questions, currentIndex]);
  const isQuizFinished = !currentQuestion;

  const handleNextQuestion = useCallback(() => {
      setCurrentIndex(i => i + 1);
      setUserInput('');
      setFeedback(null);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (feedback) return;

    if (userInput.trim().toLowerCase() === currentQuestion.word.toLowerCase()) {
      setFeedback('correct');
      setScore(s => s + 1);
      onCorrectAnswer();
      setTimeout(handleNextQuestion, 1200);
    } else {
      setFeedback('incorrect');
    }
  };

  const handleSkip = () => {
    setFeedback('incorrect');
    setTimeout(handleNextQuestion, 1200);
  };
  
  if (cards.length < 1) {
    return (
      <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-2xl font-bold mb-4">Word Scramble</h2>
        <p className="text-slate-400 mb-6">You need cards in your deck to play this game.</p>
        <button onClick={() => onGameComplete({ correct: 0, total: 0 })} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
          Back to Games
        </button>
      </div>
    );
  }

  if (isQuizFinished) {
    return (
       <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
          <h2 className="text-3xl font-bold mb-4 text-cyan-400">Game Over!</h2>
          <p className="text-xl text-slate-300 mb-6">Your final score is:</p>
          <p className="text-6xl font-bold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-500">
              {score} / {questions.length}
          </p>
          <div className="flex justify-center gap-4">
               <button onClick={setupGame} className="px-6 py-3 bg-teal-500 text-slate-900 font-semibold rounded-lg hover:bg-teal-400 transition-colors">
                  Play Again
              </button>
              <button onClick={() => onGameComplete({ correct: score, total: questions.length })} className="px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 transition-colors">
                  Back to Games
              </button>
          </div>
      </div>
    )
  }
  
  const getBorderColor = () => {
      if (feedback === 'correct') return 'border-green-500 ring-green-500/50';
      if (feedback === 'incorrect') return 'border-red-500 ring-red-500/50';
      return 'border-slate-600 focus-within:border-cyan-500';
  };

  return (
    <div className="max-w-2xl mx-auto flex flex-col items-center gap-6">
      <div className="w-full relative py-4">
            <button 
                onClick={() => onGameComplete({ correct: score, total: currentIndex })} 
                className="absolute left-0 top-1/2 -translate-y-1/2 p-2 rounded-full hover:bg-slate-700 transition-colors" 
                aria-label="Back to practice hub"
            >
                <ChevronLeftIcon className="w-6 h-6 text-slate-400" />
            </button>
            <div className="w-full text-center">
                <p className="text-slate-400">Question {currentIndex + 1} of {questions.length} • Score: {score}</p>
                <div className="w-full bg-slate-700 rounded-full h-2.5 mt-2">
                <div className="bg-cyan-500 h-2.5 rounded-full" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}></div>
                </div>
            </div>
        </div>

      <div className="w-full text-center p-6 bg-slate-800 border border-slate-700 rounded-xl">
        <p className="text-slate-400 mb-2">Definition:</p>
        <p className="text-xl text-slate-200 font-serif leading-relaxed">{currentQuestion.definition}</p>
      </div>
      
      <p className="text-xl text-center text-slate-300">Unscramble this word:</p>
      
      <p className="text-5xl font-bold tracking-[0.2em] text-cyan-400 uppercase p-4 bg-slate-900/50 rounded-lg">
        {currentQuestion.scrambled}
      </p>

      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div className={`p-2 bg-slate-900 rounded-lg border-2 transition-colors ${getBorderColor()}`}>
          <input
            type="text"
            value={userInput}
            onChange={(e) => {
              setUserInput(e.target.value);
              if (feedback === 'incorrect') setFeedback(null);
            }}
            autoFocus
            disabled={!!feedback}
            className="w-full bg-transparent text-center text-3xl font-bold tracking-widest uppercase focus:outline-none"
          />
        </div>

        <div className="flex gap-4">
          <button type="button" onClick={handleSkip} disabled={!!feedback} className="w-full px-4 py-3 font-semibold rounded-lg bg-slate-600 hover:bg-slate-500 transition-colors disabled:opacity-50">
            Skip
          </button>
          <button type="submit" disabled={!!feedback} className="w-full px-4 py-3 font-semibold rounded-lg bg-teal-600 hover:bg-teal-500 transition-colors disabled:opacity-50">
            Submit
          </button>
        </div>
      </form>

      {feedback && (
          <div className={`mt-4 text-center p-3 rounded-lg w-full max-w-sm ${feedback === 'correct' ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
              {feedback === 'correct' 
                  ? <p className="flex items-center justify-center gap-2"><CheckCircleIcon /> Correct!</p>
                  : <p className="flex items-center justify-center gap-2"><XIcon /> The correct answer is: <strong>{currentQuestion.word}</strong></p>
              }
          </div>
      )}
    </div>
  );
};

export default WordScrambleGame;