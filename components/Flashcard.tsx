import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { Flashcard } from '../types';
import { SparklesIcon, SpeakerWaveIcon, LoaderCircleIcon, BrainIcon } from './Icons';
import { getAIPronunciation } from '../services/geminiService';
import { playAudioFromBase64 } from '../services/audioService';

type FlashcardProps = {
  card: Flashcard;
  isFlipped: boolean;
};

const HighlightedText = ({ text, isSpeaking, wordIndex }: { text: string, isSpeaking: boolean, wordIndex: number }) => {
    const words = text.split(/(\s+)/);
    return (
        <span>
            {words.map((word, index) => {
                const isWord = index % 2 === 0;
                const currentWordRealIndex = index / 2;
                const isSpoken = isSpeaking && isWord && currentWordRealIndex === wordIndex;
                return (
                    <span key={index} className={isSpoken ? 'bg-[var(--color-accent-primary)] text-slate-900 rounded' : ''}>
                        {word}
                    </span>
                );
            })}
        </span>
    );
};


const FlashcardComponent: React.FC<FlashcardProps> = ({ card, isFlipped }) => {
  const [playingWord, setPlayingWord] = useState<string | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  
  const [speechState, setSpeechState] = useState<{ speakingText: string | null; wordIndex: number }>({ speakingText: null, wordIndex: -1 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length) {
          setVoices(availableVoices);
          window.speechSynthesis.onvoiceschanged = null;
      }
    };
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
    return () => {
        window.speechSynthesis.cancel();
    }
  }, []);

  const handleSpeak = useCallback(async (text: string) => {
    setAudioError(null);
    const isSentence = text.includes(' ');

    if (speechState.speakingText === text) {
        window.speechSynthesis.cancel();
        setSpeechState({ speakingText: null, wordIndex: -1 }); // Reset synchronously
        return;
    }
    if (playingWord) return;
    if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
    }
    
    if (isSentence) {
        const utterance = new SpeechSynthesisUtterance(text);
        utteranceRef.current = utterance;
        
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
        utterance.rate = 0.9;

        const wordBoundaries: { text: string; start: number }[] = [];
        const regex = /\S+/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
          wordBoundaries.push({ text: match[0], start: match.index });
        }

        utterance.onboundary = (event) => {
            if (event.name === 'word') {
                let currentWordIndex = -1;
                for (let i = wordBoundaries.length - 1; i >= 0; i--) {
                    if (wordBoundaries[i].start <= event.charIndex) {
                        currentWordIndex = i;
                        break;
                    }
                }
                setSpeechState(prev => ({ ...prev, wordIndex: currentWordIndex }));
            }
        };

        utterance.onend = () => setSpeechState({ speakingText: null, wordIndex: -1 });
        utterance.onerror = (e) => {
            if (e.error !== 'interrupted') console.error("Speech synthesis error:", e.error);
            setSpeechState({ speakingText: null, wordIndex: -1 });
        };

        setSpeechState({ speakingText: text, wordIndex: -1 });
        window.speechSynthesis.speak(utterance);
    } else {
        setPlayingWord(text);
        try {
            const base64Audio = (card.audio && text === card.word) ? card.audio : await getAIPronunciation(text);
            await playAudioFromBase64(base64Audio);
        } catch (err) {
            console.error(err);
            setAudioError("Couldn't play audio.");
            setTimeout(() => setAudioError(null), 3000);
        } finally {
            setPlayingWord(null);
        }
    }
  }, [playingWord, card, speechState.speakingText, voices]);
  
  const isAnyAudioPlaying = !!playingWord || speechState.speakingText !== null;

  return (
    <div className="w-full max-w-md h-96 [perspective:1000px]">
      <div 
        className={`relative w-full h-full transition-transform duration-700 [transform-style:preserve-3d] ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}
      >
        {/* Front of the card */}
        <div className="absolute w-full h-full bg-slate-800 border border-slate-700 rounded-xl p-6 flex flex-col justify-center items-center text-center [backface-visibility:hidden]">
          <p className="text-slate-400 text-sm mb-4">Word / Phrase</p>
          <div className="flex items-center gap-3">
            <h2 className="text-4xl font-bold text-[var(--color-accent-primary)]">{card.word}</h2>
             <button
                onClick={() => handleSpeak(card.word)}
                disabled={isAnyAudioPlaying}
                className="p-2 text-slate-400 hover:text-[var(--color-accent-primary)] transition-colors disabled:cursor-wait"
                aria-label={`Pronounce ${card.word}`}
            >
                {playingWord === card.word ? <LoaderCircleIcon className="w-6 h-6 animate-spin" /> : <SpeakerWaveIcon className="w-6 h-6" />}
            </button>
          </div>
           {card.tags && card.tags.length > 0 && (
             <div className="absolute bottom-4 left-4 flex flex-wrap gap-2">
                 {card.tags.map(tag => (
                    <span key={tag} className="text-xs bg-slate-700 text-[var(--color-accent-primary)] px-2 py-1 rounded-full">{tag}</span>
                 ))}
             </div>
           )}
        </div>
        
        {/* Back of the card */}
        <div className="absolute w-full h-full bg-slate-800 border border-slate-700 rounded-xl p-6 flex flex-col [transform:rotateY(180deg)] [backface-visibility:hidden] overflow-y-auto">
          <div className="flex-grow">
            {card.imageUrl && (
              <div className="w-full h-32 bg-slate-700 rounded-lg mb-4 overflow-hidden">
                <img src={card.imageUrl} alt={`Visual for ${card.word}`} className="w-full h-full object-cover" />
              </div>
            )}
            <div className="flex items-center gap-3 mb-2">
                <h3 className="text-2xl font-bold text-[var(--color-accent-secondary)]">{card.word}</h3>
                 <button
                    onClick={() => handleSpeak(card.word)}
                    disabled={isAnyAudioPlaying}
                    className="p-1 text-slate-400 hover:text-[var(--color-accent-secondary)] transition-colors disabled:cursor-wait"
                    aria-label={`Pronounce ${card.word}`}
                >
                    {playingWord === card.word ? <LoaderCircleIcon className="w-5 h-5 animate-spin" /> : <SpeakerWaveIcon className="w-5 h-5" />}
                </button>
            </div>

            <p className="text-slate-300 text-lg mb-4">{card.definition}</p>
            
            <div className="space-y-4">
              {card.mnemonic && (
                  <div className="p-3 bg-slate-900/50 rounded-lg border border-slate-700">
                      <h4 className="font-semibold text-[var(--color-accent-secondary)] mb-1 flex items-center gap-2"><BrainIcon className="w-4 h-4" /> Mnemonic</h4>
                      <p className="text-sm text-slate-400 italic">"{card.mnemonic}"</p>
                  </div>
              )}
            
              {card.aiHelp && (
                <div className="space-y-3 text-sm">
                  <div className="flex gap-2 items-start">
                    <SparklesIcon className="w-4 h-4 text-[var(--color-accent-primary)] mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-[var(--color-accent-primary)]">Examples:</h4>
                      <ul className="text-slate-400 space-y-2">
                        {card.aiHelp.examples.map((ex, i) => (
                          <li key={i} className="flex items-center gap-2">
                            <button
                              onClick={() => handleSpeak(ex)}
                              disabled={isAnyAudioPlaying && speechState.speakingText !== ex}
                              className="p-0.5 text-slate-500 hover:text-[var(--color-accent-primary)] transition-colors disabled:cursor-wait flex-shrink-0"
                               aria-label={`Pronounce example sentence`}
                            >
                               {speechState.speakingText === ex ? <LoaderCircleIcon className="w-4 h-4 animate-spin" /> : <SpeakerWaveIcon className="w-4 h-4" />}
                            </button>
                            <HighlightedText
                              text={ex}
                              isSpeaking={speechState.speakingText === ex}
                              wordIndex={speechState.wordIndex}
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                   <div className="flex gap-2 items-start">
                    <SparklesIcon className="w-4 h-4 text-[var(--color-accent-secondary)] mt-0.5 flex-shrink-0" />
                    <div>
                      <h4 className="font-semibold text-[var(--color-accent-secondary)]">Alternatives:</h4>
                      <ul className="list-disc list-inside text-slate-400 space-y-1">
                        {card.aiHelp.alternatives.map((alt, i) => <li key={i}>{alt}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
             {audioError && <p className="text-red-400 text-xs text-center mt-2">{audioError}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FlashcardComponent;
