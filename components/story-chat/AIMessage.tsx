import React from 'react';
import type { Message } from '../../types';
import { LoaderCircleIcon, CopyIcon, SpeakerWaveIcon, CheckCircleIcon } from '../Icons';

type AIMessageProps = {
    message: Message;
    messageId: number;
    speechState: any;
    onListen: () => void;
    onCopy: () => void;
    copyStatus: 'idle' | 'copied';
};

const AIMessage: React.FC<AIMessageProps> = ({ message, messageId, speechState, onListen, onCopy, copyStatus }) => {
    const words = message.content.split(/(\s+)/);
    const isThisMessageSpeaking = speechState.isSpeaking && speechState.messageId === messageId;
    return (
        <div className="p-3 rounded-lg max-w-xs break-words bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)]">
            <p className="whitespace-pre-wrap select-none">
            {words.map((word, index) => {
              const isWord = index % 2 === 0;
              const currentWordRealIndex = index / 2;
              const isSpoken = isThisMessageSpeaking && isWord && currentWordRealIndex === speechState.wordIndex;
              return (
                <span key={index} className={isSpoken ? 'bg-cyan-400 text-slate-900 rounded' : ''}>
                  {word}
                </span>
              );
            })}
            </p>
            <div className="mt-2 flex items-center gap-3">
                 <button onClick={onCopy} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white">
                    {copyStatus === 'copied' ? <CheckCircleIcon className="w-4 h-4 text-green-400"/> : <CopyIcon className="w-4 h-4"/>}
                    {copyStatus === 'copied' ? 'Copied' : 'Copy'}
                </button>
                <button onClick={onListen} disabled={speechState.isSpeaking && speechState.messageId !== messageId} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white disabled:text-slate-500">
                    {isThisMessageSpeaking ? <LoaderCircleIcon className="w-4 h-4 animate-spin"/> : <SpeakerWaveIcon className="w-4 h-4"/>}
                    {isThisMessageSpeaking ? 'Listening...' : 'Listen'}
                </button>
            </div>
        </div>
    );
};

export default AIMessage;