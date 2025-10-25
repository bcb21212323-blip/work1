import React, { useState, useMemo, useCallback, useEffect } from 'react';
import type { Flashcard } from '../../types';
import { getFullWordAnalysis } from '../../services/geminiService';
import { playAudioFromBase64 } from '../../services/audioService';
import { LoaderCircleIcon, SpeakerWaveIcon, XIcon, SparklesIcon, PlusIcon, CheckCircleIcon } from '../Icons';

type WordAnalysis = {
  definition: string;
  partOfSpeech?: string;
  examples: string[];
  audio: string;
};

type WordAnalysisModalProps = {
    word: string;
    isWordInDeck: boolean;
    onAddCard: (cardData: any) => void;
    onClose: () => void;
}

const WordAnalysisModal: React.FC<WordAnalysisModalProps> = ({ word, isWordInDeck, onAddCard, onClose }) => {
  const [analysis, setAnalysis] = useState<WordAnalysis | null>(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [wasAdded, setWasAdded] = useState(isWordInDeck);

  useEffect(() => {
    const fetchAnalysis = async () => {
      setIsLoading(true);
      setError('');
      try {
        const result = await getFullWordAnalysis(word);
        setAnalysis(result);
      } catch (err) {
        setError("Could not analyze the word. Please try again.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchAnalysis();
  }, [word]);
  
  const handlePlayAudio = useCallback(async () => {
    if (!analysis?.audio || isAudioPlaying) return;
    setIsAudioPlaying(true);
    await playAudioFromBase64(analysis.audio);
    setIsAudioPlaying(false);
  }, [analysis, isAudioPlaying]);

  const handleAddToDeck = () => {
    if (!analysis) return;
    onAddCard({
        word: word,
        definition: analysis.definition,
        partOfSpeech: analysis.partOfSpeech,
        audio: analysis.audio,
        aiHelp: { examples: analysis.examples, alternatives: [] }
    });
    setWasAdded(true);
    setTimeout(() => onClose(), 1500); // Auto-close after adding
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
          <XIcon />
        </button>
        
        <div className="flex items-center gap-4 mb-4">
          <h2 className="text-3xl font-bold text-cyan-400 capitalize">{word}</h2>
          {analysis && (
            <button onClick={handlePlayAudio} disabled={isAudioPlaying} className="text-slate-400 hover:text-cyan-400">
              {isAudioPlaying ? <LoaderCircleIcon className="w-6 h-6 animate-spin" /> : <SpeakerWaveIcon className="w-6 h-6" />}
            </button>
          )}
        </div>

        {isLoading && <div className="flex justify-center items-center h-64"><LoaderCircleIcon className="w-12 h-12 animate-spin text-cyan-500" /></div>}
        {error && <p className="text-red-400 text-center">{error}</p>}
        
        {analysis && (
          <div className="space-y-5">
            <p className="text-lg text-slate-300">
                {analysis.partOfSpeech && <em className="text-teal-400 not-italic mr-2">{analysis.partOfSpeech}</em>}
                {analysis.definition}
            </p>

            <div>
              <h3 className="font-semibold text-cyan-400 mb-2 flex items-center gap-2"><SparklesIcon className="w-5 h-5"/> Examples</h3>
              <ul className="list-disc list-inside text-slate-400 space-y-1">
                {analysis.examples.map((ex, i) => <li key={i}>{ex}</li>)}
              </ul>
            </div>

            <button
              onClick={handleAddToDeck}
              disabled={wasAdded}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 text-lg font-semibold rounded-lg transition-all duration-200
                        bg-teal-600 text-white hover:bg-teal-500
                        disabled:bg-green-700 disabled:cursor-not-allowed"
            >
              {wasAdded ? <><CheckCircleIcon className="w-6 h-6" /> Added to Deck</> : <><PlusIcon className="w-6 h-6" /> Add to Active Deck</>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WordAnalysisModal;
