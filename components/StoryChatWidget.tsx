import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Wand2Icon, XIcon, LoaderCircleIcon, CopyIcon, CheckCircleIcon, SpeakerWaveIcon, SendIcon, HistoryIcon, PlusIcon, ChevronLeftIcon, FileTextIcon } from './Icons';
import { GoogleGenAI, Chat } from '@google/genai';
import { getGrammarExplanation, cleanAIText } from '../services/geminiService';
import type { Message, ChatSession, Flashcard, ViewState } from '../types';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ConfirmDeleteButton from './ConfirmDeleteButton';
import WordAnalysisModal from './shared/WordAnalysisModal';
import StoryMessage from './story-chat/StoryMessage';
import AIMessage from './story-chat/AIMessage';

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_API_KEY! });

type StoryChatWidgetProps = {
    setView: (view: ViewState) => void;
    onAddCard: (card: Omit<Flashcard, 'id' | 'repetition' | 'interval' | 'easeFactor' | 'dueDate'>) => void;
    onSaveStory: (title: string, content: string) => void;
};

// --- Main Widget Component ---
const StoryChatWidget: React.FC<StoryChatWidgetProps> = ({ setView, onAddCard, onSaveStory }) => {
  const historyKey = `story-chat-history`;
  const [allSessions, setAllSessions] = useLocalStorage<ChatSession[]>(historyKey, []);
  
  const [internalView, setInternalView] = useState<'list' | 'new' | 'chat'>('list');
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [geminiChat, setGeminiChat] = useState<Chat | null>(null);
  
  const [vocabularyInput, setVocabularyInput] = useState('');
  const [theme, setTheme] = useState('Fantasy');
  const [currentMessage, setCurrentMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const [copyStatus, setCopyStatus] = useState<{ [key: number]: 'idle' | 'copied' }>({});
  const [saveStoryStatus, setSaveStoryStatus] = useState<{ [key: number]: 'idle' | 'saved' }>({});
  const [wordForAnalysis, setWordForAnalysis] = useState<string | null>(null);
  
  const [speechState, setSpeechState] = useState<{ isSpeaking: boolean; messageId: number | null; wordIndex: number; }>({ isSpeaking: false, messageId: null, wordIndex: -1 });
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const storyThemes = ['Fantasy', 'Science Fiction', 'Mystery', 'Adventure', 'Slice of Life', 'Humor'];

  useEffect(() => {
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    window.speechSynthesis.onvoiceschanged = loadVoices;
    loadVoices();
    return () => {
        window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [activeSession?.history]);

  useEffect(() => {
    if (allSessions.length > 0) setInternalView('list');
    else setInternalView('new');
  }, [allSessions]);
  
  const updateStoredSession = (session: ChatSession) => {
    setAllSessions(prev => {
      const index = prev.findIndex(s => s.id === session.id);
      if (index > -1) {
        const updated = [...prev];
        updated[index] = session;
        return updated;
      }
      return [...prev, session];
    });
  };

  const handleStartSession = async () => {
    if (!vocabularyInput.trim()) return;
    setIsLoading(true);
    const vocabArray = vocabularyInput.split(',').map(v => v.trim()).filter(Boolean);

    const newSession: ChatSession = {
      id: `chat_${Date.now()}`,
      title: `${theme}: ${vocabArray.join(', ').substring(0, 25)}...`,
      timestamp: Date.now(),
      history: [{ type: 'user', content: `Practice words: ${vocabularyInput}` }]
    };
    setActiveSession(newSession);

    try {
      const newGeminiChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: `You are an interactive AI English tutor. Your first task is to write a short, creative story (around 100-150 words) in the ${theme} genre that correctly uses these words. After you present the story, you MUST ask a follow-up question to engage the user, such as "Did you understand the story?" or "Would you like to practice these words with a few questions?". If the user agrees, create a simple quiz (e.g., fill-in-the-blank or multiple-choice questions) based on the story and the vocabulary. Always respond in a helpful and encouraging tone, ready to answer questions about the story, grammar, or vocabulary.`,
            temperature: 0.8,
        },
      });
      setGeminiChat(newGeminiChat);
      
      const prompt = `Please write a story using these words: "${vocabularyInput}".`;
      const response = await newGeminiChat.sendMessage({ message: prompt });
      const aiMessage: Message = { type: 'ai', content: cleanAIText(response.text.trim()), isStory: true, vocabulary: vocabArray };

      const finalSession = { ...newSession, history: [...newSession.history, aiMessage] };
      setActiveSession(finalSession);
      updateStoredSession(finalSession);
      
      setVocabularyInput('');
      setInternalView('chat');
    } catch (err) {
      console.error("Error starting chat session:", err);
      const errorMsg: Message = { type: 'ai', content: "Sorry, I couldn't start a session right now. Please try again." };
      setActiveSession(prev => prev ? ({ ...prev, history: [...prev.history, errorMsg]}) : null);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentMessage.trim() || !activeSession) return;
    
    const userMessage: Message = { type: 'user', content: currentMessage };
    const updatedHistory = [...activeSession.history, userMessage];
    const updatedSession = {...activeSession, history: updatedHistory };
    setActiveSession(updatedSession);
    
    const messageToSend = currentMessage;
    setCurrentMessage('');
    setIsLoading(true);

    try {
      let aiResponseText: string;
      if (messageToSend.toLowerCase().startsWith('/grammar ') && geminiChat) {
        const topic = messageToSend.substring(9).trim();
        if (topic) {
          aiResponseText = await getGrammarExplanation(topic);
        } else {
          aiResponseText = "Please provide a grammar topic after `/grammar`. For example: `/grammar Present Perfect vs Past Simple`";
        }
      } else if (geminiChat) {
        const response = await geminiChat.sendMessage({ message: messageToSend });
        aiResponseText = cleanAIText(response.text.trim());
      } else {
          throw new Error("Chat not initialized");
      }
      
      const aiMessage: Message = { type: 'ai', content: aiResponseText };
      const finalSession = { ...updatedSession, history: [...updatedSession.history, aiMessage]};
      setActiveSession(finalSession);
      updateStoredSession(finalSession);
    } catch (err) {
      console.error("Error sending message:", err);
      const errorMsg: Message = { type: 'ai', content: "I encountered an error. Please try asking again." };
      const finalSession = { ...updatedSession, history: [...updatedSession.history, errorMsg]};
      setActiveSession(finalSession);
      updateStoredSession(finalSession);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectSession = (session: ChatSession) => {
    const geminiHistory = session.history.slice(1).map(msg => ({
        role: msg.type === 'user' ? 'user' : 'model' as 'user' | 'model',
        parts: [{ text: msg.content }]
    }));

    const restoredChat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
            systemInstruction: `You are an interactive AI English tutor. Your first task is to write a short, creative story (around 100-150 words) that correctly uses these words. After you present the story, you MUST ask a follow-up question to engage the user. Always respond in a helpful and encouraging tone.`,
            temperature: 0.8,
        },
        history: geminiHistory
    });

    setGeminiChat(restoredChat);
    setActiveSession(session);
    setInternalView('chat');
  };

  const handleDeleteSession = (sessionId: string) => {
    setAllSessions(prev => prev.filter(s => s.id !== sessionId));
  };

  const handleCopy = useCallback((text: string, messageIndex: number) => {
    navigator.clipboard.writeText(text).then(() => {
        setCopyStatus(prev => ({ ...prev, [messageIndex]: 'copied' }));
        setTimeout(() => setCopyStatus(prev => ({ ...prev, [messageIndex]: 'idle' })), 2000);
    });
  }, []);
  
  const handleSaveStory = useCallback((story: Message, messageIndex: number) => {
    onSaveStory(`Story: ${story.vocabulary?.join(', ')}`, story.content);
    setSaveStoryStatus(prev => ({...prev, [messageIndex]: 'saved'}));
    setTimeout(() => setSaveStoryStatus(prev => ({...prev, [messageIndex]: 'idle'})), 2000);
  }, [onSaveStory]);
  
  const handleSpeak = useCallback((messageToSpeak: Message, messageId: number) => {
    if (speechState.isSpeaking && speechState.messageId === messageId) {
      window.speechSynthesis.cancel();
      setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
      return;
    }
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    
    const utterance = new SpeechSynthesisUtterance(messageToSpeak.content);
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

    const wordBoundaries: { start: number }[] = [];
    const regex = /\S+/g;
    let match;
    while ((match = regex.exec(messageToSpeak.content)) !== null) {
      wordBoundaries.push({ start: match.index });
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

    utterance.onend = () => setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
    utterance.onerror = (e) => {
      if (e.error !== 'interrupted') console.error("Speech synthesis error:", e.error);
      setSpeechState({ isSpeaking: false, messageId: null, wordIndex: -1 });
    };
    
    setSpeechState({ isSpeaking: true, messageId: messageId, wordIndex: -1 });
    window.speechSynthesis.speak(utterance);
  }, [speechState.isSpeaking, speechState.messageId, voices]);

  
  const handleAddCardFromStory = (cardData: any) => {
      onAddCard(cardData);
  };

  const renderHeader = () => {
      const titles = {
          'list': 'Chat History',
          'new': 'New Story Chat',
          'chat': activeSession?.title || 'Chat'
      };
      return (
        <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-[var(--color-border-primary)]">
            {(internalView === 'chat' || (internalView === 'new' && allSessions.length > 0)) && (
                <button onClick={() => setInternalView('list')} className="text-slate-400 hover:text-white mr-2 cursor-pointer">
                    <ChevronLeftIcon className="w-6 h-6"/>
                </button>
            )}
            <h3 className="flex-1 font-bold text-lg text-cyan-400 truncate pr-4">{titles[internalView]}</h3>
            <button onClick={() => setView({ name: 'dashboard' })} className="text-slate-400 hover:text-white cursor-pointer">
                <XIcon className="w-6 h-6" />
            </button>
        </div>
      );
  };
  
  const renderContent = () => {
    if (internalView === 'list') {
      return (
        <div className="flex-1 flex flex-col">
          <div className="p-4 flex-shrink-0">
             <button onClick={() => setInternalView('new')} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-700 text-slate-200 font-semibold rounded-md hover:bg-slate-600 transition-colors">
                 <PlusIcon className="w-5 h-5" /> New Chat
             </button>
          </div>
          <div className="overflow-y-auto p-4 pt-0 space-y-2">
            {[...allSessions].sort((a, b) => b.timestamp - a.timestamp).map(session => (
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
      );
    }

    if (internalView === 'new') {
        return (
            <div className="flex-1 p-4 flex flex-col justify-between">
                <div className="space-y-4 flex-grow">
                    <div>
                        <label htmlFor="vocab-input" className="text-sm font-medium text-slate-400">Vocabulary Words (comma-separated)</label>
                        <textarea
                            id="vocab-input" value={vocabularyInput} onChange={(e) => setVocabularyInput(e.target.value)}
                            placeholder="e.g., ephemeral, solace, luminous" rows={2}
                            className="w-full mt-1 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 transition placeholder:text-slate-500"
                        />
                    </div>
                     <div>
                        <label htmlFor="theme-select" className="text-sm font-medium text-slate-400">Story Genre</label>
                        <select id="theme-select" value={theme} onChange={e => setTheme(e.target.value)}
                             className="w-full mt-1 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-md px-3 py-2 focus:ring-blue-500 focus:border-blue-500 transition appearance-none">
                            {storyThemes.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                    </div>
                </div>
                <button onClick={handleStartSession} disabled={!vocabularyInput.trim() || isLoading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 font-semibold rounded-lg bg-slate-700 text-slate-200 transition-colors hover:bg-slate-600 disabled:bg-slate-800 disabled:cursor-not-allowed">
                    {isLoading ? <LoaderCircleIcon className="w-5 h-5 animate-spin"/> : <Wand2Icon className="w-5 h-5"/>}
                    <span>Generate Story & Practice</span>
                </button>
            </div>
        );
    }

    if (internalView === 'chat' && activeSession) {
      return (
        <>
            <div ref={chatContainerRef} className="flex-1 p-4 space-y-4 overflow-y-auto">
                {activeSession.history.map((msg, index) => (
                    <div key={index} className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.type === 'user' ? (
                        <div className="p-3 rounded-lg max-w-xs break-words bg-blue-600 text-white">
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                        </div>
                    ) : msg.isStory ? (
                         <StoryMessage
                            msg={msg}
                            messageId={index}
                            speechState={speechState}
                            onWordClick={setWordForAnalysis}
                            onListen={() => handleSpeak(msg, index)}
                            onSave={() => handleSaveStory(msg, index)}
                            onCopy={() => handleCopy(msg.content, index)}
                        />
                    ) : (
                        <AIMessage
                            message={msg}
                            messageId={index}
                            speechState={speechState}
                            onListen={() => handleSpeak(msg, index)}
                            onCopy={() => handleCopy(msg.content, index)}
                            copyStatus={copyStatus[index] || 'idle'}
                        />
                    )}
                    </div>
                ))}
                {isLoading && (
                <div className="flex justify-start">
                    <div className="bg-slate-700 p-3 rounded-lg">
                        <LoaderCircleIcon className="w-6 h-6 animate-spin text-cyan-400"/>
                    </div>
                </div>
                )}
            </div>
            <div className="flex-shrink-0 p-4 border-t border-[var(--color-border-primary)] bg-transparent">
                 <form onSubmit={handleSendMessage} className="flex items-center gap-3">
                    <input type="text" value={currentMessage} onChange={(e) => setCurrentMessage(e.target.value)}
                        placeholder="Ask a question or try /grammar..."
                        className="flex-grow w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-full px-4 py-2 focus:ring-blue-500 focus:border-blue-500 transition" />
                    <button type="submit" disabled={!currentMessage.trim() || isLoading}
                        className="flex-shrink-0 w-10 h-10 flex items-center justify-center rounded-full bg-slate-700 text-slate-200 transition-colors hover:bg-slate-600 disabled:bg-slate-800"
                        aria-label="Send message">
                        {isLoading ? <LoaderCircleIcon className="w-5 h-5 animate-spin"/> : <SendIcon className="w-5 h-5"/>}
                    </button>
                </form>
            </div>
        </>
      )
    }
    return null;
  }

  return (
    <>
      <div
        className="h-full flex flex-col bg-[var(--color-bg-tertiary)]"
      >
        {renderHeader()}
        {renderContent()}
      </div>

      {wordForAnalysis && (
        <WordAnalysisModal 
            word={wordForAnalysis}
            isWordInDeck={false}
            onAddCard={handleAddCardFromStory}
            onClose={() => setWordForAnalysis(null)}
        />
      )}
    </>
  );
};

export default StoryChatWidget;
