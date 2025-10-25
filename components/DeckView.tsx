import React, { useState, useMemo } from 'react';
import type { Deck, Flashcard, ViewState } from '../types';
import { PlusIcon, SearchIcon, PuzzleIcon, MicIcon, EditIcon, RefreshCwIcon } from './Icons';
import ConfirmDeleteButton from './ConfirmDeleteButton';

type DeckViewProps = {
  deck: Deck;
  setView: (view: ViewState) => void;
  onUpdateDeckName: (deckId: string, newName: string) => void;
  onAddCard: (deckId: string) => void;
  onEditCard: (card: Flashcard, deckId: string) => void;
  onDeleteCard: (cardId: string, deckId: string) => void;
};

const DeckView: React.FC<DeckViewProps> = ({ deck, setView, onUpdateDeckName, onAddCard, onEditCard, onDeleteCard }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [deckName, setDeckName] = useState(deck.name);

  const today = new Date().toISOString().split('T')[0];
  const dueCards = useMemo(() => deck.cards.filter(card => card.dueDate <= today), [deck.cards, today]);
  
  const filteredDeck = useMemo(() => {
    const searchLower = searchTerm.toLowerCase();
    return deck.cards.filter(card => 
      card.word.toLowerCase().includes(searchLower) ||
      card.definition.toLowerCase().includes(searchLower) ||
      (card.tags && card.tags.some(tag => tag.toLowerCase().includes(searchLower)))
    );
  }, [deck.cards, searchTerm]);

  const handleNameBlur = () => {
      if (deckName.trim() && deckName !== deck.name) {
          onUpdateDeckName(deck.id, deckName);
      } else {
          setDeckName(deck.name);
      }
      setIsEditingName(false);
  };
  
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 justify-between items-start">
        <div>
          <div className="flex items-center gap-2">
            {isEditingName ? (
              <input
                type="text"
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                onBlur={handleNameBlur}
                onKeyDown={(e) => e.key === 'Enter' && handleNameBlur()}
                autoFocus
                className="text-3xl font-bold bg-transparent border-b-2 border-[var(--color-accent-primary)] focus:outline-none"
              />
            ) : (
              <h2 className="text-3xl font-bold text-slate-200">{deck.name}</h2>
            )}
            <button onClick={() => setIsEditingName(true)} className="p-1 text-slate-400 hover:text-white">
              <EditIcon className="w-5 h-5"/>
            </button>
          </div>
          <p className="text-slate-400">{deck.cards.length} cards total, {dueCards.length} due for review.</p>
        </div>
        <button onClick={() => setView({ name: 'deck-list' })} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
          Back to Decks
        </button>
      </div>
      
       <div className="p-4 bg-[var(--color-bg-secondary-translucent)] rounded-lg border border-[var(--color-border-primary)]">
        <h3 className="text-lg font-bold text-slate-300 mb-4 text-center">Spaced Learning</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button 
                onClick={() => setView({ name: 'practice-hub', deckId: deck.id })} 
                disabled={deck.cards.length < 3}
                className="p-6 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg flex items-center gap-4 hover:border-[var(--color-accent-secondary)]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
            >
                <PuzzleIcon className="w-8 h-8 text-[var(--color-accent-secondary)] group-disabled:text-slate-600"/>
                <div>
                    <h4 className="text-xl font-bold text-slate-100 group-disabled:text-slate-500">Ready to Learn</h4>
                    <p className="text-sm text-slate-400 group-disabled:text-slate-600">Practice with games</p>
                </div>
            </button>
            <button 
                onClick={() => setView({ name: 'review', deckId: deck.id })} 
                disabled={dueCards.length === 0}
                className="p-6 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg flex items-center gap-4 hover:border-[var(--color-accent-primary)]/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed group"
            >
                <RefreshCwIcon className="w-8 h-8 text-[var(--color-accent-primary)] group-disabled:text-slate-600"/>
                <div>
                    <h4 className="text-xl font-bold text-slate-100 group-disabled:text-slate-500">Ready for Review</h4>
                    <p className="text-sm text-slate-400 group-disabled:text-slate-600">{dueCards.length} cards due</p>
                </div>
            </button>
        </div>
      </div>


      <div>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h3 className="text-2xl font-bold text-slate-300">Cards in this Deck</h3>
          <div className="flex gap-2 items-center">
             <div className="relative w-full sm:w-64">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="text"
                placeholder="Search words or #tags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-md pl-10 pr-4 py-2 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)] transition"
              />
            </div>
             <button onClick={() => onAddCard(deck.id)} className="flex items-center gap-2 px-4 py-2 bg-[var(--color-btn-secondary)] text-[var(--color-text-inverted)] font-semibold rounded-md hover:bg-[var(--color-btn-secondary-hover)] transition-colors">
                <PlusIcon className="w-5 h-5" />
                Add Card
            </button>
          </div>
        </div>

        {deck.cards.length > 0 ? (
          <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
            <ul className="divide-y divide-slate-700">
              {filteredDeck.map(card => (
                <li key={card.id} className="p-4 flex justify-between items-center hover:bg-slate-800 transition-colors">
                  <div className="flex-1 overflow-hidden">
                    <p className="font-bold text-lg text-slate-100 truncate">{card.word}</p>
                    <p className="text-sm text-slate-400 truncate">{card.definition}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <p className="text-xs text-slate-500">Due: {card.dueDate}</p>
                        {card.tags && card.tags.map(tag => (
                            <span key={tag} className="text-xs bg-slate-700 text-[var(--color-accent-primary)] px-2 py-0.5 rounded-full">{tag}</span>
                        ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 ml-4">
                     <button onClick={() => setView({ name: 'pronunciation-trainer', deckId: deck.id })} className="p-2 text-slate-400 hover:text-[var(--color-danger)] transition-colors">
                        <MicIcon className="w-5 h-5"/>
                    </button>
                    <button onClick={() => onEditCard(card, deck.id)} className="p-2 text-slate-400 hover:text-[var(--color-accent-primary)] transition-colors">
                      <EditIcon className="w-5 h-5" />
                    </button>
                    <ConfirmDeleteButton onConfirm={() => onDeleteCard(card.id, deck.id)} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="text-center py-12 px-6 bg-slate-800/50 border border-dashed border-slate-700 rounded-lg">
            <p className="text-slate-400">This deck is empty.</p>
            <p className="text-slate-500">Click "Add Card" to get started!</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DeckView;