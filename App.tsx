import React, { useState, useMemo, useCallback, useEffect } from 'react';
import type { Flashcard, ViewState, ReadingText, AppState, Chapter, InterviewQuestion, SessionSettings, Transcription, Theme, Deck, GameStats } from './types';
import { useLocalStorage } from './hooks/useLocalStorage';
import DeckListView from './components/DeckListView';
import DeckView from './components/DeckView';
import Dashboard from './components/Dashboard';
import PracticeDashboard from './components/PracticeDashboard';
import ReviewSession from './components/ReviewSession';
import CardForm from './components/CardForm';
import PracticeHub from './components/PracticeHub';
import FillInTheBlankGame from './components/FillInTheBlankGame';
import DefinitionMatchGame from './components/DefinitionMatchGame';
import SentenceCraftGame from './components/SentenceCraftGame';
import WordScrambleGame from './components/WordScrambleGame';
import TypingRaceGame from './components/TypingRaceGame';
import ReaderListView from './components/ReaderListView';
import TextForm from './components/TextForm';
import ReaderView from './components/ReaderView';
import PronunciationTrainer from './components/PronunciationTrainer';
import AudioTranscriptionPlayer from './components/AudioTranscriptionPlayer';
import TranscriptionListView from './components/TranscriptionListView';
import SessionEndModal from './components/SessionEndModal';
import CorrectAnswerToast from './components/CorrectAnswerToast';
import AchievementsView from './components/AchievementsView';
import SettingsScreen from './components/SettingsScreen';
import { updateCardSRS } from './services/srsService';
import { getAIPronunciation, generateDeckFromTopic } from './services/geminiService';
import { LoaderCircleIcon } from './components/Icons';
import ImageQuiz from './components/ImageQuiz';
import Sidebar from './components/Sidebar';
import StoryChatWidget from './components/StoryChatWidget';
import InterviewPrepWidget from './components/InterviewPrepWidget';
import GrammarTutorWidget from './components/GrammarTutorWidget';
import ConversationPracticeWidget from './components/ConversationPracticeWidget';

// The pako library is loaded from a script tag in index.html
declare const pako: any;

const timerEndSound = new Audio('data:audio/wav;base64,UklGRooEAABXQVZFZm10IBAAAAABAAEAwEACAAAAAQAIAAABAAgAZGF0YYQDAAD//v8CAP/A/v8A/v/2/v78//3//f8I//7+/////P/8/+z/2P/c/8f/vv+8/8L/0P/j/+v/7f/x//r//P8DACEAKwA3AEkAVgBmAHIAgQCTALIAvwDGAL8AxADIAOMA6wDxAPgA/wEBAfoA+gDzAOcA3gDJAIgAawAwABT/9v/D/6r/mv+O/4X/hf+O/5b/qP/A/9X/6v/3//sA/wD7APoA+QD5APkA+wD+AQMBBgEHAgcCBwIGAQYA+wD+AP8BAgEEAQMBAwECAP4A/QD6APYA6ADWAMEAlwB/AGIAQwAa//H/tP+R/3v/av9m/2b/cv97/5L/uv/c//8AIwBLAHoAuwDaANwAvwB1AGIAE//t/5//iv98/3X/fP+P/6T/0f/x//0ADQAmAD4AUgBdAGgAcgB6AHwAeQBxAGYAYQBSAD8AKv/5/8X/pP+J/37/ef99/4n/qP/T//MAAgAcADQASABgAGwAgACGAI8AmQCaAJsAnACbAJkAjwCGAG8AYgA+AB7/5v+x/5H/iP+F/4X/hv+P/5v/vP/Z//sA');
const playTimerEndSound = () => {
  if (!timerEndSound.paused) {
    timerEndSound.pause();
    timerEndSound.currentTime = 0;
  }
  timerEndSound.play().catch(e => console.error("Error playing sound:", e));
};


// --- INITIAL APP STATE ---
const defaultInterviewQuestions: InterviewQuestion[] = [
    {
      id: 'default-1',
      question: 'Tell me about yourself.',
      answer: "I'm a passionate and results-driven [Your Profession] with [Number] years of experience in [Your Industry]. I specialize in [Key Skill 1] and [Key Skill 2], and I have a proven track record of [Accomplishment]. I'm excited by this opportunity because it aligns perfectly with my skills and career goals."
    },
    {
      id: 'default-2',
      question: 'What are your biggest strengths?',
      answer: "My greatest strength is my ability to [Strength 1, e.g., problem-solve under pressure]. For example, in my last role, [specific example]. I'm also very strong in [Strength 2, e.g., communication], which helps me [positive outcome, e.g., align with team members effectively]."
    },
    {
      id: 'default-3',
      question: 'What are your biggest weaknesses?',
      answer: "I used to struggle with [Weakness, e.g., public speaking]. However, I've actively worked on this by [Action, e.g., joining a Toastmasters club and volunteering to lead meetings]. While it's still a work in progress, I've seen significant improvement and am much more confident now."
    },
    {
      id: 'default-4',
      question: 'Why do you want to work for this company?',
      answer: "I've been following [Company Name]'s work for a while and I'm very impressed with [Specific project or value, e.g., your commitment to sustainability]. I believe my skills in [Your Skill] would be a great asset to your team, and I'm excited about the opportunity to contribute to [Company Goal]."
    }
];

const defaultDeckId = `deck_${Date.now()}`;
const initialState: AppState = {
  decks: [{
    id: defaultDeckId,
    name: 'My Vocabulary Deck',
    cards: [],
    createdAt: Date.now()
  }],
  activeDeckId: defaultDeckId,
  texts: [],
  interviewQuestions: defaultInterviewQuestions,
  transcriptions: [],
  dailyProgress: {},
  readingStats: {},
  sessionSettings: {
    correctAnswerMessages: ["Awesome!", "Fabulous!", "Great job!", "You've got this!", "Excellent!"],
    theme: 'dark',
    srsGoal: 30,
    readingGoal: 10, // in minutes
  },
  srsStreak: { current: 0, longest: 0, lastDate: null },
  readingStreak: { current: 0, longest: 0, lastDate: null },
  gameStats: {
    fillInTheBlank: { played: 0, correct: 0, total: 0 },
    definitionMatch: { played: 0, correct: 0, total: 0 },
    wordScramble: { played: 0, correct: 0, total: 0 },
    typingRace: { played: 0, topWpm: 0, avgWpm: 0, avgAcc: 0 },
    imageQuiz: { played: 0, correct: 0, total: 0 },
    sentenceCraft: { played: 0, correct: 0, total: 0 },
  },
  unlockedAchievements: [],
};


// --- MAIN APP ---
export default function App() {
  const [appState, setAppState] = useLocalStorage<AppState>('vocab-app-state', initialState);
  const [isInitialized, setIsInitialized] = useState(false);
  const { decks, activeDeckId, texts, interviewQuestions, sessionSettings, transcriptions, dailyProgress, readingStats } = appState;
  const activeDeck = useMemo(() => decks.find(d => d.id === activeDeckId), [decks, activeDeckId]);
  
  const [view, setView] = useState<ViewState>({ name: 'dashboard' });

  // Session Timer State
  const [sessionEndTime, setSessionEndTime] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState('');
  const [showSessionEndModal, setShowSessionEndModal] = useState(false);
  const isSessionActive = sessionEndTime !== null && sessionEndTime > Date.now();
  
  // Feedback Toast State
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Theme Management
  const { theme } = sessionSettings;
  useEffect(() => {
    const currentTheme = document.documentElement.className;
    if (theme && theme !== currentTheme) {
      document.documentElement.className = theme;
      localStorage.setItem('vocab-app-theme', theme);
    }
  }, [theme]);

  useEffect(() => {
    if (!sessionEndTime) return;

    const timer = setInterval(() => {
      const remaining = sessionEndTime - Date.now();
      if (remaining <= 0) {
        clearInterval(timer);
        setSessionEndTime(null);
        playTimerEndSound();
        setShowSessionEndModal(true);
        setTimeLeft('');
      } else {
        const minutes = Math.floor(remaining / 60000);
        const seconds = Math.floor((remaining % 60000) / 1000);
        setTimeLeft(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionEndTime]);


  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadMessage, setDownloadMessage] = useState('');
  
  useEffect(() => {
    if (!isInitialized) {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const sharedDeckData = urlParams.get('deck');
        
        if (sharedDeckData) {
          const binaryString = atob(sharedDeckData);
          const len = binaryString.length;
          const bytes = new Uint8Array(len);
          for (let i = 0; i < len; i++) {
              bytes[i] = binaryString.charCodeAt(i);
          }
          const jsonString = pako.inflate(bytes, { to: 'string' });
          const loadedDeckData: { deckName: string, deck: Flashcard[] } = JSON.parse(jsonString);
          
          if (loadedDeckData.deck && loadedDeckData.deckName) {
            const newDeck: Deck = {
                id: `shared_${Date.now()}`,
                name: loadedDeckData.deckName,
                cards: loadedDeckData.deck,
                createdAt: Date.now()
            };
            setAppState(prev => ({ 
                ...prev, 
                decks: [...prev.decks, newDeck],
                activeDeckId: newDeck.id
            }));
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        }
      } catch (error) {
        console.error("Failed to load shared deck:", error);
      } finally {
        setIsInitialized(true);
      }
    }
  }, [isInitialized, setAppState]);


  const today = new Date().toISOString().split('T')[0];

  const handleUpdateAppState = useCallback((updater: (prevState: AppState) => AppState) => {
    setAppState(updater);
  }, [setAppState]);

  const handleAddCard = useCallback((newCardData: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate'>) => {
    const card: Flashcard = {
      ...newCardData,
      id: Date.now().toString(),
      repetition: 0,
      interval: 1,
      easeFactor: 2.5,
      dueDate: new Date().toISOString().split('T')[0],
      history: [],
    };
    handleUpdateAppState(prev => {
        if (!prev.activeDeckId) return prev;
        return {
            ...prev,
            decks: prev.decks.map(d =>
                d.id === prev.activeDeckId ? { ...d, cards: [...d.cards, card] } : d
            )
        };
    });
    // Don't change view if adding from reader or dictionary
    if (view.name !== 'reader-view' && activeDeckId) {
        setView({ name: 'deck-view', deckId: activeDeckId });
    }
  }, [handleUpdateAppState, view.name, activeDeckId]);

  const handleUpdateCard = useCallback((updatedCard: Flashcard) => {
    handleUpdateAppState(prev => {
        if (!prev.activeDeckId) return prev;
        return {
            ...prev,
            decks: prev.decks.map(d =>
                d.id === prev.activeDeckId
                    ? { ...d, cards: d.cards.map(card => card.id === updatedCard.id ? updatedCard : card) }
                    : d
            )
        };
    });
    if (activeDeckId) {
        setView({ name: 'deck-view', deckId: activeDeckId });
    }
  }, [handleUpdateAppState, activeDeckId]);

  const handleDeleteCard = useCallback((cardId: string) => {
    handleUpdateAppState(prev => {
        if (!prev.activeDeckId) return prev;
        return {
            ...prev,
            decks: prev.decks.map(d =>
                d.id === prev.activeDeckId
                    ? { ...d, cards: d.cards.filter(card => card.id !== cardId) }
                    : d
            )
        };
    });
    // If deleting from edit form, navigate back to dashboard
    if (view.name === 'edit') {
      setView({ name: 'deck-list' });
    }
  }, [handleUpdateAppState, view.name]);

   const handleShowCorrectAnswerToast = useCallback(() => {
    if (sessionSettings.correctAnswerMessages.length > 0) {
        const message = sessionSettings.correctAnswerMessages[Math.floor(Math.random() * sessionSettings.correctAnswerMessages.length)];
        setToastMessage(message);
        setTimeout(() => setToastMessage(null), 2000); // Toast disappears after 2 seconds
    }
  }, [sessionSettings.correctAnswerMessages]);

  const handleReviewComplete = useCallback((reviewedCard: Flashcard, rating: 'Hard' | 'Good' | 'Easy') => {
    const updatedCard = updateCardSRS(reviewedCard, rating);
    handleUpdateAppState(prev => {
        const updatedDecks = prev.decks.map(d => {
            if (d.id === prev.activeDeckId) {
                const updatedCards = d.cards.map(card => card.id === updatedCard.id ? updatedCard : card);
                return { ...d, cards: updatedCards };
            }
            return d;
        });
        
        let updatedProgress = prev.dailyProgress;
        if (rating === 'Good' || rating === 'Easy') {
            const todayStr = new Date().toISOString().split('T')[0];
            const todayCount = (prev.dailyProgress[todayStr] || 0) + 1;
            updatedProgress = { ...prev.dailyProgress, [todayStr]: todayCount };
        }

        return { ...prev, decks: updatedDecks, dailyProgress: updatedProgress };
    });

    if (rating === 'Good' || rating === 'Easy') {
        handleShowCorrectAnswerToast();
    }
  }, [handleUpdateAppState, handleShowCorrectAnswerToast]);

  const handleSaveText = useCallback((text: Omit<ReadingText, 'id'> | ReadingText) => {
    if ('id' in text) { 
      handleUpdateAppState(prev => ({
        ...prev,
        texts: prev.texts.map(t => t.id === text.id ? text : t)
      }));
    } else { 
      const newText = { ...text, id: Date.now().toString() };
      handleUpdateAppState(prev => ({ ...prev, texts: [...prev.texts, newText] }));
    }
    setView({ name: 'reader-list' });
  }, [handleUpdateAppState]);

  const handleSaveStoryAsText = useCallback((title: string, content: string) => {
    const newText: ReadingText = {
        id: `story_${Date.now()}`,
        title: title,
        content: content,
    };
    handleUpdateAppState(prev => ({...prev, texts: [...prev.texts, newText]}));
  }, [handleUpdateAppState]);

  const handleDeleteText = useCallback((textId: string) => {
    handleUpdateAppState(prev => ({ ...prev, texts: prev.texts.filter(t => t.id !== textId) }));
  }, [handleUpdateAppState]);

  const handleUploadText = useCallback(async (file: File) => {
    if (!file || !file.type.startsWith('text/')) {
        alert('Please upload a valid text file (e.g., .txt).');
        return;
    }
    try {
        const content = await file.text();
        const title = file.name.replace(/\.[^/.]+$/, ""); // remove extension

        const chapterRegex = /^(Chapter\s+(\d+|[IVXLCDM]+)|Prologue|Epilogue)\s*$/gim;
        const chapters: Chapter[] = [];
        
        const titles: {title: string, index: number}[] = [];
        let match;
        while ((match = chapterRegex.exec(content)) !== null) {
            titles.push({title: match[0].trim(), index: match.index});
        }
        
        if (titles.length > 0) {
            // Handle content before the first chapter title
            if (titles[0].index > 0) {
                const introContent = content.substring(0, titles[0].index).trim();
                if (introContent) {
                    chapters.push({ title: "Introduction", content: introContent });
                }
            }
            // Process each chapter
            for(let i=0; i < titles.length; i++) {
                const start = titles[i].index;
                const end = (i + 1 < titles.length) ? titles[i+1].index : content.length;
                const chapterContent = content.substring(start, end);
                const chapterBody = chapterContent.replace(titles[i].title, '').trim();
                if (chapterBody) {
                    chapters.push({ title: titles[i].title, content: chapterBody });
                }
            }
        }

        const newText: ReadingText = {
            id: Date.now().toString(),
            title,
            content: content,
            chapters: chapters.length > 0 ? chapters : undefined,
        };

        handleUpdateAppState(prev => ({ ...prev, texts: [...prev.texts, newText]}));
    } catch (error) {
        console.error("Error reading file:", error);
        alert('Could not read the uploaded file.');
    }
  }, [handleUpdateAppState]);

  const handlePrepareForOffline = useCallback(async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setDownloadMessage('Downloading audio assets...');
    try {
      const audioFetchPromises = (activeDeck?.cards ?? [])
        .filter(card => !card.audio)
        .map(async (card) => {
          try {
            const audio = await getAIPronunciation(card.word);
            return { cardId: card.id, audio };
          } catch (error) {
            console.warn(`Could not fetch audio for "${card.word}":`, error);
            return { cardId: card.id, audio: null };
          }
        });

      const results = await Promise.all(audioFetchPromises);
      const audioMap = new Map(results.map(r => [r.cardId, r.audio]));

      handleUpdateAppState(prev => {
        if (!prev.activeDeckId) return prev;
        return {
            ...prev,
            decks: prev.decks.map(d => {
                if (d.id === prev.activeDeckId) {
                    return {
                        ...d,
                        cards: d.cards.map(card => {
                            if (audioMap.has(card.id)) {
                                const audio = audioMap.get(card.id);
                                if (audio) {
                                    return { ...card, audio };
                                }
                            }
                            return card;
                        })
                    };
                }
                return d;
            })
        };
      });

      setDownloadMessage('All content is now available offline!');
    } catch (error) {
      console.error('Failed to prepare for offline:', error);
      setDownloadMessage('An error occurred during download.');
    } finally {
      setIsDownloading(false);
      setTimeout(() => setDownloadMessage(''), 5000);
    }
  }, [activeDeck, handleUpdateAppState, isDownloading]);

  const handleSaveInterviewQuestion = useCallback((question: InterviewQuestion) => {
    handleUpdateAppState(prev => {
        const exists = prev.interviewQuestions.some(q => q.id === question.id);
        if (exists) {
            return {...prev, interviewQuestions: prev.interviewQuestions.map(q => q.id === question.id ? question : q)};
        } else {
            return {...prev, interviewQuestions: [...prev.interviewQuestions, question]};
        }
    });
  }, [handleUpdateAppState]);

  const handleDeleteInterviewQuestion = useCallback((questionId: string) => {
    if(window.confirm('Are you sure you want to delete this interview question?')) {
        handleUpdateAppState(prev => ({
            ...prev,
            interviewQuestions: prev.interviewQuestions.filter(q => q.id !== questionId)
        }));
    }
  }, [handleUpdateAppState]);
  
  const handleStartSession = useCallback((minutes: number) => {
    const endTime = Date.now() + minutes * 60 * 1000;
    setSessionEndTime(endTime);
  }, []);

  const handleStopSession = useCallback(() => {
    setSessionEndTime(null);
    setTimeLeft('');
  }, []);
  
  const handleUpdateSessionSettings = useCallback((newSettings: SessionSettings) => {
    handleUpdateAppState(prev => ({ ...prev, sessionSettings: newSettings }));
  }, [handleUpdateAppState]);

  const handleUpdateReadingStats = useCallback((stats: { time: number; words: number }) => {
    if (stats.time < 1) return; // Don't record very short sessions
    const todayStr = new Date().toISOString().split('T')[0];
    handleUpdateAppState(prev => {
        const todayStats = prev.readingStats[todayStr] || { time: 0, words: 0 };
        const newTime = todayStats.time + stats.time;
        // Only add words on the first read of the day to avoid double counting
        const newWords = todayStats.words > 0 ? todayStats.words : todayStats.words + stats.words;
        
        return {
            ...prev,
            readingStats: {
                ...prev.readingStats,
                [todayStr]: { time: newTime, words: newWords }
            }
        };
    });
  }, [handleUpdateAppState]);

  const handleSaveTranscription = useCallback((transcription: Transcription) => {
    handleUpdateAppState(prev => {
        const exists = prev.transcriptions.some(t => t.id === transcription.id);
        if (exists) {
            return { ...prev, transcriptions: prev.transcriptions.map(t => t.id === transcription.id ? transcription : t) };
        } else {
            return { ...prev, transcriptions: [...prev.transcriptions, transcription] };
        }
    });
    setView({ name: 'audio-transcription-list' });
  }, [handleUpdateAppState]);

  const handleDeleteTranscription = useCallback((transcriptionId: string) => {
    if (window.confirm('Are you sure you want to delete this transcription?')) {
        handleUpdateAppState(prev => ({
            ...prev,
            transcriptions: prev.transcriptions.filter(t => t.id !== transcriptionId)
        }));
    }
  }, [handleUpdateAppState]);

  const handleAddDeck = useCallback((name: string) => {
      const newDeck: Deck = { id: `deck_${Date.now()}`, name, cards: [], createdAt: Date.now() };
      handleUpdateAppState(prev => ({
          ...prev,
          decks: [...prev.decks, newDeck],
          activeDeckId: newDeck.id
      }));
      setView({ name: 'deck-view', deckId: newDeck.id });
  }, [handleUpdateAppState]);

  const handleGenerateDeck = useCallback(async (topic: string) => {
    const generatedCardsData = await generateDeckFromTopic(topic);
    
    const cards: Flashcard[] = generatedCardsData.map((cardData, index) => ({
        id: `generated_${Date.now()}_${index}`,
        word: cardData.word || '',
        definition: cardData.definition || '',
        partOfSpeech: cardData.partOfSpeech || '',
        aiHelp: cardData.examples ? { examples: cardData.examples, alternatives: [] } : undefined,
        repetition: 0, interval: 1, easeFactor: 2.5,
        dueDate: new Date().toISOString().split('T')[0],
        history: [],
    }));

    const deckName = topic.length > 30 ? topic.substring(0, 27) + '...' : topic;
    const newDeck: Deck = { id: `deck_${Date.now()}`, name: `AI: ${deckName}`, cards, createdAt: Date.now() };
    
    handleUpdateAppState(prev => ({
        ...prev,
        decks: [...prev.decks, newDeck],
        activeDeckId: newDeck.id,
    }));
    setView({ name: 'deck-view', deckId: newDeck.id });
  }, [handleUpdateAppState]);

  const handleDeleteDeck = useCallback((id: string) => {
      handleUpdateAppState(prev => {
          const newDecks = prev.decks.filter(d => d.id !== id);
          let newActiveDeckId = prev.activeDeckId;
          if (prev.activeDeckId === id) {
              newActiveDeckId = newDecks.length > 0 ? newDecks[0].id : null;
          }
          return { ...prev, decks: newDecks, activeDeckId: newActiveDeckId };
      });
  }, [handleUpdateAppState]);

  const handleImportDeck = useCallback((csv: string) => {
    const lines = csv.split('\n').filter(line => line.trim() !== '');
    const cards: Flashcard[] = lines.map((line, index) => {
        const parts = line.split(',').map(p => p.trim().replace(/^"|"$/g, ''));
        return {
            id: `imported_${Date.now()}_${index}`,
            word: parts[0] || '',
            definition: parts[1] || '',
            repetition: 0, interval: 1, easeFactor: 2.5,
            dueDate: new Date().toISOString().split('T')[0],
            history: [],
        };
    });
    const newDeck: Deck = { id: `deck_${Date.now()}`, name: "Imported Deck", cards, createdAt: Date.now() };
    handleUpdateAppState(prev => ({
        ...prev,
        decks: [...prev.decks, newDeck],
        activeDeckId: newDeck.id,
    }));
    setView({ name: 'deck-view', deckId: newDeck.id });
  }, [handleUpdateAppState]);
  
  const handleExportDeck = useCallback((deckId: string): string => {
    const deckToExport = decks.find(d => d.id === deckId);
    if (!deckToExport) return "";
    const csvRows = deckToExport.cards.map(c => `"${c.word.replace(/"/g, '""')}","${c.definition.replace(/"/g, '""')}"`);
    return csvRows.join('\n');
  }, [decks]);

  const handleUpdateDeckName = useCallback((deckId: string, newName: string) => {
    handleUpdateAppState(prev => ({
      ...prev,
      decks: prev.decks.map(d => d.id === deckId ? { ...d, name: newName } : d)
    }));
  }, [handleUpdateAppState]);

  const handleDeleteCardFromDeck = useCallback((cardId: string, deckId: string) => {
    handleUpdateAppState(prev => ({
        ...prev,
        decks: prev.decks.map(d =>
            d.id === deckId
                ? { ...d, cards: d.cards.filter(card => card.id !== cardId) }
                : d
        )
    }));
  }, [handleUpdateAppState]);

    const handleGameStatUpdate = useCallback((
    game: keyof GameStats,
    sessionStats: { correct?: number; total?: number; wpm?: number; acc?: number }
  ) => {
      handleUpdateAppState(prev => {
          const gameKey = game as keyof GameStats;
          const oldStats = prev.gameStats[gameKey];
          let newStats;

          if ('wpm' in oldStats) { // TypingRaceGame
              const oldTypingStats = oldStats as typeof prev.gameStats.typingRace;
              const sessionWpm = sessionStats.wpm || 0;
              const sessionAcc = sessionStats.acc || 0;
              const newPlayed = oldTypingStats.played + 1;

              newStats = {
                  played: newPlayed,
                  topWpm: Math.max(oldTypingStats.topWpm, sessionWpm),
                  avgWpm: ((oldTypingStats.avgWpm * oldTypingStats.played) + sessionWpm) / newPlayed,
                  avgAcc: ((oldTypingStats.avgAcc * oldTypingStats.played) + sessionAcc) / newPlayed,
              };
          } else { // Other quiz games
              const oldQuizStats = oldStats as typeof prev.gameStats.definitionMatch;
              const sessionCorrect = sessionStats.correct || 0;
              const sessionTotal = sessionStats.total || 0;
              
              newStats = {
                  played: oldQuizStats.played + 1,
                  correct: oldQuizStats.correct + sessionCorrect,
                  total: oldQuizStats.total + sessionTotal,
              };
          }

          return {
              ...prev,
              gameStats: {
                  ...prev.gameStats,
                  [gameKey]: newStats,
              }
          };
      });
  }, [handleUpdateAppState]);


  const renderView = () => {
    switch (view.name) {
      case 'review':
        const reviewDeck = decks.find(d => d.id === view.deckId);
        const dueCards = reviewDeck?.cards.filter(card => card.dueDate <= today) ?? [];
        return <ReviewSession 
          cards={dueCards} 
          onSessionComplete={() => setView({ name: 'deck-view', deckId: view.deckId })} 
          onReview={handleReviewComplete} 
        />;
      case 'add':
        return <CardForm onSave={handleAddCard} onCancel={() => setView({ name: 'deck-view', deckId: view.deckId })} />;
      case 'edit':
        return <CardForm
          cardToEdit={view.card}
          onSave={(card) => handleUpdateCard(card as Flashcard)}
          onCancel={() => setView({ name: 'deck-view', deckId: view.deckId })}
          onDelete={handleDeleteCard}
        />;
      case 'practice-hub':
        const practiceDeck = decks.find(d => d.id === view.deckId);
        return practiceDeck ? <PracticeHub deck={practiceDeck} setView={setView} /> : <p>Deck not found.</p>;
      case 'fill-in-the-blank':
        const fillDeck = decks.find(d => d.id === view.deckId);
        return <FillInTheBlankGame 
            cards={fillDeck?.cards ?? []} 
            onGameComplete={(stats) => {
              handleGameStatUpdate('fillInTheBlank', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
            onCorrectAnswer={handleShowCorrectAnswerToast}
        />;
      case 'definition-match':
        const matchDeck = decks.find(d => d.id === view.deckId);
        return <DefinitionMatchGame 
            cards={matchDeck?.cards ?? []} 
            onGameComplete={(stats) => {
              handleGameStatUpdate('definitionMatch', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
            onCorrectAnswer={handleShowCorrectAnswerToast}
        />;
       case 'sentence-craft':
        const craftDeck = decks.find(d => d.id === view.deckId);
        return <SentenceCraftGame 
            cards={craftDeck?.cards ?? []} 
            onGameComplete={(stats) => {
              handleGameStatUpdate('sentenceCraft', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
        />;
      case 'word-scramble':
        const scrambleDeck = decks.find(d => d.id === view.deckId);
        return <WordScrambleGame
            cards={scrambleDeck?.cards ?? []}
            onGameComplete={(stats) => {
              handleGameStatUpdate('wordScramble', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
            onCorrectAnswer={handleShowCorrectAnswerToast}
        />;
      case 'typing-race':
        const raceDeck = decks.find(d => d.id === view.deckId);
        return <TypingRaceGame
            cards={raceDeck?.cards ?? []}
            onGameComplete={(stats) => {
              handleGameStatUpdate('typingRace', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
        />;
       case 'image-quiz':
        const quizDeck = decks.find(d => d.id === view.deckId);
        const allCards = decks.flatMap(d => d.cards);
        const cardsWithImages = quizDeck?.cards.filter(c => c.imageUrl) ?? [];
        return <ImageQuiz
            allCards={allCards}
            cardsWithImages={cardsWithImages}
            onQuizComplete={(stats) => {
              handleGameStatUpdate('imageQuiz', stats);
              setView({ name: 'practice-hub', deckId: view.deckId });
            }}
            onCorrectAnswer={handleShowCorrectAnswerToast}
        />;
      case 'reader-list':
        return <ReaderListView
            texts={texts}
            decks={decks}
            setView={setView}
            onDeleteText={handleDeleteText}
            onUploadText={handleUploadText}
        />;
      case 'add-text':
        return <TextForm onSave={handleSaveText} onCancel={() => setView({ name: 'reader-list' })} />;
      case 'edit-text':
        return <TextForm textToEdit={view.text} onSave={handleSaveText} onCancel={() => setView({ name: 'reader-list' })} />;
      case 'reader-view':
        const text = texts.find(t => t.id === view.textId);
        return text ? <ReaderView text={text} decks={decks} onAddCard={handleAddCard} onBack={() => setView({name: 'reader-list'})} onUpdateReadingStats={handleUpdateReadingStats} /> : <p>Text not found.</p>;
      case 'settings':
        return <SettingsScreen 
            setView={setView} 
            sessionSettings={sessionSettings} 
            onUpdateSessionSettings={handleUpdateSessionSettings}
            isSessionActive={isSessionActive}
            timeLeft={timeLeft}
            onStartSession={handleStartSession}
            onStopSession={handleStopSession}
        />;
      case 'pronunciation-trainer':
        const trainerDeck = decks.find(d => d.id === view.deckId);
        return <PronunciationTrainer cards={trainerDeck?.cards ?? []} onComplete={() => setView({ name: 'deck-view', deckId: view.deckId })} />;
      case 'audio-transcription-list':
        return <TranscriptionListView
            transcriptions={transcriptions}
            setView={setView}
            onDelete={handleDeleteTranscription}
        />;
      case 'audio-transcription-edit':
        return <AudioTranscriptionPlayer
            transcriptionToEdit={view.transcription}
            onSave={handleSaveTranscription}
            onDelete={handleDeleteTranscription}
            onBack={() => setView({ name: 'audio-transcription-list' })}
        />;
      case 'achievements':
        return <AchievementsView appState={appState} setView={setView} />;
      case 'deck-list':
          return <DeckListView
            appState={appState}
            setView={setView}
            onAddDeck={handleAddDeck}
            onDeleteDeck={handleDeleteDeck}
            onImportDeck={handleImportDeck}
            onExportDeck={handleExportDeck}
            onGenerateDeck={handleGenerateDeck}
          />;
      case 'deck-view':
          const currentDeck = decks.find(d => d.id === view.deckId);
          if (!currentDeck) return <p>Deck not found.</p>;
          return <DeckView
              deck={currentDeck}
              setView={setView}
              onUpdateDeckName={handleUpdateDeckName}
              onAddCard={() => setView({ name: 'add', deckId: view.deckId })}
              onEditCard={(card, deckId) => setView({ name: 'edit', card, deckId })}
              onDeleteCard={handleDeleteCardFromDeck}
          />;
      case 'story-chat':
        return <StoryChatWidget
            onAddCard={handleAddCard}
            onSaveStory={handleSaveStoryAsText}
            setView={setView}
        />;
      case 'interview-prep':
        return <InterviewPrepWidget
            questions={interviewQuestions}
            onSave={handleSaveInterviewQuestion}
            onDelete={handleDeleteInterviewQuestion}
            setView={setView}
        />;
      case 'grammar-tutor':
        return <GrammarTutorWidget setView={setView} />;
      case 'conversation-practice':
        return <ConversationPracticeWidget setView={setView} />;
       case 'practice-dashboard':
        return <PracticeDashboard appState={appState} setView={setView} />;
      case 'dashboard':
      default:
        return <Dashboard 
            appState={appState}
        />;
    }
  };
  
  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--color-bg-primary)]">
        <LoaderCircleIcon className="w-12 h-12 animate-spin text-[var(--color-accent-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] font-sans flex">
      <Sidebar 
        view={view}
        setView={setView}
        activeDeckId={activeDeckId}
      />
      <main className="flex-1 p-4 sm:p-6 lg:p-10 overflow-y-auto">
        {renderView()}
      </main>
      
      <SessionEndModal
        isOpen={showSessionEndModal}
        onContinue={() => setShowSessionEndModal(false)}
        onEnd={() => {
            setShowSessionEndModal(false);
            setView({ name: 'dashboard' });
        }}
      />
      {toastMessage && <CorrectAnswerToast message={toastMessage} />}
    </div>
  );
}