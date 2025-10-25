import React, { useState, useCallback, useRef, useEffect } from 'react';
import { BookMarkedIcon, XIcon, LoaderCircleIcon, SendIcon, SpeakerWaveIcon, SparklesIcon, HistoryIcon, ChevronLeftIcon, PlusIcon } from './Icons';
import { getGrammarExplanation } from '../services/geminiService';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ConfirmDeleteButton from './ConfirmDeleteButton';
import type { ViewState } from '../types';

type Message = {
  id: number;
  type: 'user' | 'ai';
  content: string;
};

type GrammarSession = {
    id: string;
    title: string;
    timestamp: number;
    history: Message[];
};

type SpeechState = {
  isSpeaking: boolean;
  messageId: number | null;
  wordIndex: number;
};

// --- AI Message Component with Highlighting ---
const AIMessage = ({ message, speechState, onSpeak }: { message: Message, speechState: SpeechState, onSpeak: (message: Message) => void }) => {
  const words = message.content.split(/(\s+)/); // Split by space, keeping spaces

  const isThisMessageSpeaking = speechState.isSpeaking && speechState.messageId === message.id;

  return (
    <div className="p-3 rounded-lg max-w-xs sm:max-w-sm break-words bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)]">
      <p className="whitespace-pre-wrap">
        {words.map((word, index) => {
          const isWord = index % 2 === 0; // Words are at even indices, spaces are at odd.
          const currentWordRealIndex = index / 2;
          const isSpoken = isThisMessageSpeaking && isWord && currentWordRealIndex === speechState.wordIndex;
          return (
            <span key={index} className={isSpoken ? 'bg-cyan-400 text-slate-900 rounded' : ''}>
              {word}
            </span>
          );
        })}
      </p>
      <div className="mt-3 pt-2 border-t border-slate-600/50 flex items-center justify-end">
        <button onClick={() => onSpeak(message)} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
          <SpeakerWaveIcon className="w-4 h-4" />
          {isThisMessageSpeaking ? 'Stop' : 'Listen'}
        </button>
      </div>
    </div>
  );
};


type GrammarTutorWidgetProps = {
    setView: (view: ViewState) => void;
};

// --- Main Widget Component ---
const GrammarTutorWidget: React.FC<GrammarTutorWidgetProps> = ({ setView }) => {
  const [sessions, setSessions] = useLocalStorage<GrammarSession[]>('grammar-tutor-sessions', []);
  const [internalView, setInternalView] = useState<'chat' | 'history'>('chat');
  const [activeSession, setActiveSession] = useState<GrammarSession | null>(null);

  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [speechState, setSpeechState] = useState<SpeechState>({ isSpeaking: false, messageId: null, wordIndex: -1 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  
  // Effect to load system voices for TTS
  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis.getVoices();
      if (availableVoices.length) {
          setVoices(availableVoices);
          window.speechSynthesis.onvoiceschanged = null; // Remove listener after voices are loaded
      }
    };
    // Voices can be loaded asynchronously.
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices(); // Also call it directly in case they are already loaded.
  }, []);
  
  // Auto-scroll chat to the bottom
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [activeSession?.history]);

  // Reset view when opening
  useEffect(() => {
    if (sessions.length > 0) setInternalView('history');
    else setInternalView('chat');
  }, [sessions]);

  const updateStoredSession = useCallback((session: GrammarSession) => {
    setSessions(prev => {
      const index = prev.findIndex(s => s.id === session.id);
      if (index > -1) {
        const updated = [...prev];
        updated[index] = session;
        return updated;
      }
      return [...prev, session];
    });
  }, [setSessions]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const messageContent = currentMessage.trim();
    if (!messageContent) return;
    
    let session = activeSession;
    if (!session) {
        session = {
            id: `grammar_${Date.now()}`,
            title: messageContent.substring(0, 30) + (messageContent.length > 30 ? '...' : ''),
            timestamp: Date.now(),
            history: []
        };
        setActiveSession(session);
    }

    const userMessage: Message = { id: Date.now(), type: 'user', content: messageContent };
    const updatedHistory = [...session.history, userMessage];
    const updatedSession = {...session, history: updatedHistory };
    setActiveSession(updatedSession);
    
    setCurrentMessage('');
    setIsLoading(true);

    try {
      const aiResponseText = await getGrammarExplanation(messageContent);
      const aiMessage: Message = { id: Date.now() + 1, type: 'ai', content: aiResponseText };
      
      const finalSession = { ...updatedSession, history: [...updatedSession.history, aiMessage] };
      setActiveSession(finalSession);
      updateStoredSession(finalSession);
    } catch (err) {
      console.error("Error getting grammar explanation:", err);
      const errorMsg: Message = { id: Date.now() + 1, type: 'ai', content: "I encountered an error. Please try asking again." };
      const finalSession = { ...updatedSession, history: [...updatedSession.history, errorMsg]};
      setActiveSession(finalSession);
      updateStoredSession(finalSession);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpeak = useCallback((messageToSpeak: Message) => {
    // If this message is already speaking, stop it.
    if (speechState.isSpeaking && speechState.messageId === messageToSpeak.id) {
      window.speechSynthesis.cancel();
      setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
      return;
    }
    
    // If another message is speaking, cancel it before starting the new one.
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }

    const utterance = new SpeechSynthesisUtterance(messageToSpeak.content);
    utteranceRef.current = utterance;
    
    // Voice selection logic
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

    // Word boundary detection for highlighting
    const wordBoundaries: { start: number }[] = [];
    const regex = /\S+/g; // Matches sequences of non-whitespace characters
    let match;
    while ((match = regex.exec(messageToSpeak.content)) !== null) {
      wordBoundaries.push({ start: match.index });
    }

    utterance.onboundary = (event) => {
      if (event.name === 'word') {
        // Find the index of the word that is being spoken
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
    
    utterance.onend = () => setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
    utterance.onerror = (e) => {
        if (e.error !== 'interrupted') console.error("Speech synthesis error:", e.error);
        setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
    };

    setSpeechState({ isSpeaking: true, messageId: messageToSpeak.id, wordIndex: -1 });
    window.speechSynthesis.speak(utterance);

  }, [speechState.isSpeaking, speechState.messageId, voices]);

  const handleNewChat = () => {
      setActiveSession(null);
      setInternalView('chat');
  };

  const handleSelectSession = (session: GrammarSession) => {
      setActiveSession(session);
      setInternalView('chat');
  };
  
  const handleDeleteSession = (sessionId: string) => {
      setSessions(prev => prev.filter(s => s.id !== sessionId));
  };


  const renderHeader = () => {
    return (
      <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-slate-900/50">
        <div className="flex items-center gap-2">
            {(internalView === 'chat' && sessions.length > 0) && (
                <button onClick={() => setInternalView('history')} className="text-slate-400 hover:text-white cursor-pointer">
                    <HistoryIcon className="w-6 h-6"/>
                </button>
            )}
             {internalView === 'history' && (
                <button onClick={() => setInternalView('chat')} className="text-slate-400 hover:text-white cursor-pointer">
                    <ChevronLeftIcon className="w-6 h-6"/>
                </button>
            )}
            <h3 className="font-bold text-lg text-cyan-400">Grammar Tutor</h3>
        </div>
        <button onClick={() => setView({ name: 'dashboard' })} className="text-slate-400 hover:text-white cursor-pointer">
          <XIcon className="w-6 h-6" />
        </button>
      </div>
    );
  };
  
  const renderContent = () => {
      if (internalView === 'history') {
          return (
             <div className="flex-1 flex flex-col">
                <div className="p-4 flex-shrink-0">
                    <button onClick={handleNewChat} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-700 text-slate-200 font-semibold rounded-md hover:bg-slate-600 transition-colors">
                        <PlusIcon className="w-5 h-5" /> New Chat
                    </button>
                </div>
                 <div className="overflow-y-auto p-4 pt-0 space-y-2">
                    {[...sessions].sort((a,b) => b.timestamp - a.timestamp).map(session => (
                    <div key={session.id} className="p-3 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg hover:bg-[var(--color-bg-tertiary)] transition-colors group flex justify-between items-center">
                        <div onClick={() => handleSelectSession(session)} className="flex-1 cursor-pointer min-w-0">
                        <p className="text-slate-300 font-semibold truncate">{session.title}</p>
                        <p className="text-xs text-slate-500">{new Date(session.timestamp).toLocaleString()}</p>
                        </div>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                            <ConfirmDeleteButton onConfirm={() => handleDeleteSession(session.id)} />
                        </div>
                    </div>
                    ))}
                </div>
             </div>
          )
      }

      // Chat View
      return (
        <>
          <div ref={chatContainerRef} className="flex-1 p-4 space-y-4 overflow-y-auto">
            {!activeSession?.history || activeSession.history.length === 0 ? (
                <div className="h-full flex flex-col justify-center items-center text-center text-slate-500">
                    <SparklesIcon className="w-12 h-12 mb-4"/>
                    <p className="font-semibold">Ask about any grammar topic!</p>
                    <p className="text-sm">e.g., "Present Perfect vs Past Simple"</p>
                </div>
            ) : (
                activeSession.history.map((msg) => (
                    <div key={msg.id} className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.type === 'user' ? (
                        <div className="p-3 rounded-lg max-w-xs sm:max-w-sm break-words bg-indigo-600 text-white">
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                    ) : (
                        <AIMessage message={msg} speechState={speechState} onSpeak={handleSpeak} />
                    )}
                    </div>
                ))
            )}
            {isLoading && (
            <div className="flex justify-start">
                <div className="bg-slate-700 p-3 rounded-lg">
                    <LoaderCircleIcon className="w-6 h-6 animate-spin text-cyan-400"/>
                </div>
            </div>
            )}
          </div>
          <div className="flex-shrink-0 p-4 border-t border-[var(--color-border-primary)]">
            <form onSubmit={handleSendMessage} className="flex items-center gap-3">
              <input type="text" value={currentMessage} onChange={(e) => setCurrentMessage(e.target.value)}
                placeholder="Ask a grammar question..."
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
  }

  return (
      <div className="h-full flex flex-col bg-[var(--color-bg-tertiary)]">
        {renderHeader()}
        {renderContent()}
      </div>
  );
};

export default GrammarTutorWidget;
