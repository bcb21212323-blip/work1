import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { ReadingText, Flashcard, Deck } from '../types';
import { getFullWordAnalysis, getSummary, getComprehensionQuestions } from '../services/geminiService';
import { playAudioFromBase64 } from '../services/audioService';
import { LoaderCircleIcon, SpeakerWaveIcon, XIcon, SparklesIcon, PlusIcon, CheckCircleIcon, AlignLeftIcon, HelpCircleIcon, SearchIcon, ImagePlusIcon } from './Icons';
import { useDraggableAndResizable } from '../hooks/useLocalStorage';


type WordAnalysis = {
  definition: string;
  partOfSpeech?: string;
  examples: string[];
  audio: string;
};

type DictionaryViewProps = {
  isOpen: boolean;
  onClose: () => void;
  fabPosition: { x: number; y: number };
  onAddCard: (card: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate' | 'history'>) => void;
  decks: Deck[];
};

const DictionaryView: React.FC<DictionaryViewProps> = ({ isOpen, onClose, fabPosition, onAddCard, decks }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [analysis, setAnalysis] = useState<WordAnalysis | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [wasAdded, setWasAdded] = useState(false);
  const [lastSearchedWord, setLastSearchedWord] = useState('');

  const [imageUrl, setImageUrl] = useState<string | undefined>(undefined);
  
  const allCards = decks.flatMap(d => d.cards);

  const { width, height, x, y, setPosition, onDragStart, onResizeStart } = useDraggableAndResizable(
    'dictionary-modal-size',
    { width: 450, height: 620 },
    { minWidth: 380, minHeight: 450 }
  );

  const isFirstOpen = useRef(true);
  useEffect(() => {
    if (isOpen) {
        if (isFirstOpen.current) {
            isFirstOpen.current = false;
            const PADDING = 24;
            const BUTTON_SIZE = 64;
            const screenWidth = window.innerWidth;
            const screenHeight = window.innerHeight;
            const openLeft = fabPosition.x > screenWidth / 2;

            let modalInitialX = openLeft ? fabPosition.x - width - 16 : fabPosition.x + BUTTON_SIZE + 16;
            let modalInitialY = fabPosition.y + (BUTTON_SIZE / 2) - (height / 2);

            const clampedX = Math.max(PADDING, Math.min(modalInitialX, screenWidth - width - PADDING));
            const clampedY = Math.max(PADDING, Math.min(modalInitialY, screenHeight - height - PADDING));

            setPosition({ x: clampedX, y: clampedY });
        }
    } else {
        isFirstOpen.current = true;
    }
  }, [isOpen, fabPosition, width, height, setPosition]);


  const handleSearch = useCallback(async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const word = searchTerm.trim();
    if (!word || word.toLowerCase() === lastSearchedWord.toLowerCase()) return;

    const inDeck = allCards.some(card => card.word.toLowerCase() === word.toLowerCase());
    setWasAdded(inDeck);

    setIsLoading(true);
    setError('');
    setAnalysis(null);
    setImageUrl(undefined);
    setLastSearchedWord(word);
    try {
      const result = await getFullWordAnalysis(word);
      setAnalysis(result);
    } catch (err) {
      setError(`Could not find an entry for "${word}". Please check the spelling or try another word.`);
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [searchTerm, allCards, lastSearchedWord]);

  const handlePlayAudio = useCallback(async () => {
    if (!analysis?.audio || isAudioPlaying) return;
    setIsAudioPlaying(true);
    try {
        await playAudioFromBase64(analysis.audio);
    } catch (err) {
        console.error("Failed to play audio", err)
    }
    setIsAudioPlaying(false);
  }, [analysis, isAudioPlaying]);

  const handleAddToDeck = () => {
    if (!analysis || !lastSearchedWord) return;
    onAddCard({
        word: lastSearchedWord,
        definition: analysis.definition,
        partOfSpeech: analysis.partOfSpeech,
        audio: analysis.audio,
        aiHelp: { examples: analysis.examples, alternatives: [] },
        imageUrl: imageUrl,
    });
    setWasAdded(true);
  };
  
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
      <div
        style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: `${width}px`,
            height: `${height}px`,
            opacity: isOpen ? 1 : 0,
            transform: isOpen ? `translate(${x}px, ${y}px)` : `translate(${x}px, ${y + 20}px)`,
            pointerEvents: isOpen ? 'auto' : 'none',
            transition: 'opacity 0.2s ease-out, transform 0.2s ease-out',
        }}
        className={`z-50 bg-slate-800/80 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl flex flex-col`}
      >
        <div onMouseDown={onDragStart} className="flex-shrink-0 flex items-center justify-between p-4 border-b border-slate-700 cursor-move">
            <h3 className="font-bold text-lg text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">Dictionary Lookup</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
                <XIcon className="w-6 h-6" />
            </button>
        </div>

        <div className="flex-1 flex flex-col p-4 space-y-4 overflow-y-auto">
            <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-grow">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                <input
                    type="text"
                    placeholder="Search for a word..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-600 rounded-md pl-10 pr-4 py-2.5 focus:ring-cyan-500 focus:border-cyan-500 transition"
                />
                </div>
                <button type="submit" disabled={isLoading} className="px-5 py-2.5 bg-cyan-600 text-white font-semibold rounded-md hover:bg-cyan-500 transition-colors disabled:bg-slate-600">
                {isLoading ? <LoaderCircleIcon className="w-5 h-5 animate-spin" /> : 'Search'}
                </button>
            </form>

            <div className="flex-1 border-t border-slate-700 pt-4">
                {isLoading && (
                <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <LoaderCircleIcon className="w-10 h-10 animate-spin text-cyan-500" />
                    <p className="mt-4">Looking up "{lastSearchedWord}"...</p>
                </div>
                )}
                {error && (
                <div className="flex flex-col items-center justify-center h-full text-center text-red-400 p-4">
                    <XIcon className="w-10 h-10 mb-4" />
                    <p>{error}</p>
                </div>
                )}
                {!isLoading && !error && !analysis && (
                <div className="flex flex-col items-center justify-center h-full text-slate-500 text-center p-4">
                    <SearchIcon className="w-12 h-12 mb-4" />
                    <p>Search for a word to see its definition, examples, and more.</p>
                </div>
                )}
                {analysis && (
                <div className="space-y-4 animate-in fade-in-0 duration-500">
                    <div className="flex items-center gap-4">
                    <h3 className="text-3xl font-bold text-cyan-400 capitalize">{lastSearchedWord}</h3>
                    <button onClick={handlePlayAudio} disabled={isAudioPlaying} className="text-slate-400 hover:text-cyan-400">
                        {isAudioPlaying ? <LoaderCircleIcon className="w-6 h-6 animate-spin" /> : <SpeakerWaveIcon className="w-6 h-6" />}
                    </button>
                    </div>

                    <p className="text-md text-slate-300">
                    {analysis.partOfSpeech && <em className="text-teal-400 not-italic mr-2">{analysis.partOfSpeech}</em>}
                    {analysis.definition}
                    </p>

                    <div>
                    <h4 className="font-semibold text-cyan-400 mb-2 flex items-center gap-2"><SparklesIcon className="w-5 h-5"/> Examples</h4>
                    <ul className="list-disc list-inside text-slate-400 space-y-1">
                        {analysis.examples.map((ex, i) => <li key={i}>{ex}</li>)}
                    </ul>
                    </div>
                    
                    <div>
                        <label className="block text-sm font-medium text-slate-400 mb-2">Visual Aid (Optional)</label>
                        <div className="flex gap-4 items-center">
                            <div className="w-24 h-24 flex-shrink-0 bg-slate-900 border border-slate-600 rounded-lg flex items-center justify-center overflow-hidden">
                                {imageUrl ? <img src={imageUrl} alt="Preview" className="w-full h-full object-cover"/> : <ImagePlusIcon className="w-8 h-8 text-slate-500"/>}
                            </div>
                            <div className="flex-grow w-full space-y-2">
                                <input type="file" id="dict-image-upload" className="hidden" accept="image/*" onChange={handleImageUpload} />
                                <label htmlFor="dict-image-upload" className="w-full cursor-pointer flex items-center justify-center gap-2 px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
                                    <ImagePlusIcon className="w-5 h-5"/> Upload
                                </label>
                                {imageUrl && <button type="button" onClick={() => setImageUrl(undefined)} className="w-full flex items-center justify-center gap-2 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded-md"><XIcon className="w-4 h-4"/> Remove</button>}
                            </div>
                        </div>
                    </div>

                    <button
                    onClick={handleAddToDeck}
                    disabled={wasAdded}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 font-semibold rounded-lg transition-all duration-200
                                bg-teal-600 text-white hover:bg-teal-500
                                disabled:bg-green-700 disabled:cursor-not-allowed"
                    >
                    {wasAdded ? <><CheckCircleIcon className="w-6 h-6" /> In a Deck</> : <><PlusIcon className="w-6 h-6" /> Add to Active Deck</>}
                    </button>
                </div>
                )}
            </div>
        </div>

         <div 
            onMouseDown={onResizeStart} 
            className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
            style={{
              background: 'repeating-linear-gradient(135deg, transparent, transparent 3px, var(--color-border-secondary) 3px, var(--color-border-secondary) 4px)'
            }}
        />
      </div>
  );
};

export default DictionaryView;
