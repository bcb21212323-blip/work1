import React, { useState, useEffect } from 'react';
import type { Deck, Flashcard } from '../types';
import { getSentenceFeedback } from '../services/geminiService';
import { SparklesIcon, LoaderCircleIcon, CheckCircleIcon, XIcon, RefreshCwIcon, ChevronLeftIcon } from './Icons';
import { shuffleArray } from '../utils/arrayUtils';

type SentenceCraftGameProps = {
  cards: Deck['cards'];
  onGameComplete: (stats: { correct: number; total: number }) => void;
};

const SentenceCraftGame: React.FC<SentenceCraftGameProps> = ({ cards, onGameComplete }) => {
  const [currentWords, setCurrentWords] = useState<string[]>([]);
  const [userSentence, setUserSentence] = useState('');
  const [feedback, setFeedback] = useState<{ isValid: boolean, feedback: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [sessionStats, setSessionStats] = useState({ correct: 0, total: 0 });

  useEffect(() => {
    if (cards.length >= 3) {
      generateNewChallenge();
    }
  }, [cards]);

  const generateNewChallenge = () => {
    // FIX: Add explicit type to map callback parameter to fix type inference issue.
    setCurrentWords(shuffleArray(cards).slice(0, 3).map((c: Flashcard) => c.word));
    setUserSentence('');
    setFeedback(null);
    setError('');
  };

  const handleSubmit = async () => {
    if (userSentence.trim().length < 5) {
      setError('Please write a complete sentence.');
      return;
    }
    setIsLoading(true);
    setError('');
    setFeedback(null);
    try {
      const result = await getSentenceFeedback(currentWords, userSentence);
      setFeedback(result);
      setSessionStats(s => ({
          total: s.total + 1,
          correct: s.correct + (result.isValid ? 1 : 0)
      }));
    } catch (err) {
      setError('Could not get feedback from AI. Please try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (cards.length < 3) {
    return (
      <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-2xl font-bold mb-4">Sentence Craft</h2>
        <p className="text-slate-400 mb-6">You need at least 3 cards in your deck to play this game.</p>
        <button onClick={() => onGameComplete({ correct: 0, total: 0 })} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
          Back to Games
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto p-6 bg-slate-800/50 border border-slate-700 rounded-lg space-y-6">
        <div className="relative flex justify-center items-center">
            <button 
                onClick={() => onGameComplete(sessionStats)} 
                className="absolute left-0 p-2 rounded-full hover:bg-slate-700 transition-colors" 
                aria-label="Back to practice hub"
            >
                <ChevronLeftIcon className="w-6 h-6 text-slate-400" />
            </button>
            <h2 className="text-2xl font-bold text-slate-300">Sentence Craft (AI)</h2>
        </div>

      <div className="p-6 bg-slate-900/50 rounded-lg border border-slate-700">
        <p className="text-slate-400 mb-2">Use these words in a single sentence:</p>
        <div className="flex flex-wrap gap-3">
          {currentWords.map(word => (
            <span key={word} className="px-3 py-1 bg-teal-500/20 text-teal-300 font-mono font-semibold rounded-full border border-teal-500/30">
              {word}
            </span>
          ))}
        </div>
      </div>

      <div>
        <textarea
          value={userSentence}
          onChange={(e) => setUserSentence(e.target.value)}
          rows={4}
          placeholder="Write your sentence here..."
          className="w-full bg-slate-900 border border-slate-600 rounded-md p-3 focus:ring-cyan-500 focus:border-cyan-500 transition"
          disabled={isLoading || !!feedback}
        />
        {error && <p className="text-sm text-red-400 mt-1">{error}</p>}
      </div>

      {feedback && (
        <div className={`p-4 rounded-lg border ${feedback.isValid ? 'bg-green-900/20 border-green-500/30' : 'bg-yellow-900/20 border-yellow-500/30'}`}>
          <h4 className="font-semibold text-cyan-400 mb-2 flex items-center gap-2"><SparklesIcon className="w-5 h-5"/> AI Feedback</h4>
          <div className="flex items-start gap-3">
            {feedback.isValid
              ? <CheckCircleIcon className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5"/>
              : <XIcon className="w-6 h-6 text-yellow-400 flex-shrink-0 mt-0.5"/>
            }
            <p className="text-slate-300">{feedback.feedback}</p>
          </div>
        </div>
      )}

      <div className="flex justify-end gap-4">
        {feedback ? (
          <button
            onClick={generateNewChallenge}
            className="flex items-center gap-2 px-6 py-3 font-semibold rounded-lg bg-cyan-600 text-white hover:bg-cyan-500 transition-colors"
          >
            <RefreshCwIcon className="w-5 h-5" />
            Next Challenge
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            disabled={isLoading || !userSentence.trim()}
            className="flex items-center justify-center gap-2 px-6 py-3 font-semibold rounded-lg bg-teal-600 text-white hover:bg-teal-500 transition-colors disabled:bg-slate-600 w-48"
          >
            {isLoading ? <LoaderCircleIcon className="w-6 h-6 animate-spin"/> : 'Get Feedback'}
          </button>
        )}
      </div>
    </div>
  );
};

export default SentenceCraftGame;