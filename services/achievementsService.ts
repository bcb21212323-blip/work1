import type { Achievement, AppState } from '../types';
import { BrainIcon, PlusIcon, FlameIcon, BookOpenIcon, AwardIcon, DumbbellIcon } from '../components/Icons';

export const achievementsList: Achievement[] = [
    {
        id: 'beginner',
        name: 'Novice Learner',
        description: 'Create your first flashcard.',
        icon: PlusIcon,
        isUnlocked: (state: AppState) => state.decks.some(d => d.cards.length > 0)
    },
    {
        id: 'ten_cards',
        name: 'Card Collector',
        description: 'Create 10 flashcards.',
        icon: PlusIcon,
        isUnlocked: (state: AppState) => state.decks.reduce((sum, d) => sum + d.cards.length, 0) >= 10
    },
    {
        id: 'fifty_cards',
        name: 'Deck Builder',
        description: 'Create 50 flashcards.',
        icon: PlusIcon,
        isUnlocked: (state: AppState) => state.decks.reduce((sum, d) => sum + d.cards.length, 0) >= 50
    },
    {
        id: 'first_review',
        name: 'First Steps',
        description: 'Complete your first review session.',
        icon: BrainIcon,
        isUnlocked: (state: AppState) => Object.keys(state.dailyProgress).length > 0
    },
    {
        id: 'srs_streak_3',
        name: 'Consistency is Key',
        description: 'Maintain a 3-day SRS review streak.',
        icon: FlameIcon,
        isUnlocked: (state: AppState) => state.srsStreak.current >= 3
    },
    {
        id: 'srs_streak_7',
        name: 'Habit Builder',
        description: 'Maintain a 7-day SRS review streak.',
        icon: FlameIcon,
        isUnlocked: (state: AppState) => state.srsStreak.current >= 7
    },
    {
        id: 'first_book',
        name: 'Bookworm',
        description: 'Add your first reading text.',
        icon: BookOpenIcon,
        isUnlocked: (state: AppState) => state.texts.length > 0
    },
    {
        id: 'reading_streak_3',
        name: 'Daily Reader',
        description: 'Maintain a 3-day reading streak.',
        icon: BookOpenIcon,
        isUnlocked: (state: AppState) => state.readingStreak.current >= 3
    },
    {
        id: 'first_game',
        name: 'Game On!',
        description: 'Play any practice game for the first time.',
        icon: DumbbellIcon,
        isUnlocked: (state: AppState) => Object.values(state.gameStats).some(g => g.played > 0)
    },
    {
        id: 'master_10',
        name: 'Word Tamer',
        description: 'Master 10 cards (reach interval of 30+ days).',
        icon: AwardIcon,
        isUnlocked: (state: AppState) => state.decks.flatMap(d => d.cards).filter(c => c.interval >= 30).length >= 10
    },
    {
        id: 'master_50',
        name: 'Vocabulary Virtuoso',
        description: 'Master 50 cards (reach interval of 30+ days).',
        icon: AwardIcon,
        isUnlocked: (state: AppState) => state.decks.flatMap(d => d.cards).filter(c => c.interval >= 30).length >= 50
    },
     {
        id: 'multi_decker',
        name: 'Organizer',
        description: 'Create more than one deck.',
        icon: BookOpenIcon,
        isUnlocked: (state: AppState) => state.decks.length > 1
    },
];
