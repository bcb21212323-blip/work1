import React, { useState, useEffect, useMemo } from 'react';
import type { Deck, Flashcard } from '../types';
import { shuffleArray } from '../utils/arrayUtils';
import { ChevronLeftIcon } from './Icons';

type FillInTheBlankGameProps = {
  cards: Deck['cards'];
  onGameComplete: (stats: { correct: number; total: number }) => void;
  onCorrectAnswer: () => void;
};

interface GameQuestion {
  sentence: string;
  options: string[];
  correctAnswer: string;
}

const QUESTIONS_PER_QUIZ = 10;

const FillInTheBlankGame: React.FC<FillInTheBlankGameProps> = ({ cards, onGameComplete, onCorrectAnswer }) => {
  const [questions, setQuestions] = useState<GameQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  
  useEffect(() => {
    // FIX: Add explicit types to filter callback parameters to resolve type inference issues.
    const cardsWithExamples = cards.filter((c: Flashcard) => c.aiHelp?.examples?.length > 0);
    if (cardsWithExamples.length > 0 && cards.length >= 4) {
      const shuffledQuizCards = shuffleArray(cardsWithExamples).slice(0, QUESTIONS_PER_QUIZ);
      
      // FIX: Add explicit types to map and filter callback parameters to resolve type inference issues.
      const generatedQuestions = shuffledQuizCards.map((correctCard: Flashcard) => {
        const exampleSentence = shuffleArray(correctCard.aiHelp!.examples)[0];
        const blankedSentence = exampleSentence.replace(new RegExp(`\\b${correctCard.word}\\b`, 'gi'), '______');
        
        const distractors = shuffleArray(cards.filter((c: Flashcard) => c.id !== correctCard.id))
          .slice(0, 3)
          .map((c: Flashcard) => c.word);
        
        const options = shuffleArray([correctCard.word, ...distractors]);
        
        return {
          sentence: blankedSentence,
          options,
          correctAnswer: correctCard.word,
        };
      });
      setQuestions(generatedQuestions);
    }
  }, [cards]);

  const handleAnswerSelect = (answer: string) => {
    if (isAnswered) return;
    
    setIsAnswered(true);
    setSelectedAnswer(answer);
    if (answer === currentQuestion.correctAnswer) {
      setScore(s => s + 1);
      onCorrectAnswer();
    }
  };

  const handleNextQuestion = () => {
    setIsAnswered(false);
    setSelectedAnswer(null);
    setCurrentIndex(i => i + 1);
  };
  
  const restartQuiz = () => {
    setQuestions(shuffleArray(questions));
    setCurrentIndex(0);
    setScore(0);
    setIsAnswered(false);
    setSelectedAnswer(null);
  };

  const isQuizFinished = currentIndex >= questions.length;
  const currentQuestion = questions[currentIndex];

  if (!currentQuestion) {
     return (
      <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
        <h2 className="text-2xl font-bold mb-4">Fill in the Blank</h2>
        <p className="text-slate-400 mb-6">Not enough cards with example sentences to start this game.</p>
        <button onClick={() => onGameComplete({ correct: 0, total: 0 })} className="px-6 py-2 bg-cyan-500 text-slate-900 font-semibold rounded-lg hover:bg-cyan-400 transition-colors">
          Back to Games
        </button>
      </div>
    );
  }
  
  if (isQuizFinished) {
      return (
         <div className="text-center p-8 bg-slate-800/50 rounded-lg border border-slate-700">
            <h2 className="text-3xl font-bold mb-4 text-cyan-400">Quiz Complete!</h2>
            <p className="text-xl text-slate-300 mb-6">Your final score is:</p>
            <p className="text-6xl font-bold mb-8 text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-500">
                {score} / {questions.length}
            </p>
            <div className="flex justify-center gap-4">
                 <button onClick={restartQuiz} className="px-6 py-3 bg-teal-500 text-slate-900 font-semibold rounded-lg hover:bg-teal-400 transition-colors">
                    Play Again
                </button>
                <button onClick={() => onGameComplete({ correct: score, total: questions.length })} className="px-6 py-3 bg-slate-600 text-white font-semibold rounded-lg hover:bg-slate-500 transition-colors">
                    Back to Games
                </button>
            </div>
        </div>
      )
  }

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
                 <p className="text-slate-400">Question {currentIndex + 1} of {questions.length}</p>
                 <div className="w-full bg-slate-700 rounded-full h-2.5 mt-2">
                    <div className="bg-cyan-500 h-2.5 rounded-full" style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}></div>
                </div>
            </div>
        </div>
        
        <p className="text-xl text-center text-slate-300">Complete the sentence:</p>

        <div className="w-full text-center bg-slate-800 border border-slate-700 rounded-xl p-8">
            <p className="text-2xl text-slate-200 font-serif leading-relaxed">{currentQuestion.sentence}</p>
        </div>

        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((option, index) => {
                const isCorrect = option === currentQuestion.correctAnswer;
                let buttonClass = "bg-slate-700 hover:bg-slate-600";
                if (isAnswered) {
                    if (isCorrect) buttonClass = "bg-green-600 ring-2 ring-green-400";
                    else if (option === selectedAnswer) buttonClass = "bg-red-600 ring-2 ring-red-400";
                    else buttonClass = "bg-slate-700 opacity-50";
                }
                
                return (
                    <button
                        key={index}
                        onClick={() => handleAnswerSelect(option)}
                        disabled={isAnswered}
                        className={`w-full p-4 text-lg font-semibold rounded-lg transition-all duration-200 ${buttonClass}`}
                    >
                        {option}
                    </button>
                )
            })}
        </div>
        
        {isAnswered && (
             <button 
                onClick={handleNextQuestion} 
                className="w-full max-w-sm mt-4 px-6 py-3 text-lg font-semibold rounded-lg bg-cyan-500 text-slate-900 hover:bg-cyan-400 transition-transform transform hover:scale-105"
             >
                 {currentIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
            </button>
        )}
    </div>
  );
};

export default FillInTheBlankGame;