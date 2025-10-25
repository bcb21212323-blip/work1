import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type { InterviewQuestion, ViewState } from '../types';
import { BriefcaseIcon, XIcon, PlusIcon, SearchIcon, EditIcon } from './Icons';
import QuestionDetailModal from './interview-prep/QuestionDetailModal';

type InterviewPrepWidgetProps = {
    setView: (view: ViewState) => void;
    questions: InterviewQuestion[], 
    onSave: (q: InterviewQuestion) => void, 
    onDelete: (id: string) => void
}

// --- Main Widget ---
const InterviewPrepWidget: React.FC<InterviewPrepWidgetProps> = ({ setView, questions, onSave, onDelete }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedQuestion, setSelectedQuestion] = useState<InterviewQuestion | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    const filteredQuestions = useMemo(() => {
        return questions.filter(q => q.question.toLowerCase().includes(searchTerm.toLowerCase()));
    }, [questions, searchTerm]);

    const handleAddNew = () => {
        const newQ: InterviewQuestion = {
            id: `q_${Date.now()}`,
            question: '',
            answer: ''
        };
        setIsAdding(true);
        setSelectedQuestion(newQ);
    };
    
    const handleCloseModal = () => {
        setSelectedQuestion(null);
        setIsAdding(false);
    }
    
    return (
        <>
            <div
                className="h-full flex flex-col bg-[var(--color-bg-tertiary)]"
            >
                 <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-[var(--color-border-primary)]">
                    <h3 className="font-bold text-lg text-cyan-400">Interview Prep</h3>
                    <button onClick={() => setView({ name: 'dashboard' })} className="text-slate-400 hover:text-white cursor-pointer">
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>
                
                <div className="p-4 flex-shrink-0 space-y-3">
                     <div className="relative">
                        <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                        <input
                        type="text"
                        placeholder="Search questions..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-md pl-10 pr-4 py-2 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                    </div>
                     <button onClick={handleAddNew} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 text-slate-200 font-semibold rounded-md hover:bg-slate-600 transition-colors">
                        <PlusIcon className="w-5 h-5"/>
                        Add New Question
                     </button>
                </div>

                <div className="flex-1 p-4 pt-0 space-y-2 overflow-y-auto">
                    {filteredQuestions.length > 0 ? filteredQuestions.map(q => (
                        <div key={q.id} onClick={() => setSelectedQuestion(q)} className="p-3 bg-[var(--color-bg-secondary)] border border-[var(--color-border-primary)] rounded-lg hover:bg-[var(--color-bg-tertiary)] cursor-pointer transition-colors flex justify-between items-center">
                            <p className="text-slate-300">{q.question}</p>
                            <EditIcon className="w-4 h-4 text-slate-500"/>
                        </div>
                    )) : (
                         <div className="text-center text-slate-500 pt-10">
                            <p>No questions found.</p>
                        </div>
                    )}
                </div>
            </div>

            {selectedQuestion && (
                <QuestionDetailModal 
                    question={selectedQuestion}
                    onSave={onSave}
                    onDelete={onDelete}
                    onClose={handleCloseModal}
                    isNew={isAdding}
                />
            )}
        </>
    )
}

export default InterviewPrepWidget;
