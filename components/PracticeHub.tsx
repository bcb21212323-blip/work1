import React from 'react';
import type { Deck, ViewState } from '../types';
import { PencilLineIcon, TargetIcon, MessageSquareQuoteIcon, DumbbellIcon, SwordsIcon, KeyboardIcon, ImageIcon } from './Icons';
import GameCard from './practice-hub/GameCard';

type PracticeHubProps = {
  deck: Deck;
  setView: (view: ViewState) => void;
};

const PracticeHub: React.FC<PracticeHubProps> = ({ deck, setView }) => {
    const cards = deck.cards;
    const canPlayFillInBlank = cards.filter(c => c.aiHelp?.examples?.length > 0).length >= 1 && cards.length >= 4;
    const canPlayDefMatch = cards.length >= 4;
    const canPlaySentenceCraft = cards.length >= 3;
    const canPlayWordScramble = cards.length >= 1;
    const canPlayTypingRace = cards.length >= 5;
    const canPlayImageQuiz = cards.filter(c => c.imageUrl).length >= 4;

    return (
    <div className="space-y-8">
        <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
                <DumbbellIcon className="w-8 h-8 text-indigo-400" />
                <h2 className="text-2xl font-bold text-slate-300">Practice Games</h2>
            </div>
            <button onClick={() => setView({ name: 'deck-view', deckId: deck.id })} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
                Back to Deck
            </button>
        </div>

        <div className="space-y-4">
             <GameCard
                title="Image Quiz"
                description="Match the image to the correct word. A fun way to test your visual memory."
                icon={<ImageIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'image-quiz', deckId: deck.id })}
                disabled={!canPlayImageQuiz}
                disabledText="Requires at least 4 cards with images in your deck."
            />
            <GameCard
                title="Definition Match"
                description="Match the definition to the correct word. A classic test of your knowledge."
                icon={<TargetIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'definition-match', deckId: deck.id })}
                disabled={!canPlayDefMatch}
                disabledText="Requires at least 4 cards in your deck."
            />
            <GameCard
                title="Fill in the Blank"
                description="Choose the correct word to complete the sentence. Tests contextual understanding."
                icon={<PencilLineIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'fill-in-the-blank', deckId: deck.id })}
                disabled={!canPlayFillInBlank}
                disabledText="Requires at least 4 cards, with one having AI examples."
            />
            <GameCard
                title="Word Scramble"
                description="Unscramble the letters to form the correct word. Great for spelling practice."
                icon={<SwordsIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'word-scramble', deckId: deck.id })}
                disabled={!canPlayWordScramble}
                disabledText="Requires at least 1 card in your deck."
            />
            <GameCard
                title="Typing Race"
                description="Test your recall and typing speed by typing the correct word."
                icon={<KeyboardIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'typing-race', deckId: deck.id })}
                disabled={!canPlayTypingRace}
                disabledText="Requires at least 5 cards in your deck."
            />
             <GameCard
                title="Sentence Craft (AI)"
                description="Use a set of words to craft a sentence and get AI-powered feedback."
                icon={<MessageSquareQuoteIcon className="w-6 h-6"/>}
                onClick={() => setView({ name: 'sentence-craft', deckId: deck.id })}
                disabled={!canPlaySentenceCraft}
                disabledText="Requires at least 3 cards in your deck."
            />
        </div>
    </div>
  );
};

export default PracticeHub;