import type { ComponentType } from 'react';

export type Theme = 'dark' | 'light' | 'black';

export interface Flashcard {
  id: string;
  word: string;
  definition: string;
  partOfSpeech?: string;
  audio?: string; // base64 string
  imageUrl?: string; // base64 string for uploaded/generated images
  aiHelp?: AIHelp;
  sourceTextId?: string; // ID of the ReadingText it was created from
  tags?: string[];
  mnemonic?: string;
  // SRS data
  repetition: number;
  interval: number;
  easeFactor: number;
  dueDate: string; // ISO string 'YYYY-MM-DD'
  history: {
    timestamp: number;
    rating: ReviewRating;
  }[];
}

export interface Deck {
  id: string;
  name: string;
  cards: Flashcard[];
  createdAt: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  isUnlocked: (appState: AppState) => boolean;
}

export interface AIHelp {
  examples: string[];
  alternatives: string[];
}

export interface Chapter {
  title: string;
  content: string;
}

export interface ReadingText {
  id: string;
  title: string;
  content: string; // The full original text
  chapters?: Chapter[];
}

export interface InterviewQuestion {
  id:string;
  question: string;
  answer: string;
}

export interface SessionSettings {
  correctAnswerMessages: string[];
  theme: Theme;
  srsGoal: number;
  readingGoal: number; // in minutes
}

export interface TranscriptionData {
  transcript: string;
  words: { word: string; startTime: number; endTime: number }[];
  isEdited?: boolean;
}

export interface Transcription {
  id: string;
  title: string;
  audio: string; // base64
  mimeType: string;
  data: TranscriptionData;
}

export interface GameStats {
  fillInTheBlank: { played: number; correct: number; total: number };
  definitionMatch: { played: number; correct: number; total: number };
  wordScramble: { played: number; correct: number; total: number };
  typingRace: { played: number; topWpm: number; avgWpm: number; avgAcc: number };
  imageQuiz: { played: number; correct: number; total: number };
  sentenceCraft: { played: number; correct: number; total: number };
}

export interface Streak {
    current: number;
    longest: number;
    lastDate: string | null; // ISO Date string 'YYYY-MM-DD'
}


export interface AppState {
  decks: Deck[];
  activeDeckId: string | null;
  
  texts: ReadingText[];
  interviewQuestions: InterviewQuestion[];
  sessionSettings: SessionSettings;
  transcriptions: Transcription[];
  dailyProgress: { [date: string]: number };
  readingStats: { [date: string]: { time: number; words: number } };
  
  srsStreak: Streak;
  readingStreak: Streak;
  gameStats: GameStats;
  unlockedAchievements: string[]; // array of achievement IDs
}

export interface Message {
  type: 'user' | 'ai';
  content: string;
  isStory?: boolean;
  vocabulary?: string[];
}

export interface ChatSession {
  id:string;
  title: string;
  timestamp: number;
  history: Message[];
}

export type ReviewRating = 'Hard' | 'Good' | 'Easy';

export type ViewState =
  | { name: 'dashboard' }
  | { name: 'practice-dashboard' }
  | { name: 'deck-list' }
  | { name: 'deck-view'; deckId: string }
  | { name: 'review'; deckId: string }
  | { name: 'add'; deckId: string }
  | { name: 'edit'; card: Flashcard; deckId: string }
  | { name: 'practice-hub'; deckId: string }
  | { name: 'fill-in-the-blank'; deckId: string }
  | { name: 'definition-match'; deckId: string }
  | { name: 'sentence-craft'; deckId: string }
  | { name: 'word-scramble'; deckId: string }
  | { name: 'typing-race'; deckId: string }
  | { name: 'image-quiz'; deckId: string }
  | { name: 'reader-list' }
  | { name: 'reader-view'; textId: string }
  | { name: 'add-text' }
  | { name: 'edit-text'; text: ReadingText }
  | { name: 'settings' }
  | { name: 'pronunciation-trainer'; deckId: string }
  | { name: 'audio-transcription-list' }
  | { name: 'audio-transcription-edit'; transcription?: Transcription }
  | { name: 'achievements' }
  | { name: 'story-chat' }
  | { name: 'interview-prep' }
  | { name: 'grammar-tutor' }
  | { name: 'conversation-practice' };