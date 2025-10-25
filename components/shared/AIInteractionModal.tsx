import React from 'react';
import { LoaderCircleIcon, XIcon } from '../Icons';

type AIInteractionModalProps = {
    title: string;
    children: React.ReactNode;
    isLoading: boolean;
    onClose: () => void;
};

const AIInteractionModal: React.FC<AIInteractionModalProps> = ({ title, children, isLoading, onClose }) => {
    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-40" onClick={onClose}>
            <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-slate-700 flex-shrink-0">
                     <h2 className="text-2xl font-bold text-cyan-400">{title}</h2>
                     <button onClick={onClose} className="text-slate-500 hover:text-white"><XIcon /></button>
                </div>
                <div className="p-6 overflow-y-auto">
                    {isLoading ? (
                         <div className="flex justify-center items-center h-48"><LoaderCircleIcon className="w-12 h-12 animate-spin text-cyan-500" /></div>
                    ) : children}
                </div>
            </div>
        </div>
    )
}

export default AIInteractionModal;
