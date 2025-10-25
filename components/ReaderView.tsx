import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { ReadingText, Flashcard, Deck } from '../types';
import { getSummary, getComprehensionQuestions } from '../services/geminiService';
import { AlignLeftIcon, HelpCircleIcon, SpeakerWaveIcon, StopCircleIcon } from './Icons';
import WordAnalysisModal from './shared/WordAnalysisModal';
import AIInteractionModal from './shared/AIInteractionModal';
import InteractiveText from './reader/InteractiveText';


// --- Main Reader View Component ---
type ReaderViewProps = {
  text: ReadingText;
  decks: Deck[];
  onAddCard: (card: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate' | 'history'>) => void;
  onBack: () => void;
  onUpdateReadingStats: (stats: { time: number; words: number }) => void;
};

const ReaderView: React.FC<ReaderViewProps> = ({ text, decks, onAddCard, onBack, onUpdateReadingStats }) => {
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);

  const [showAIModal, setShowAIModal] = useState(false);
  const [aiModalIsLoading, setAIModalIsLoading] = useState(false);
  const [aiModalTitle, setAIModalTitle] = useState('');
  const [aiModalContent, setAIModalContent] = useState<any>(null);
  
  // State for interactive quiz
  const [quizContent, setQuizContent] = useState<any[] | null>(null);
  const [userAnswers, setUserAnswers] = useState<{ [key: number]: string }>({});
  const [answeredQuestions, setAnsweredQuestions] = useState<Set<number>>(new Set());
  
  const startTimeRef = React.useRef<number | null>(null);

  // --- TTS State ---
  const [speechState, setSpeechState] = useState<{ isSpeaking: boolean; wordIndex: number }>({ isSpeaking: false, wordIndex: -1 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const wordBoundariesRef = useRef<{ word: string, charIndex: number }[]>([]);

  useEffect(() => {
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
    return () => { // Cleanup on component unmount
        if (window.speechSynthesis.speaking) {
            window.speechSynthesis.cancel();
        }
    }
  }, []);

  useEffect(() => {
    startTimeRef.current = Date.now();
    
    return () => {
        if (startTimeRef.current) {
            const endTime = Date.now();
            const timeSpentSeconds = (endTime - startTimeRef.current) / 1000;
            const wordCount = (text.chapters ? text.chapters[currentChapterIndex]?.content : text.content)?.split(/\s+/).length || 0;
            onUpdateReadingStats({ time: timeSpentSeconds, words: wordCount });
            startTimeRef.current = null;
        }
    };
  }, [text.id, currentChapterIndex, onUpdateReadingStats, text.chapters, text.content]);


  useEffect(() => {
      setCurrentChapterIndex(0);
      window.speechSynthesis.cancel();
      setSpeechState({ isSpeaking: false, wordIndex: -1 });
  }, [text.id]);

  const displayedContent = text.chapters ? text.chapters[currentChapterIndex]?.content ?? '' : text.content;
  
  const allCards = useMemo(() => decks.flatMap(d => d.cards), [decks]);
  
  const isWordInDeck = useMemo(() => {
    if (!selectedWord) return false;
    return allCards.some(card => card.word.toLowerCase() === selectedWord.toLowerCase());
  }, [allCards, selectedWord]);

  const handleAddCardFromReader = (cardData: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate' | 'history'>) => {
    onAddCard({ ...cardData, sourceTextId: text.id });
  };

  const handleGetSummary = useCallback(async () => {
    setAIModalTitle('Summary');
    setAIModalIsLoading(true);
    setShowAIModal(true);
    try {
        const summary = await getSummary(displayedContent);
        setAIModalContent(summary);
    } catch (e) {
        setAIModalContent('Sorry, there was an error generating the summary.');
    } finally {
        setAIModalIsLoading(false);
    }
  }, [displayedContent]);

  const handleGetQuestions = useCallback(async () => {
    setAIModalTitle('Comprehension Check');
    setAIModalIsLoading(true);
    setShowAIModal(true);
    setQuizContent(null);
    setUserAnswers({});
    setAnsweredQuestions(new Set());
    try {
        const { questions } = await getComprehensionQuestions(displayedContent);
        setQuizContent(questions);
        setAIModalContent('quiz'); // Use a flag to render the quiz UI
    } catch (e) {
        setAIModalContent('Sorry, there was an error generating questions.');
    } finally {
        setAIModalIsLoading(false);
    }
  }, [displayedContent]);

  const handleAnswerSelect = (questionIndex: number, selectedOption: string) => {
    if (answeredQuestions.has(questionIndex)) return;

    setUserAnswers(prev => ({ ...prev, [questionIndex]: selectedOption }));
    setAnsweredQuestions(prev => new Set(prev).add(questionIndex));
  };

   const handleSpeak = useCallback(() => {
    if (speechState.isSpeaking) {
        window.speechSynthesis.cancel();
        setSpeechState({ isSpeaking: false, wordIndex: -1 });
        return;
    }
    
    const utterance = new SpeechSynthesisUtterance(displayedContent);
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

    // Pre-calculate word boundaries
    const boundaries: { word: string, charIndex: number }[] = [];
    const regex = /\S+/g;
    let match;
    while ((match = regex.exec(displayedContent)) !== null) {
      boundaries.push({ word: match[0], charIndex: match.index });
    }
    wordBoundariesRef.current = boundaries;

    utterance.onboundary = (event) => {
        if (event.name === 'word') {
            let currentWordIndex = -1;
            // Find the last word boundary that is before or at the current character index
            for (let i = wordBoundariesRef.current.length - 1; i >= 0; i--) {
                if (wordBoundariesRef.current[i].charIndex <= event.charIndex) {
                    currentWordIndex = i;
                    break;
                }
            }
            setSpeechState(prev => ({ ...prev, wordIndex: currentWordIndex }));
        }
    };

    utterance.onend = () => setSpeechState({ isSpeaking: false, wordIndex: -1 });
    utterance.onerror = (e) => {
        if (e.error !== 'interrupted') console.error("Speech synthesis error:", e.error);
        setSpeechState({ isSpeaking: false, wordIndex: -1 });
    };

    setSpeechState({ isSpeaking: true, wordIndex: -1 });
    window.speechSynthesis.speak(utterance);
  }, [displayedContent, voices, speechState.isSpeaking]);


  const renderAIContent = () => {
      if (aiModalContent === 'quiz' && quizContent) {
          return (
              <div className="space-y-6">
                  {quizContent.map((q, index) => {
                      const isAnswered = answeredQuestions.has(index);
                      const userAnswer = userAnswers[index];

                      return (
                          <div key={index} className="bg-slate-900/50 p-4 rounded-lg border border-slate-700">
                              <p className="font-semibold text-slate-200 mb-3">{index + 1}. {q.questionText}</p>
                              {q.options && q.options.length > 0 ? (
                                  <div className="space-y-2">
                                      {q.options.map((opt: string, i: number) => {
                                          let buttonClass = 'bg-slate-700 hover:bg-slate-600';
                                          if (isAnswered) {
                                              if (opt === q.answer) {
                                                  buttonClass = 'bg-green-600 ring-2 ring-green-400';
                                              } else if (opt === userAnswer) {
                                                  buttonClass = 'bg-red-600 ring-2 ring-red-400';
                                              } else {
                                                  buttonClass = 'bg-slate-700 opacity-50';
                                              }
                                          }
                                          return (
                                              <button
                                                  key={i}
                                                  onClick={() => handleAnswerSelect(index, opt)}
                                                  disabled={isAnswered}
                                                  className={`w-full p-3 text-left rounded-md transition-all duration-200 ${buttonClass}`}
                                              >
                                                  {opt}
                                              </button>
                                          );
                                      })}
                                  </div>
                              ) : (
                                  <div>
                                      {isAnswered ? (
                                          <p className="text-teal-400 font-semibold">Suggested Answer: <span className="font-normal text-slate-300">{q.answer}</span></p>
                                      ) : (
                                          <button onClick={() => handleAnswerSelect(index, 'show')} className="text-sm text-cyan-400 hover:underline">Show Answer</button>
                                      )}
                                  </div>
                              )}
                          </div>
                      );
                  })}
              </div>
          );
      }

      if (typeof aiModalContent === 'string' && aiModalContent !== 'quiz') {
          return <p className="whitespace-pre-wrap text-slate-300">{aiModalContent}</p>
      }
      
      return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <h2 className="text-3xl font-bold text-slate-200">{text.title}</h2>
        <button onClick={onBack} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">
          Back to List
        </button>
      </div>

      {text.chapters && (
          <div className="flex flex-wrap gap-4 items-center justify-between p-4 bg-slate-800/30 border border-slate-700 rounded-lg">
              <div className="flex items-center gap-2">
                 <label htmlFor="chapter-select" className="text-slate-400">Chapter:</label>
                 <select 
                    id="chapter-select"
                    value={currentChapterIndex}
                    onChange={e => setCurrentChapterIndex(Number(e.target.value))}
                    className="bg-slate-700 border-slate-600 rounded-md py-1 px-2 focus:ring-cyan-500 focus:border-cyan-500"
                 >
                     {text.chapters.map((chap, index) => <option key={index} value={index}>{chap.title}</option>)}
                 </select>
              </div>
              <div className="flex gap-2">
                 <button onClick={() => setCurrentChapterIndex(i => Math.max(0, i-1))} disabled={currentChapterIndex === 0} className="px-3 py-1 bg-slate-600 rounded disabled:opacity-50">Prev</button>
                 <button onClick={() => setCurrentChapterIndex(i => Math.min(text.chapters!.length - 1, i+1))} disabled={currentChapterIndex === text.chapters.length - 1} className="px-3 py-1 bg-slate-600 rounded disabled:opacity-50">Next</button>
              </div>
          </div>
      )}

      <div className="p-4 sm:p-6 bg-slate-800/50 border border-slate-700 rounded-lg">
        <div className="flex flex-wrap gap-4 justify-end mb-4 -mt-2">
            <button onClick={handleSpeak} className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300">
                {speechState.isSpeaking ? <StopCircleIcon className="w-4 h-4" /> : <SpeakerWaveIcon className="w-4 h-4" />}
                {speechState.isSpeaking ? 'Stop' : 'Listen'}
            </button>
            <button onClick={handleGetSummary} className="flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"><AlignLeftIcon className="w-4 h-4" /> Summarize</button>
            <button onClick={handleGetQuestions} className="flex items-center gap-2 text-sm text-teal-400 hover:text-teal-300"><HelpCircleIcon className="w-4 h-4" /> Test Understanding</button>
        </div>
        <InteractiveText content={displayedContent} onWordClick={setSelectedWord} spokenWordIndex={speechState.wordIndex} />
      </div>

      {selectedWord && (
        <WordAnalysisModal
          word={selectedWord}
          isWordInDeck={isWordInDeck}
          onAddCard={handleAddCardFromReader}
          onClose={() => setSelectedWord(null)}
        />
      )}
       {showAIModal && (
        <AIInteractionModal title={aiModalTitle} isLoading={aiModalIsLoading} onClose={() => setShowAIModal(false)}>
            {renderAIContent()}
        </AIInteractionModal>
      )}
    </div>
  );
};

export default ReaderView;
