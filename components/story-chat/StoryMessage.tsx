import React from 'react';
import type { Message } from '../../types';
import { CopyIcon, SpeakerWaveIcon, FileTextIcon } from '../Icons';

type StoryMessageProps = {
    msg: Message;
    messageId: number;
    speechState: any;
    onWordClick: (word: string) => void;
    onListen: () => void;
    onSave: () => void;
    onCopy: () => void;
};

const StoryMessage: React.FC<StoryMessageProps> = ({ msg, messageId, speechState, onWordClick, onListen, onSave, onCopy }) => {
    const renderContent = () => {
        const wordsAndSpaces = msg.content.split(/(\s+)/);
        const isThisMessageSpeaking = speechState.isSpeaking && speechState.messageId === messageId;

        return (
            <div className="whitespace-pre-wrap select-none">
                {wordsAndSpaces.map((part, index) => {
                    const cleanPart = part.trim().replace(/[.,!?;:"“'()]/g, '');
                    const isVocab = msg.vocabulary?.some(v => v.toLowerCase() === cleanPart.toLowerCase());
                    
                    const isWord = index % 2 === 0;
                    const currentWordRealIndex = index / 2;
                    const isSpoken = isThisMessageSpeaking && isWord && currentWordRealIndex === speechState.wordIndex;
                    
                    const highlightClass = isSpoken ? 'bg-cyan-400 text-slate-900 rounded' : '';
                    
                    if (isVocab && cleanPart) {
                        return (
                            <strong key={index} onClick={() => onWordClick(part)} className={`font-bold text-cyan-300 cursor-pointer hover:underline ${highlightClass}`}>
                                {part}
                            </strong>
                        );
                    }
                    return <span key={index} className={highlightClass}>{part}</span>;
                })}
            </div>
        );
    };

    return (
        <div className="p-3 rounded-lg max-w-sm break-words bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)]">
            {renderContent()}
            <div className="mt-3 pt-2 border-t border-slate-600/50 flex items-center justify-end gap-4">
                 <button onClick={onListen} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"><SpeakerWaveIcon className="w-4 h-4"/> Listen</button>
                 <button onClick={onCopy} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"><CopyIcon className="w-4 h-4"/> Copy</button>
                 <button onClick={onSave} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"><FileTextIcon className="w-4 h-4"/> Save to Reader</button>
            </div>
        </div>
    );
}

export default StoryMessage;