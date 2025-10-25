import React, { useState, useEffect, useCallback } from 'react';
import type { Flashcard, ReviewRating, Deck } from '../types';
import FlashcardComponent from './Flashcard';

type ReviewSessionProps = {
  cards: Deck['cards'];
  onSessionComplete: () => void;
  onReview: (card: Flashcard, rating: ReviewRating) => void;
};

const ReviewSession: React.FC<ReviewSessionProps> = ({ cards, onSessionComplete, onReview }) => {
  const [reviewQueue, setReviewQueue] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    // Shuffle the due cards to make sessions less predictable
    setReviewQueue([...cards].sort(() => Math.random() - 0.5));
  }, [cards]);

  const handleNextCard = useCallback((rating: ReviewRating) => {
    const currentCard = reviewQueue[currentIndex];
    onReview(currentCard, rating);

    if (currentIndex + 1 < reviewQueue.length) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    } else {
      onSessionComplete();
    }
  }, [currentIndex, onReview, reviewQueue, onSessionComplete]);

  if (reviewQueue.length === 0) {
    return (
      <div className="text-center p-8 bg-[var(--color-bg-tertiary)] rounded-lg border border-[var(--color-border-primary)]">
        <h2 className="text-2xl font-bold mb-4">All Done!</h2>
        <p className="text-[var(--color-text-secondary)] mb-6">You've reviewed all your due cards for today. Great job!</p>
        <button onClick={onSessionComplete} className="px-6 py-2 bg-[var(--color-btn-primary)] text-[var(--color-text-inverted)] font-semibold rounded-lg hover:bg-[var(--color-btn-primary-hover)] transition-colors">
          Back to Dashboard
        </button>
      </div>
    );
  }

  const currentCard = reviewQueue[currentIndex];

  return (
    <div className="flex flex-col items-center gap-8">
        <div className="w-full text-center">
            <p className="text-[var(--color-text-secondary)]">Cards remaining: {reviewQueue.length - currentIndex}</p>
            <div className="w-full bg-[var(--color-bg-tertiary)] rounded-full h-2.5 mt-2">
                <div className="bg-[var(--color-accent-primary)] h-2.5 rounded-full" style={{ width: `${((currentIndex + 1) / reviewQueue.length) * 100}%` }}></div>
            </div>
        </div>
      <FlashcardComponent card={currentCard} isFlipped={isFlipped} />
      
      {!isFlipped ? (
        <button
          onClick={() => setIsFlipped(true)}
          className="w-full max-w-md px-6 py-3 text-lg font-semibold rounded-lg bg-[var(--color-btn-secondary)] text-[var(--color-text-inverted)] hover:bg-[var(--color-btn-secondary-hover)] transition-transform transform hover:scale-105"
        >
          Show Answer
        </button>
      ) : (
        <div className="w-full max-w-md grid grid-cols-3 gap-3">
          <button onClick={() => handleNextCard('Hard')} className="px-4 py-3 font-semibold rounded-lg bg-[var(--color-danger)]/80 hover:bg-[var(--color-danger)] transition-colors">Hard</button>
          <button onClick={() => handleNextCard('Good')} className="px-4 py-3 font-semibold rounded-lg bg-[var(--color-warning)]/80 hover:bg-[var(--color-warning)] transition-colors">Good</button>
          <button onClick={() => handleNextCard('Easy')} className="px-4 py-3 font-semibold rounded-lg bg-[var(--color-success)]/80 hover:bg-[var(--color-success)] transition-colors">Easy</button>
        </div>
      )}
    </div>
  );
};

export default ReviewSession;