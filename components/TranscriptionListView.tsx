import React from 'react';
import type { Transcription, ViewState } from '../types';
import { PlusIcon, Music4Icon } from './Icons';
import ConfirmDeleteButton from './ConfirmDeleteButton';

type TranscriptionListViewProps = {
  transcriptions: Transcription[];
  setView: (view: ViewState) => void;
  onDelete: (id: string) => void;
};

const TranscriptionListView: React.FC<TranscriptionListViewProps> = ({ transcriptions, setView, onDelete }) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-300">My Transcriptions</h2>
        <div className="flex gap-4">
            <button
                onClick={() => setView({ name: 'dashboard' })}
                className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors"
                >
                Back to Dashboard
            </button>
            <button
                onClick={() => setView({ name: 'audio-transcription-edit' })}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors"
            >
                <PlusIcon className="w-5 h-5" />
                Transcribe New Audio
            </button>
        </div>
      </div>

      {transcriptions.length > 0 ? (
        <div className="bg-slate-800/50 border border-slate-700 rounded-lg overflow-hidden">
          <ul className="divide-y divide-slate-700">
            {transcriptions.map(item => (
              <li key={item.id} className="p-4 flex flex-wrap gap-2 justify-between items-center hover:bg-slate-800 transition-colors">
                <div onClick={() => setView({ name: 'audio-transcription-edit', transcription: item })} className="cursor-pointer flex-grow flex items-center gap-4 overflow-hidden">
                    <Music4Icon className="w-8 h-8 text-cyan-400 flex-shrink-0" />
                    <div className="overflow-hidden">
                        <h3 className="font-bold text-lg text-slate-100 truncate">{item.title}</h3>
                        <p className="text-sm text-slate-400 truncate">{item.data.transcript.substring(0, 100)}...</p>
                    </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <ConfirmDeleteButton onConfirm={() => onDelete(item.id)} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="text-center py-16 px-6 bg-slate-800/50 border border-dashed border-slate-700 rounded-lg">
          <h3 className="text-xl font-semibold text-slate-300">No saved transcriptions.</h3>
          <p className="text-slate-400 mt-2">Transcribe your first audio file to see it here.</p>
        </div>
      )}
    </div>
  );
};

export default TranscriptionListView;
