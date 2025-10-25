import React, { useState, useRef, useEffect } from 'react';
import { transcribeAudioWithTimestamps } from '../services/geminiService';
import { UploadCloudIcon, LoaderCircleIcon, Music4Icon, TrashIcon } from './Icons';
import type { Transcription, TranscriptionData } from '../types';
import ConfirmDeleteButton from './ConfirmDeleteButton';

const MAX_FILE_SIZE_MB = 10;
const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

type Props = {
    transcriptionToEdit?: Transcription;
    onSave: (transcription: Transcription) => void;
    onDelete: (id: string) => void;
    onBack: () => void;
};

const AudioTranscriptionPlayer: React.FC<Props> = ({ transcriptionToEdit, onSave, onDelete, onBack }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcriptionData, setTranscriptionData] = useState<TranscriptionData | null>(transcriptionToEdit?.data || null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);
  const [isDragging, setIsDragging] = useState(false);
  const [title, setTitle] = useState(transcriptionToEdit?.title || '');
  const [isEdited, setIsEdited] = useState(transcriptionToEdit?.data?.isEdited || false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const transcriptEditableRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcriptionToEdit) {
        // Load audio from base64
        const byteCharacters = atob(transcriptionToEdit.audio);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: transcriptionToEdit.mimeType });
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
    }

    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [transcriptionToEdit]);

  useEffect(() => {
      if (!isEdited && currentWordIndex > -1) {
          wordRefs.current[currentWordIndex]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
  }, [currentWordIndex, isEdited]);

  const resetState = () => {
    setAudioFile(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setTranscriptionData(null);
    setError('');
    setCurrentWordIndex(-1);
    setIsLoading(false);
    setTitle('');
    setIsEdited(false);
  };

  const handleFileChange = (files: FileList | null) => {
    const file = files?.[0];
    if (file) {
      if (!file.type.startsWith('audio/')) {
        setError('Please upload a valid audio file (e.g., MP3, WAV, M4A).');
        return;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        setError(`File is too large. Maximum size is ${MAX_FILE_SIZE_MB}MB.`);
        return;
      }
      resetState();
      setAudioFile(file);
      setTitle(file.name.replace(/\.[^/.]+$/, ""));
      setAudioUrl(URL.createObjectURL(file));
      handleTranscribe(file);
    }
  };

  const handleDragEvents = (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
  }

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
      handleDragEvents(e);
      setIsDragging(true);
  }

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
      handleDragEvents(e);
      setIsDragging(false);
  }
  
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
      handleDragEvents(e);
      setIsDragging(false);
      handleFileChange(e.dataTransfer.files);
  }

  const handleTranscribe = async (file: File) => {
    if (!file) return;
    setIsLoading(true);
    setError('');
    setTranscriptionData(null);
    setCurrentWordIndex(-1);

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onloadend = async () => {
        try {
        const base64Audio = (reader.result as string).split(',')[1];
        const result = await transcribeAudioWithTimestamps(base64Audio, file.type);
        if (result.words && result.words.length > 0) {
            setTranscriptionData(result);
        } else {
            setError('Could not extract words from transcription. The audio might be silent or unsupported.');
        }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to transcribe audio. The audio might be too long or in an unsupported format.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    reader.onerror = () => {
        setError('Failed to read the audio file.');
        setIsLoading(false);
    }
  };

  const handleSave = () => {
    if (!title.trim()) {
        setError("Title cannot be empty.");
        return;
    }
    if ((!audioFile && !transcriptionToEdit) || !transcriptionData) {
        setError("No transcription data to save.");
        return;
    }

    const finalTranscriptText = transcriptEditableRef.current?.innerText || transcriptionData.transcript;
    const finalData = { ...transcriptionData, transcript: finalTranscriptText, isEdited };

    if (audioFile) { // New file
        const reader = new FileReader();
        reader.readAsDataURL(audioFile);
        reader.onloadend = () => {
            const base64Audio = (reader.result as string).split(',')[1];
            onSave({
                id: `transcription_${Date.now()}`,
                title,
                audio: base64Audio,
                mimeType: audioFile.type,
                data: finalData,
            });
        };
    } else if (transcriptionToEdit) { // Existing file
        onSave({
            ...transcriptionToEdit,
            title,
            data: finalData,
        });
    }
  };
  
  const handleDelete = () => {
      if(transcriptionToEdit) {
          onDelete(transcriptionToEdit.id);
          onBack();
      }
  };

  const handleTimeUpdate = () => {
    if (!audioRef.current || !transcriptionData || isEdited) return;
    const currentTime = audioRef.current.currentTime;
    const wordIndex = transcriptionData.words.findIndex(
      (word) => currentTime >= word.startTime && currentTime < word.endTime
    );
    if (wordIndex !== -1 && wordIndex !== currentWordIndex) {
      setCurrentWordIndex(wordIndex);
    }
  };
  
  const handleAudioEnd = () => setCurrentWordIndex(-1);
  

  return (
    <div className="max-w-4xl mx-auto p-6 bg-slate-800/50 border border-slate-700 rounded-lg space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-300">{transcriptionToEdit ? 'Edit Transcription' : 'New Transcription'}</h2>
        <button onClick={onBack} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">Back to List</button>
      </div>
      
      {!audioUrl && (
         <div 
            onDragEnter={handleDragEnter} onDragLeave={handleDragLeave} onDragOver={handleDragEvents} onDrop={handleDrop}
            className={`p-12 border-2 border-dashed rounded-lg text-center transition-colors ${isDragging ? 'border-cyan-400 bg-slate-800' : 'border-slate-600'}`}>
            <UploadCloudIcon className="w-12 h-12 mx-auto text-slate-500 mb-4" />
            <p className="text-slate-400">Drag & drop an audio file here</p>
            <p className="text-slate-500 text-sm">or</p>
            <input type="file" id="audio-upload" className="hidden" accept="audio/*" onChange={(e) => handleFileChange(e.target.files)} />
            <label htmlFor="audio-upload" className="cursor-pointer font-semibold text-cyan-400 hover:text-cyan-300">browse files</label>
            <p className="text-xs text-slate-600 mt-2">Max file size: {MAX_FILE_SIZE_MB}MB</p>
        </div>
      )}

      {error && <p className="text-red-400 p-3 bg-red-900/20 border border-red-500/30 rounded-md text-sm">{error}</p>}
      
      {audioUrl && (
        <div className="space-y-4">
          <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700">
            <label htmlFor="transcription-title" className="text-sm font-medium text-slate-400">Title</label>
            <input 
                id="transcription-title" type="text" value={title} onChange={e => setTitle(e.target.value)}
                className="w-full bg-transparent text-lg font-semibold text-slate-100 border-none p-1 -ml-1 focus:ring-1 focus:ring-cyan-500 rounded-md"
            />
          </div>
          <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700">
            <h3 className="text-lg font-semibold text-cyan-400 mb-2">Transcription</h3>
             {isLoading ? (
                <div className="flex items-center justify-center h-40 gap-3 text-slate-400">
                    <LoaderCircleIcon className="w-8 h-8 animate-spin"/> Transcribing audio...
                </div>
             ) : (
                <div 
                    ref={transcriptEditableRef}
                    onInput={() => setIsEdited(true)}
                    contentEditable
                    suppressContentEditableWarning
                    className="max-h-80 overflow-y-auto p-2 bg-slate-900 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                    {transcriptionData && !isEdited ? (
                         transcriptionData.words.map((word, index) => (
                            <span
                                key={index}
                                ref={el => { wordRefs.current[index] = el; }}
                                className={`transition-colors duration-150 rounded px-0.5 ${index === currentWordIndex ? 'bg-cyan-400/80 text-slate-900' : 'text-slate-300'}`}
                            >
                                {word.word}{' '}
                            </span>
                        ))
                    ) : (
                        <span>{transcriptionData?.transcript}</span>
                    )}
                </div>
             )}
          </div>
          
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
             <audio
                ref={audioRef}
                src={audioUrl}
                controls
                onTimeUpdate={handleTimeUpdate}
                onEnded={handleAudioEnd}
                className="w-full sm:w-auto flex-grow"
            />
             <div className="flex gap-2 w-full sm:w-auto">
                {transcriptionToEdit && <ConfirmDeleteButton onConfirm={handleDelete} />}
                <button onClick={handleSave} disabled={isLoading || !transcriptionData} className="w-full flex-grow px-4 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors disabled:bg-slate-600">
                    Save
                </button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AudioTranscriptionPlayer;