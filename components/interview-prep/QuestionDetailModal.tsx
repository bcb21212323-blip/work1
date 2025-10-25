import React, { useState } from 'react';
import type { InterviewQuestion } from '../../types';
import { rewriteAnswer, getAIInterviewAnswer } from '../../services/geminiService';
import { XIcon, SparklesIcon, LoaderCircleIcon } from '../Icons';
import ConfirmDeleteButton from '../ConfirmDeleteButton';

type QuestionDetailModalProps = {
    question: InterviewQuestion;
    onSave: (q: InterviewQuestion) => void;
    onDelete: (id: string) => void;
    onClose: () => void;
    isNew: boolean;
};

const QuestionDetailModal: React.FC<QuestionDetailModalProps> = ({ question, onSave, onDelete, onClose, isNew }) => {
    const [editedQuestion, setEditedQuestion] = useState(question.question);
    const [editedAnswer, setEditedAnswer] = useState(question.answer);
    const [aiSuggestion, setAiSuggestion] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSave = () => {
        if (!editedQuestion.trim()) {
            alert("Question cannot be empty.");
            return;
        }
        onSave({ ...question, question: editedQuestion, answer: editedAnswer });
        onClose();
    };

    const handleDelete = () => {
        onDelete(question.id);
        onClose();
    };
    
    const handleGenerateAnswer = async () => {
        if (!editedQuestion.trim()) return;
        setIsProcessing(true);
        try {
            const answer = await getAIInterviewAnswer(editedQuestion);
            setEditedAnswer(answer);
        } catch (error) {
            console.error(error);
            alert("Sorry, I couldn't generate an answer. Please try again.");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleRewrite = async (instruction: string) => {
        if (!editedAnswer.trim()) return;
        setIsProcessing(true);
        setAiSuggestion('');
        try {
            const suggestion = await rewriteAnswer(editedAnswer, instruction);
            setAiSuggestion(suggestion);
        } catch (error) {
            console.error(error);
            setAiSuggestion('Sorry, I couldn\'t generate a suggestion. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-[60]" onClick={onClose}>
            <div className="bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-[var(--color-border-primary)]">
                    <input
                        type="text"
                        value={editedQuestion}
                        onChange={e => setEditedQuestion(e.target.value)}
                        placeholder="Type your question here..."
                        className="w-full bg-transparent text-lg font-bold text-cyan-400 focus:outline-none focus:ring-0 border-none p-0"
                    />
                    <button onClick={onClose} className="text-slate-500 hover:text-white"><XIcon /></button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto">
                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="text-sm font-medium text-slate-400">Your Answer</label>
                            <button onClick={handleGenerateAnswer} disabled={isProcessing || !editedQuestion.trim()} className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 disabled:text-slate-500">
                                {isProcessing ? <LoaderCircleIcon className="w-4 h-4 animate-spin"/> : <SparklesIcon className="w-4 h-4"/>}
                                Generate with AI
                            </button>
                        </div>
                        <textarea
                            value={editedAnswer}
                            onChange={e => setEditedAnswer(e.target.value)}
                            rows={8}
                            placeholder="Type your answer here, or generate one with AI."
                            className="w-full bg-[var(--color-bg-tertiary)] border border-[var(--color-border-primary)] rounded-md p-2 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                    </div>

                    <div className="p-4 bg-[var(--color-bg-tertiary)] rounded-lg border border-[var(--color-border-primary)] space-y-3">
                        <h4 className="font-semibold text-teal-400 flex items-center gap-2"><SparklesIcon className="w-5 h-5"/> AI Assistant</h4>
                        <p className="text-xs text-slate-400">Refine your answer with a single click.</p>
                        <div className="flex flex-wrap gap-2">
                            <button onClick={() => handleRewrite('make it more concise and impactful')} disabled={isProcessing || !editedAnswer.trim()} className="px-3 py-1.5 text-xs bg-slate-700 rounded-md hover:bg-slate-600 disabled:bg-slate-600 flex items-center gap-2">Refine: Concise</button>
                            <button onClick={() => handleRewrite('use more advanced and professional vocabulary')} disabled={isProcessing || !editedAnswer.trim()} className="px-3 py-1.5 text-xs bg-slate-700 rounded-md hover:bg-slate-600 disabled:bg-slate-600 flex items-center gap-2">Refine: Advanced</button>
                            <button onClick={() => handleRewrite('include one or two relevant English idioms naturally')} disabled={isProcessing || !editedAnswer.trim()} className="px-3 py-1.5 text-xs bg-slate-700 rounded-md hover:bg-slate-600 disabled:bg-slate-600 flex items-center gap-2">Refine: Idiomatic</button>
                        </div>
                        {isProcessing && (
                            <div className="flex items-center gap-2 text-sm text-slate-400 pt-2">
                                <LoaderCircleIcon className="w-4 h-4 animate-spin"/>
                                Thinking...
                            </div>
                        )}
                        {aiSuggestion && (
                            <div className="pt-3 border-t border-[var(--color-border-secondary)]">
                                <p className="text-sm font-semibold text-slate-300 mb-2">Suggestion:</p>
                                <div className="p-3 bg-[var(--color-bg-primary)] rounded-md text-slate-300 text-sm whitespace-pre-wrap">{aiSuggestion}</div>
                                <div className="flex gap-2 mt-2">
                                    <button onClick={() => { setEditedAnswer(aiSuggestion); setAiSuggestion(''); }} className="px-2 py-1 text-xs bg-slate-700 rounded hover:bg-slate-600">Use this version</button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex-shrink-0 flex justify-between items-center p-4 border-t border-[var(--color-border-primary)]">
                     {!isNew && <ConfirmDeleteButton onConfirm={handleDelete} confirmText="Delete Question?" />}
                    <div className="flex gap-4 ml-auto">
                        <button onClick={onClose} className="px-4 py-2 bg-slate-700 text-slate-200 rounded-md hover:bg-slate-600">Cancel</button>
                        <button onClick={handleSave} className="px-4 py-2 bg-slate-700 text-slate-200 font-semibold rounded-md hover:bg-slate-600">Save</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuestionDetailModal;
