import React, { useState } from 'react';
import type { ReadingText } from '../types';

type TextFormProps = {
  textToEdit?: ReadingText;
  onSave: (text: Omit<ReadingText, 'id'> | ReadingText) => void;
  onCancel: () => void;
};

const TextForm: React.FC<TextFormProps> = ({ textToEdit, onSave, onCancel }) => {
  const [title, setTitle] = useState(textToEdit?.title || '');
  const [content, setContent] = useState(textToEdit?.content || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Title and content cannot be empty.');
      return;
    }
    
    const textData = { title, content };

    if (textToEdit) {
      onSave({ ...textToEdit, ...textData });
    } else {
      onSave(textData);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 bg-slate-800/50 border border-slate-700 rounded-lg">
      <h2 className="text-2xl font-bold mb-6 text-slate-200">{textToEdit ? 'Edit Text' : 'Add New Text'}</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-400 mb-1">Title</label>
          <input
            type="text"
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 focus:ring-cyan-500 focus:border-cyan-500 transition"
            placeholder="e.g., The Little Prince - Chapter 1"
          />
        </div>
        
        <div>
          <label htmlFor="content" className="block text-sm font-medium text-slate-400 mb-1">Content</label>
          <textarea
            id="content"
            rows={15}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full bg-slate-900 border border-slate-600 rounded-md px-3 py-2 focus:ring-cyan-500 focus:border-cyan-500 transition font-serif"
            placeholder="Paste your article, story, or text here..."
          />
        </div>

        {error && <p className="text-red-400 text-sm">{error}</p>}

        <div className="flex justify-end gap-4 pt-4">
          <button type="button" onClick={onCancel} className="px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-500 transition-colors">Cancel</button>
          <button type="submit" className="px-4 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors">Save Text</button>
        </div>
      </form>
    </div>
  );
};

export default TextForm;