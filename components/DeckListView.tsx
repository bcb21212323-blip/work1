import React, { useState } from 'react';
import type { Deck, ViewState, AppState } from '../types';
import { PlusIcon, FileUpIcon, FileDownIcon, Wand2Icon, LoaderCircleIcon } from './Icons';
import ConfirmDeleteButton from './ConfirmDeleteButton';

type DeckListViewProps = {
  appState: AppState;
  setView: (view: ViewState) => void;
  onAddDeck: (name: string) => void;
  onDeleteDeck: (id: string) => void;
  onImportDeck: (csv: string) => void;
  onExportDeck: (deckId: string) => string;
  onGenerateDeck: (topic: string) => Promise<void>;
};

const DeckListView: React.FC<DeckListViewProps> = ({ 
  appState,
  setView,
  onAddDeck,
  onDeleteDeck,
  onImportDeck,
  onExportDeck,
  onGenerateDeck,
}) => {
  const [newDeckName, setNewDeckName] = useState('');
  const importFileInputRef = React.useRef<HTMLInputElement>(null);
  const [generationTopic, setGenerationTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');

  const handleAddDeck = () => {
    if (newDeckName.trim()) {
      onAddDeck(newDeckName.trim());
      setNewDeckName('');
    }
  };

  const handleCreateFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAddDeck();
  };
  
  const handleGenerateDeckSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!generationTopic.trim() || isGenerating) return;
    
    setIsGenerating(true);
    setGenerationError('');
    try {
      await onGenerateDeck(generationTopic.trim());
      setGenerationTopic('');
    } catch (err) {
      setGenerationError('Sorry, there was an error generating the deck. Please try a different topic or check the console for details.');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const csv = event.target?.result as string;
        onImportDeck(csv);
      };
      reader.readAsText(file);
    }
  };

  const handleExport = (deckId: string, deckName: string) => {
    const csv = onExportDeck(deckId);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', `${deckName.replace(/ /g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
         <div className="p-6 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-xl">
          <h2 className="text-2xl font-bold text-[var(--color-text-primary)] mb-4">My Decks ({appState.decks.length})</h2>
          <div className="space-y-3">
            {appState.decks.map(deck => {
              const today = new Date().toISOString().split('T')[0];
              const dueCount = deck.cards.filter(c => c.dueDate <= today).length;
              return (
                <div key={deck.id} className="p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg hover:bg-[var(--color-bg-secondary)]/50 transition-colors group flex flex-wrap gap-2 justify-between items-center">
                  <div onClick={() => setView({ name: 'deck-view', deckId: deck.id })} className="flex-1 cursor-pointer">
                    <p className="font-bold text-lg text-[var(--color-text-primary)]">{deck.name}</p>
                    <p className="text-sm text-[var(--color-text-secondary)]">{deck.cards.length} cards • <span className="font-semibold text-[var(--color-accent-primary)]">{dueCount} due</span></p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                     <button onClick={() => handleExport(deck.id, deck.name)} className="p-2 text-[var(--color-text-secondary)] hover:text-[var(--color-accent-primary)]" title="Export Deck"><FileDownIcon className="w-5 h-5"/></button>
                     <ConfirmDeleteButton onConfirm={() => onDeleteDeck(deck.id)} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="lg:col-span-1 space-y-6">
        <div className="p-6 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-xl">
          <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-3">Create or Import</h3>
          <form onSubmit={handleCreateFormSubmit} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={newDeckName}
              onChange={(e) => setNewDeckName(e.target.value)}
              placeholder="New deck name..."
              className="flex-grow bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-md px-3 py-2 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)]"
            />
            <button type="submit" className="flex items-center justify-center gap-2 px-4 py-2 bg-[var(--color-btn-primary)] text-[var(--color-text-inverted)] font-semibold rounded-md hover:bg-[var(--color-btn-primary-hover)] transition-opacity">
              <PlusIcon className="w-5 h-5"/> Create
            </button>
          </form>
          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-[var(--color-border-primary)]"></div></div>
            <span className="relative px-2 bg-[var(--color-bg-tertiary)] text-sm text-[var(--color-text-secondary)]">or</span>
          </div>
           <input type="file" ref={importFileInputRef} onChange={handleImport} accept=".csv" className="hidden"/>
          <button onClick={() => importFileInputRef.current?.click()} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] font-semibold rounded-md hover:bg-[var(--color-bg-tertiary)]">
            <FileUpIcon className="w-5 h-5" /> Import from CSV
          </button>
        </div>
        <div className="p-6 bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-xl">
          <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-3">Generate Deck with AI</h3>
          <form onSubmit={handleGenerateDeckSubmit} className="space-y-3">
            <textarea
              value={generationTopic}
              onChange={(e) => setGenerationTopic(e.target.value)}
              placeholder="e.g., 15 common words for a business meeting"
              rows={2}
              className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-md px-3 py-2 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)]"
            />
            {generationError && <p className="text-sm text-red-400">{generationError}</p>}
             <button type="submit" disabled={isGenerating || !generationTopic.trim()} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-[var(--color-accent-secondary)] text-black font-semibold rounded-md hover:opacity-80 disabled:bg-[var(--color-btn-disabled)] disabled:cursor-not-allowed">
              {isGenerating ? <LoaderCircleIcon className="w-5 h-5 animate-spin" /> : <Wand2Icon className="w-5 h-5"/>}
              {isGenerating ? 'Generating...' : 'Generate'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DeckListView;