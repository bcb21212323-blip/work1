import React, { useState, useCallback, useRef, useEffect } from 'react';
import { MessageSquareQuoteIcon, XIcon, LoaderCircleIcon, SendIcon, ChevronLeftIcon } from './Icons';
import { GoogleGenAI, Chat } from '@google/genai';
import type { ViewState } from '../types';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY! });

type Message = {
    type: 'user' | 'ai';
    content: string;
};

const scenarios = [
    {
        title: 'Coffee Shop',
        description: 'Practice ordering drinks and snacks.',
        emoji: '☕️',
        systemInstruction: "You are a friendly barista at a coffee shop. The user is a customer. Your goal is to help them practice ordering in English. Greet them, take their order, and handle the transaction. Keep your responses concise and natural. Gently correct any significant grammatical mistakes the user makes and suggest more natural phrasing if needed."
    },
    {
        title: 'Job Interview',
        description: 'Practice answering common interview questions.',
        emoji: '💼',
        systemInstruction: "You are a hiring manager conducting a job interview. The user is the candidate. Your goal is to help them practice their interview skills. Ask them common questions like 'Tell me about yourself' or 'What are your strengths?'. Provide constructive feedback on their answers, suggesting ways to be more clear, confident, or professional. Keep your responses encouraging."
    },
    {
        title: 'At the Restaurant',
        description: 'Practice booking a table and ordering food.',
        emoji: '🍝',
        systemInstruction: "You are a waiter at a mid-range restaurant. The user is a customer. Help them practice making a reservation, ordering food and drinks, and asking for the bill. Be polite and helpful. Gently correct any significant grammatical mistakes and suggest more natural ways of phrasing their requests."
    },
    {
        title: 'Asking for Directions',
        description: 'Practice asking for and understanding directions.',
        emoji: '🗺️',
        systemInstruction: "You are a helpful local person on a city street. The user is a tourist who is lost. Your goal is to help them practice asking for directions. Respond to their questions clearly and simply. After giving directions, ask a clarifying question to ensure they understood. Gently correct their English if they make a mistake."
    }
];

type ConversationPracticeWidgetProps = {
    setView: (view: ViewState) => void;
};


const ConversationPracticeWidget: React.FC<ConversationPracticeWidgetProps> = ({ setView }) => {
    const [internalView, setInternalView] = useState<'list' | 'chat'>('list');
    const [activeScenario, setActiveScenario] = useState<(typeof scenarios)[0] | null>(null);
    const [geminiChat, setGeminiChat] = useState<Chat | null>(null);
    const [history, setHistory] = useState<Message[]>([]);
    const [currentMessage, setCurrentMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const chatContainerRef = useRef<HTMLDivElement>(null);
    
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [history]);

    const handleStartScenario = (scenario: (typeof scenarios)[0]) => {
        setActiveScenario(scenario);
        setHistory([]);
        setIsLoading(true);
        setInternalView('chat');

        try {
            const newChat = ai.chats.create({
                model: 'gemini-2.5-flash',
                config: { systemInstruction: scenario.systemInstruction, temperature: 0.7 },
            });
            setGeminiChat(newChat);
            
            // Start the conversation
            newChat.sendMessage({ message: "Start the conversation." }).then(response => {
                setHistory([{ type: 'ai', content: response.text.trim() }]);
            }).finally(() => {
                 setIsLoading(false);
            });

        } catch (err) {
            console.error(err);
            setHistory([{ type: 'ai', content: "Sorry, I couldn't start this conversation. Please try again."}]);
            setIsLoading(false);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentMessage.trim() || !geminiChat) return;

        const userMessage: Message = { type: 'user', content: currentMessage };
        setHistory(prev => [...prev, userMessage]);
        
        const messageToSend = currentMessage;
        setCurrentMessage('');
        setIsLoading(true);

        try {
            const response = await geminiChat.sendMessage({ message: messageToSend });
            const aiMessage: Message = { type: 'ai', content: response.text.trim() };
            setHistory(prev => [...prev, aiMessage]);
        } catch (err) {
            console.error("Error sending message:", err);
            const errorMsg: Message = { type: 'ai', content: "I encountered an error. Please try asking again." };
            setHistory(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    const renderHeader = () => (
        <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-[var(--color-border-primary)]">
            <div className="flex items-center gap-2">
                {internalView === 'chat' && (
                     <button onClick={() => setInternalView('list')} className="text-slate-400 hover:text-white cursor-pointer">
                        <ChevronLeftIcon className="w-6 h-6"/>
                    </button>
                )}
                <h3 className="font-bold text-lg text-cyan-400">
                    {internalView === 'list' ? 'Conversation Practice' : activeScenario?.title}
                </h3>
            </div>
            <button onClick={() => setView({ name: 'dashboard' })} className="text-slate-400 hover:text-white cursor-pointer"><XIcon className="w-6 h-6" /></button>
        </div>
    );

    const renderContent = () => {
        if (internalView === 'list') {
            return (
                <div className="p-4 space-y-3 overflow-y-auto">
                    {scenarios.map(s => (
                        <button key={s.title} onClick={() => handleStartScenario(s)} className="w-full p-4 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg text-left flex items-center gap-4 hover:bg-[var(--color-bg-tertiary)] transition-colors">
                            <span className="text-3xl">{s.emoji}</span>
                            <div>
                                <p className="font-bold text-slate-200">{s.title}</p>
                                <p className="text-sm text-slate-400">{s.description}</p>
                            </div>
                        </button>
                    ))}
                </div>
            );
        }

        return (
            <>
                <div ref={chatContainerRef} className="flex-1 p-4 space-y-4 overflow-y-auto">
                    {history.map((msg, index) => (
                        <div key={index} className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}>
                            <div className={`p-3 rounded-lg max-w-xs sm:max-w-sm break-words ${msg.type === 'user' ? 'bg-indigo-600 text-white' : 'bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] text-slate-200'}`}>
                                <p className="whitespace-pre-wrap">{msg.content}</p>
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="bg-slate-700 p-3 rounded-lg"><LoaderCircleIcon className="w-6 h-6 animate-spin text-cyan-400"/></div>
                        </div>
                    )}
                </div>
                <div className="flex-shrink-0 p-4 border-t border-[var(--color-border-primary)] bg-transparent">
                    <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                        <input type="text" value={currentMessage} onChange={(e) => setCurrentMessage(e.target.value)}
                            placeholder="Type your response..."
                            className="flex-grow w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-full px-4 py-2 focus:ring-blue-500 focus:border-blue-500 transition" />
                        <button type="submit" disabled={!currentMessage.trim() || isLoading}
                            className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-slate-700 text-slate-200 transition-colors hover:bg-slate-600 disabled:bg-slate-800"
                            aria-label="Send message">
                            {isLoading ? <LoaderCircleIcon className="w-5 h-5 animate-spin"/> : <SendIcon className="w-5 h-5"/>}
                        </button>
                    </form>
                </div>
            </>
        );
    };

    return (
        <div
            className="h-full flex flex-col bg-[var(--color-bg-tertiary)]"
        >
            {renderHeader()}
            {renderContent()}
        </div>
    );
};

export default ConversationPracticeWidget;
