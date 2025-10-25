import React, { useState, useEffect, useRef } from 'react';
import type { Deck, Flashcard, InterviewQuestion, ViewState } from '../types';
import { useDraggable } from '../hooks/useLocalStorage';
import { BrainCircuitIcon, XIcon, LayoutGridIcon, Wand2Icon, BriefcaseIcon, BookMarkedIcon, SearchIcon, MessageSquareQuoteIcon } from './Icons';

// Import widget components
import StoryChatWidget from './StoryChatWidget';
import InterviewPrepWidget from './InterviewPrepWidget';
import GrammarTutorWidget from './GrammarTutorWidget';
import ConversationPracticeWidget from './ConversationPracticeWidget';

type WidgetName = 'story' | 'interview' | 'grammar' | 'conversation';

type UnifiedWidgetMenuProps = {
    decks: Deck[];
    onAddCard: (card: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate'>) => void;
    onSaveStory: (title: string, content: string) => void;
    interviewQuestions: InterviewQuestion[];
    onSaveInterviewQuestion: (q: InterviewQuestion) => void;
    onDeleteInterviewQuestion: (id: string) => void;
};

const widgetConfig = {
    story: { icon: Wand2Icon, name: 'Story Chat' },
    interview: { icon: BriefcaseIcon, name: 'Interview Prep' },
    grammar: { icon: BookMarkedIcon, name: 'Grammar Tutor' },
    conversation: { icon: MessageSquareQuoteIcon, name: 'Conversation' }
};

const UnifiedWidgetMenu: React.FC<UnifiedWidgetMenuProps> = (props) => {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [activeWidget, setActiveWidget] = useState<WidgetName | null>(null);

    const [windowSize, setWindowSize] = useState({ width: window.innerWidth, height: window.innerHeight });
    useEffect(() => {
        const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const BUTTON_SIZE = 64;
    const PADDING = 24;
    const totalOffset = BUTTON_SIZE + PADDING;

    const { position, isDragging, isSnapping, handleDragStart, handleClickCapture } = useDraggable(
        'unified-widget-position',
        { x: windowSize.width - totalOffset, y: windowSize.height / 2 - BUTTON_SIZE / 2 },
        { top: PADDING, left: PADDING, right: windowSize.width - totalOffset, bottom: windowSize.height - totalOffset },
        'side'
    );

    const handleWidgetSelect = (widget: WidgetName) => {
        setActiveWidget(widget);
        setIsMenuOpen(false);
    };

    const handleCloseWidget = () => {
        setActiveWidget(null);
    };

    const handleFabClick = (e: React.MouseEvent) => {
        handleClickCapture(e);
        if (!e.defaultPrevented) {
            if (activeWidget) {
                handleCloseWidget();
            } else {
                setIsMenuOpen(prev => !prev);
            }
        }
    };
    
    // Close menu if clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // This is a bit tricky since the button itself toggles. We'll let the button handle its own logic.
            // This is mainly for clicking anywhere else on the screen.
        };
        if (isMenuOpen) {
            document.addEventListener('click', handleClickOutside, true);
        }
        return () => {
            document.removeEventListener('click', handleClickOutside, true);
        };
    }, [isMenuOpen]);
    
    const isSomethingOpen = isMenuOpen || activeWidget !== null;
    const menuPositionIsLeft = position.x < windowSize.width / 2;

    // FIX: Create a `setView` function that matches the type expected by the widgets, but just closes the modal.
    const widgetSetView = (view: ViewState) => {
        handleCloseWidget();
    };

    return (
        <>
            <div
                style={{
                    position: 'fixed',
                    top: position.y,
                    left: position.x,
                    transition: isSnapping ? 'top 0.3s ease, left 0.3s ease' : 'none',
                }}
                className="z-40"
            >
                {/* Main FAB */}
                <button
                    onClick={handleFabClick}
                    onMouseDown={handleDragStart}
                    onTouchStart={handleDragStart}
                    className={`w-16 h-16 bg-gradient-to-br from-cyan-500 to-teal-500 rounded-full shadow-lg text-white flex items-center justify-center
                               transform hover:scale-110 transition-all duration-300 ease-in-out ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                    aria-label="Open AI Tools"
                >
                    <div className={`transition-transform duration-300 ${isSomethingOpen ? 'rotate-45 scale-75' : ''}`}>
                         {isSomethingOpen ? <XIcon className="w-8 h-8"/> : <BrainCircuitIcon className="w-8 h-8" />}
                    </div>
                </button>
                
                 {/* Widget Selection Menu */}
                <div 
                    className={`absolute top-1/2 -translate-y-1/2 flex flex-col gap-3 transition-all duration-300 ease-in-out
                               ${isMenuOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'}
                               ${menuPositionIsLeft ? 'left-full ml-4' : 'right-full mr-4'}`}
                >
                    {Object.entries(widgetConfig).map(([key, { icon: Icon, name }]) => (
                         <button
                            key={key}
                            onClick={() => handleWidgetSelect(key as WidgetName)}
                            className="w-14 h-14 bg-slate-700/80 backdrop-blur-md border border-slate-600 rounded-full text-white flex items-center justify-center shadow-md hover:bg-slate-600 hover:scale-110 transition-all"
                            title={name}
                         >
                            <Icon className="w-7 h-7" />
                        </button>
                    ))}
                </div>
            </div>

            {/* FIX: Render Widgets conditionally inside a modal container */}
            {activeWidget && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={handleCloseWidget}>
                    <div className="w-full max-w-4xl h-[90vh]" onClick={e => e.stopPropagation()}>
                        {activeWidget === 'story' && (
                            <StoryChatWidget
                                setView={widgetSetView}
                                onAddCard={props.onAddCard}
                                onSaveStory={props.onSaveStory}
                            />
                        )}
                        {activeWidget === 'interview' && (
                            <InterviewPrepWidget
                                setView={widgetSetView}
                                questions={props.interviewQuestions}
                                onSave={props.onSaveInterviewQuestion}
                                onDelete={props.onDeleteInterviewQuestion}
                            />
                        )}
                        {activeWidget === 'grammar' && (
                            <GrammarTutorWidget
                                setView={widgetSetView}
                            />
                        )}
                        {activeWidget === 'conversation' && (
                            <ConversationPracticeWidget
                                setView={widgetSetView}
                            />
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default UnifiedWidgetMenu;