import React, { useMemo } from 'react';

type InteractiveTextProps = {
    content: string;
    onWordClick: (word: string) => void;
    spokenWordIndex?: number;
};

const InteractiveText: React.FC<InteractiveTextProps> = ({ content, onWordClick, spokenWordIndex }) => {
    const wordsAndSpaces = useMemo(() => {
        return content.split(/(\s+)/);
    }, [content]);

    // This maps the index from the split array (which includes spaces) to an index of only words.
    const wordIndexMap = useMemo(() => {
        let wordIdx = 0;
        return wordsAndSpaces.map((part) => (part.trim() ? wordIdx++ : -1));
    }, [wordsAndSpaces]);

    return (
        <div className="text-lg/relaxed font-serif text-slate-300 whitespace-pre-wrap select-none">
            {wordsAndSpaces.map((part, index) => {
                const cleanedWord = part.replace(/[.,!?;:"“'()]/g, '');
                
                const isSpoken = wordIndexMap[index] === spokenWordIndex;
                const highlightClass = isSpoken ? 'bg-cyan-400 text-slate-900 rounded transition-colors duration-100' : '';

                if (cleanedWord.trim()) {
                    return (
                        <span
                            key={index}
                            onClick={() => onWordClick(cleanedWord)}
                            className={`cursor-pointer hover:bg-cyan-500/20 rounded-sm transition-colors ${highlightClass}`}
                        >
                            {part}
                        </span>
                    );
                }
                
                return <span key={index} className={highlightClass}>{part}</span>;
            })}
        </div>
    );
};

export default InteractiveText;