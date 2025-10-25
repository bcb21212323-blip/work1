import React, { useState, useCallback, useEffect } from 'react';
import type { Flashcard, AIHelp } from '../types';
import { getComprehensiveWordAnalysis, getEnhancedWordInfo, getAIPronunciation } from '../services/geminiService';
import { SparklesIcon, LoaderCircleIcon, SpeakerWaveIcon, ImagePlusIcon, XIcon } from './Icons';
import { playAudioFromBase64 } from '../services/audioService';
import ConfirmDeleteButton from './ConfirmDeleteButton';

type CardFormProps = {
  cardToEdit?: Flashcard;
  onSave: (card: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate' | 'history'> | Flashcard) => void;
  onCancel: () => void;
  onDelete?: (id: string) => void;
};

const CardForm: React.FC<CardFormProps> = ({ cardToEdit, onSave, onCancel, onDelete }) => {
  const [word, setWord] = useState(cardToEdit?.word || '');
  const [definition, setDefinition] = useState(cardToEdit?.definition || '');
  const [partOfSpeech, setPartOfSpeech] = useState(cardToEdit?.partOfSpeech || '');
  const [aiHelp, setAiHelp] = useState<AIHelp | undefined>(cardToEdit?.aiHelp);
  const [audio, setAudio] = useState<string | undefined>(cardToEdit?.audio);
  const [imageUrl, setImageUrl] = useState<string | undefined>(cardToEdit?.imageUrl);
  const [prevWord, setPrevWord] = useState(cardToEdit?.word || '');
  
  const [isLoading, setIsLoading] = useState({
      autoFill: false,
      wordInfo: false,
      pronunciation: false,
  });
  const [error, setError] = useState('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const loadVoices = () => {
        const availableVoices = window.speechSynthesis.getVoices();
        if (availableVoices.length > 0) {
            setVoices(availableVoices);
            window.speechSynthesis.onvoiceschanged = null;
        }
    };
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
  }, []);

  const handleWordBlur = useCallback(async () => {
    const trimmedWord = word.trim();
    if (!trimmedWord || trimmedWord.toLowerCase() === prevWord.toLowerCase()) return;
    
    setPrevWord(trimmedWord);
    setError('');
    setIsLoading(p => ({...p, wordInfo: true}));
    try {
        const info = await getEnhancedWordInfo(trimmedWord);
        setDefinition(d => d || info.definition);
        setPartOfSpeech(pos => pos || info.partOfSpeech);
    } catch (err) {
        console.error("Error fetching word data on blur:", err);
        setError("Could not fetch AI suggestions for this word.");
    } finally {
        setIsLoading(p => ({...p, wordInfo: false}));
    }
  }, [word, prevWord]);
  
  const handleAutoFillWithAI = useCallback(async () => {
    if (!word.trim()) {
        setError("Please enter a word first.");
        return;
    }
    setError('');
    setIsLoading(p => ({...p, autoFill: true}));
    try {
        const result = await getComprehensiveWordAnalysis(word);
        setDefinition(result.definition);
        setPartOfSpeech(result.partOfSpeech);
        setAiHelp({ examples: result.examples, alternatives: result.alternatives });
    } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
        setIsLoading(p => ({...p, autoFill: false}));
    }
  }, [word]);

   const handlePlayWordPronunciation = useCallback(async () => {
    if (!word.trim() || isLoading.pronunciation) return;
    setIsLoading(p => ({...p, pronunciation: true}));
    setError('');
    try {
        const audioData = await getAIPronunciation(word);
        await playAudioFromBase64(audioData);
    } catch (err) {
        setError("Couldn't get pronunciation.");
    } finally {
        setIsLoading(p => ({...p, pronunciation: false}));
    }
  }, [word, isLoading.pronunciation]);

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

  const handleSpeakSentence = (text: string) => {
    if ('speechSynthesis' in window) {
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }
        const utterance = new SpeechSynthesisUtterance(text);
        
        let selectedVoice: SpeechSynthesisVoice | null = null;
        if (voices.length > 0) {
            const preferredVoices = ['Google US English', 'Samantha', 'Alex', 'Microsoft Zira - English (United States)'];
            for (const name of preferredVoices) {
                selectedVoice = voices.find(voice => voice.name === name && voice.lang === 'en-US') || null;
                if (selectedVoice) break;
            }
            if (!selectedVoice) {
                selectedVoice = voices.find(voice => voice.lang === 'en-US' && !voice.localService) || voices.find(voice => voice.lang === 'en-US') || null;
            }
        }
        utterance.voice = selectedVoice;
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        window.speechSynthesis.speak(utterance);
    } else {
        alert("Sorry, your browser doesn't support text-to-speech.");
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !definition.trim()) {
      setError('Word/Phrase and Definition cannot be empty.');
      return;
    }
    
    const cardData = { 
        word, 
        definition, 
        partOfSpeech, 
        aiHelp, 
        imageUrl, 
        audio,
        tags: [] // Tags removed from UI
    };

    if (cardToEdit) {
      onSave({ ...cardToEdit, ...cardData });
    } else {
      onSave(cardData);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6 bg-slate-800/50 border border-slate-700 rounded-lg">
      <h2 className="text-2xl font-bold mb-6 text-slate-200">{cardToEdit ? 'Edit Card' : 'Add New Card'}</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="word" className="block text-sm font-medium text-slate-400 mb-1">Word / Phrase</label>
           <div className="relative">
            <input
              type="text" id="word" value={word} onChange={(e) => setWord(e.target.value)} onBlur={handleWordBlur}
              className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 pr-10 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)] transition"
              placeholder="e.g., Ephemeral"
            />
             <button
                type="button"
                onClick={handlePlayWordPronunciation}
                disabled={isLoading.pronunciation || !word.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[var(--color-accent-primary)] disabled:text-slate-600 disabled:cursor-wait"
                aria-label="Pronounce word"
                title="Pronounce word"
            >
                {isLoading.pronunciation ? <LoaderCircleIcon className="w-5 h-5 animate-spin" /> : <SpeakerWaveIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>
        
        <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700 space-y-4">
            <div>
               <div className="flex justify-between items-center mb-1">
                 <label htmlFor="definition" className="block text-sm font-medium text-slate-400">Definition / Translation</label>
               </div>
              <textarea
                id="definition" rows={3} value={definition} onChange={(e) => setDefinition(e.target.value)}
                className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 focus:ring-[var(--color-accent-primary)] focus:border-[var(--color-accent-primary)] transition"
                placeholder="Lasting for a very short time"
              />
            </div>

            <button type="button" onClick={handleAutoFillWithAI} disabled={isLoading.autoFill || !word.trim()}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-[var(--color-accent-secondary)] text-black rounded-md hover:opacity-80 transition-colors disabled:bg-slate-600 font-semibold">
                {isLoading.autoFill ? <LoaderCircleIcon className="w-5 h-5 animate-spin"/> : <SparklesIcon className="w-5 h-5"/>}
                Auto-fill Card with AI
            </button>

            {(partOfSpeech || aiHelp) && (
                <div className="pt-2 space-y-4">
                     {partOfSpeech && (
                        <div>
                            <h4 className="text-sm font-semibold text-[var(--color-accent-secondary)] tracking-wider uppercase">Type</h4>
                            <p className="text-slate-200 mt-1">{partOfSpeech}</p>
                        </div>
                    )}
                    
                    {aiHelp?.examples?.length > 0 && (
                         <>
                            <div className="border-t border-slate-700/50" />
                            <div>
                                <h4 className="text-sm font-semibold text-[var(--color-accent-secondary)] tracking-wider uppercase">Examples</h4>
                                <ul className="text-sm text-slate-300 space-y-2 mt-2">
                                    {aiHelp.examples.map((ex, i) => (
                                        <li key={i} className="flex items-center gap-2">
                                            <button type="button" onClick={() => handleSpeakSentence(ex)} className="p-1 text-slate-500 hover:text-[var(--color-accent-primary)]"><SpeakerWaveIcon className="w-4 h-4"/></button>
                                            <span>{ex}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </>
                    )}
                    
                    {aiHelp?.alternatives?.length > 0 && (
                        <>
                           <div className="border-t border-slate-700/50" />
                           <div>
                                <h4 className="text-sm font-semibold text-[var(--color-accent-secondary)] tracking-wider uppercase">Synonyms</h4>
                                <p className="text-sm text-slate-300 mt-1">{aiHelp.alternatives.join(', ')}</p>
                           </div>
                        </>
                    )}
                </div>
            )}
        </div>

        <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">Visual Aid (Optional)</label>
            <div className="flex flex-col sm:flex-row gap-4 items-center">
                 <div className="w-full sm:w-32 h-32 flex-shrink-0 bg-slate-900 border border-slate-600 rounded-lg flex items-center justify-center overflow-hidden">
                    {imageUrl ? <img src={imageUrl} alt="Preview" className="w-full h-full object-cover"/> : <ImagePlusIcon className="w-8 h-8 text-slate-500"/>}
                 </div>
                 <div className="flex-grow w-full space-y-2">
                    <input type="file" id="image-upload" className="hidden" accept="image/*" onChange={handleImageUpload} />
                     <label htmlFor="image-upload" className="w-full cursor-pointer flex items-center justify-center gap-2 px-3 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
                        <ImagePlusIcon className="w-5 h-5"/> Upload Image
                    </label>
                    {imageUrl && <button type="button" onClick={() => setImageUrl(undefined)} className="w-full flex items-center justify-center gap-2 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10 rounded-md"><XIcon className="w-4 h-4"/> Remove Image</button>}
                 </div>
            </div>
        </div>
        
        {error && <p className="text-red-400 text-sm">{error}</p>}

        <div className="flex justify-between items-center pt-4 border-t border-slate-700 mt-6">
            <div>
              {cardToEdit && onDelete && (
                <ConfirmDeleteButton onConfirm={() => onDelete(cardToEdit.id)} confirmText="Confirm Delete" className="px-4 py-2 rounded-md hover:bg-red-500/10">
                    <span className="flex items-center gap-2">Delete</span>
                </ConfirmDeleteButton>
              )}
            </div>
            <div className="flex gap-4">
              <button type="button" onClick={onCancel} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[var(--color-btn-secondary)] text-[var(--color-text-inverted)] font-semibold rounded-md hover:bg-[var(--color-btn-secondary-hover)] transition-colors">
                Save Card
              </button>
            </div>
        </div>
      </form>
    </div>
  );
};

export default CardForm;
