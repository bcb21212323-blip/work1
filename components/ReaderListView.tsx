
import React from 'react';
import type { ReadingText, ViewState, Deck } from '../types';
import { PlusIcon, EditIcon, BookOpenIcon, UploadCloudIcon, FileTextIcon } from './Icons';
import ConfirmDeleteButton from './ConfirmDeleteButton';

type ReaderListViewProps = {
  texts: ReadingText[];
  decks: Deck[];
  setView: (view: ViewState) => void;
  onDeleteText: (id: string) => void;
  onUploadText: (file: File) => void;
};

const ReaderListView: React.FC<ReaderListViewProps> = ({ texts, decks, setView, onDeleteText, onUploadText }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          onUploadText(file);
      }
      if(e.target) e.target.value = '';
  };
  
  const allCards = decks.flatMap(d => d.cards);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-300">My Reading Texts</h2>
        <div className="flex gap-4">
            <button
                onClick={() => setView({ name: 'dashboard' })}
                className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors"
                >
                Back to Dashboard
            </button>
            <div className="flex gap-2">
                 <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white font-semibold rounded-md hover:bg-purple-500 transition-colors"
                >
                    <UploadCloudIcon className="w-5 h-5" />
                    Upload File
                </button>
                <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept=".txt, text/plain" className="hidden" />
                <button
                    onClick={() => setView({ name: 'add-text' })}
                    className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors"
                >
                    <PlusIcon className="w-5 h-5" />
                    Add New Text
                </button>
            </div>
        </div>
      </div>

      {texts.length > 0 ? (
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
          <ul className="divide-y divide-slate-700">
            {texts.map(text => {
              const wordCount = allCards.filter(card => card.sourceTextId === text.id).length;
              return (
                <li key={text.id} className="p-4 flex flex-wrap gap-2 justify-between items-center hover:bg-slate-800 transition-colors">
                  <div className="max-w-xl">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="font-bold text-lg text-slate-100">{text.title}</h3>
                      {wordCount > 0 && (
                        <span className="flex items-center gap-1.5 text-xs bg-slate-700 text-teal-300 px-2 py-0.5 rounded-full">
                          <FileTextIcon className="w-3 h-3" />
                          {wordCount} {wordCount === 1 ? 'word' : 'words'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-400 truncate">{text.content.substring(0, 100)}...</p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button onClick={() => setView({ name: 'reader-view', textId: text.id })} className="flex items-center gap-2 px-3 py-2 text-sm bg-cyan-600 text-white rounded-md hover:bg-cyan-500 transition-colors">
                      <BookOpenIcon className="w-4 h-4"/> Read
                    </button>
                    <button onClick={() => setView({ name: 'edit-text', text })} className="p-2 text-slate-400 hover:text-cyan-400 transition-colors">
                      <EditIcon className="w-5 h-5" />
                    </button>
                    <ConfirmDeleteButton onConfirm={() => onDeleteText(text.id)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="text-center py-16 px-6 bg-slate-800/50 border border-dashed border-slate-700 rounded-lg">
          <h3 className="text-xl font-semibold text-slate-300">No texts yet.</h3>
          <p className="text-slate-400 mt-2">Add an article, story, or any text to start your interactive reading practice.</p>
        </div>
      )}
    </div>
  );
};

export default ReaderListView;
