
import type { Flashcard, ReviewRating } from '../types';

export function updateCardSRS(card: Flashcard, rating: ReviewRating): Flashcard {
  let { repetition, interval, easeFactor } = card;

  if (rating === 'Hard') {
    repetition = 0;
    interval = 1;
  } else {
    repetition += 1;
    if (repetition === 1) {
      interval = 1;
    } else if (repetition === 2) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
  }

  if (rating === 'Easy') {
    easeFactor += 0.15;
  } else if (rating === 'Hard') {
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  }

  // Cap interval to avoid excessively long periods
  interval = Math.min(interval, 365);

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + interval);
  
  const newHistoryEntry = {
      timestamp: Date.now(),
      rating,
  };

  return {
    ...card,
    repetition,
    interval,
    easeFactor,
    dueDate: dueDate.toISOString().split('T')[0],
    history: [...(card.history || []), newHistoryEntry],
  };
}
