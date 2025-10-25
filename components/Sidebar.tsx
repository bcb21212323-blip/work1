import React from 'react';
import type { ViewState } from '../types';
import {
  MemoLogoIcon,
  LayoutGridIcon,
  BookCopyIcon,
  DumbbellIcon,
  BookOpenIcon,
  AudioLinesIcon,
  AwardIcon,
  Wand2Icon,
  BriefcaseIcon,
  BookMarkedIcon,
  MessageSquareQuoteIcon,
  SettingsIcon,
  UsersIcon,
  FileTextIcon,
  ZapIcon,
} from './Icons';

type SidebarProps = {
  view: ViewState;
  setView: (view: ViewState) => void;
  activeDeckId: string | null;
};

const NavItem = ({ icon, label, isActive, onClick, disabled = false }: { icon: React.ReactNode, label: string, isActive: boolean, onClick: () => void, disabled?: boolean }) => {
  const activeClasses = 'bg-gradient-to-r from-[var(--color-accent-gradient-from)] to-[var(--color-accent-gradient-to)] text-white font-semibold';
  
  const inactiveClasses = 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]';

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center text-left gap-3 px-3 py-2.5 rounded-md transition-colors text-sm ${
        isActive ? activeClasses : inactiveClasses
      } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ view, setView, activeDeckId }) => {
  const vocabularyContextViews = [
    'deck-view', 'review', 'add', 'edit',
    'fill-in-the-blank', 'definition-match', 'sentence-craft',
    'word-scramble', 'typing-race', 'image-quiz', 'pronunciation-trainer'
  ];

  // FIX: Add explicit types for navigation item arrays to resolve type inference issues.
  type NavItemData = {
    id: string;
    icon: React.ReactNode;
    label: string;
    view: ViewState;
    disabled?: boolean;
  };

  const mainNavItems: NavItemData[] = [
    { id: 'dashboard', icon: <LayoutGridIcon className="w-5 h-5 text-[var(--color-accent-primary)]" />, label: 'Dashboard', view: { name: 'dashboard' } },
    { id: 'practice-dashboard', icon: <ZapIcon className="w-5 h-5 text-[var(--color-warning)]" />, label: 'Game Stats', view: { name: 'practice-dashboard' } },
    { id: 'deck-list', icon: <BookCopyIcon className="w-5 h-5 text-sky-400" />, label: 'My Decks', view: { name: 'deck-list' } },
    { id: 'my-vocabulary', icon: <FileTextIcon className="w-5 h-5 text-green-400" />, label: 'My Vocabulary', view: { name: 'deck-view', deckId: activeDeckId! }, disabled: !activeDeckId },
    { id: 'practice-hub', icon: <DumbbellIcon className="w-5 h-5 text-indigo-400" />, label: 'Practice Hub', view: { name: 'practice-hub', deckId: activeDeckId! }, disabled: !activeDeckId },
    { id: 'reader-list', icon: <BookOpenIcon className="w-5 h-5 text-blue-400" />, label: 'Reader', view: { name: 'reader-list' } },
    { id: 'audio-transcription-list', icon: <AudioLinesIcon className="w-5 h-5 text-rose-400" />, label: 'Voice Transcriptions', view: { name: 'audio-transcription-list' } },
    { id: 'achievements', icon: <AwardIcon className="w-5 h-5 text-[var(--color-accent-secondary)]" />, label: 'Achievements', view: { name: 'achievements' } },
  ];
  
  type AiToolData = {
    id: string;
    icon: React.ReactNode;
    label: string;
    view: ViewState;
  };

  const aiTools: AiToolData[] = [
      { id: 'story-chat', icon: <Wand2Icon className="w-5 h-5 text-purple-400"/>, label: 'Story Chat', view: { name: 'story-chat' }},
      { id: 'interview-prep', icon: <BriefcaseIcon className="w-5 h-5 text-cyan-400"/>, label: 'Interview Prep', view: { name: 'interview-prep' }},
      { id: 'grammar-tutor', icon: <BookMarkedIcon className="w-5 h-5 text-emerald-400"/>, label: 'Grammar Tutor', view: { name: 'grammar-tutor' }},
      { id: 'conversation-practice', icon: <UsersIcon className="w-5 h-5 text-orange-400"/>, label: 'AI Tutors', view: { name: 'conversation-practice' }},
  ]

  return (
    <aside className="w-64 bg-[var(--color-bg-secondary)] p-4 flex flex-col border-r border-[var(--color-border-primary)]">
      <div className="flex items-center gap-3 px-2 mb-8">
        <MemoLogoIcon className="w-8 h-8" />
        <span className="text-lg font-bold text-[var(--color-text-primary)] tracking-wide">MEMO FLASHCARDS</span>
      </div>

      <nav className="flex-grow space-y-1">
        {/* FIX: Add explicit type to map parameter 'item' to fix type inference issue. */}
        {mainNavItems.map((item: NavItemData) => {
          let isActive = false;
          if (item.id === 'deck-list') {
            isActive = view.name === 'deck-list';
          } else if (item.id === 'my-vocabulary') {
            isActive = vocabularyContextViews.includes(view.name);
          } else {
            isActive = view.name === item.id;
          }

          return (
            <NavItem 
                key={item.id}
                icon={item.icon}
                label={item.label}
                isActive={isActive}
                onClick={() => setView(item.view as ViewState)}
                disabled={item.disabled}
            />
          );
        })}
        <div className="pt-4">
            <h3 className="px-3 text-xs font-semibold uppercase text-[var(--color-text-tertiary)] tracking-wider">AI Tools</h3>
            <div className="mt-2 space-y-1">
                {/* FIX: Add explicit type to map parameter 'tool' to fix type inference issue. */}
                {aiTools.map((tool: AiToolData) => (
                    <NavItem
                        key={tool.id}
                        icon={tool.icon}
                        label={tool.label}
                        isActive={view.name === tool.id}
                        onClick={() => setView(tool.view as ViewState)}
                    />
                ))}
            </div>
        </div>
      </nav>

      <div className="flex-shrink-0">
          <NavItem
            icon={<SettingsIcon className="w-5 h-5 text-slate-400"/>}
            label="Settings"
            isActive={view.name === 'settings'}
            onClick={() => setView({name: 'settings'})}
          />
      </div>
    </aside>
  );
};

export default Sidebar;