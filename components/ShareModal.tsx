import React, { useMemo, useState, useCallback } from 'react';
import type { Deck } from '../types';
import { XIcon, CopyIcon, CheckCircleIcon } from './Icons';

// The pako library is loaded from a script tag in index.html
declare const pako: any;

type ShareModalProps = {
  deck: Deck;
  onClose: () => void;
};

function uint8ArrayToBase64(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
}

const ShareModal: React.FC<ShareModalProps> = ({ deck, onClose }) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

  const shareableLink = useMemo(() => {
    try {
      // We only share the deck name and the cards, not the full deck object with ID etc.
      const dataToShare = { deckName: deck.name, deck: deck.cards };
      const jsonString = JSON.stringify(dataToShare);
      const compressed = pako.deflate(jsonString);
      const encodedData = uint8ArrayToBase64(compressed);
      return `${window.location.origin}${window.location.pathname}?deck=${encodedData}`;
    } catch (error) {
      console.error("Failed to generate shareable link:", error);
      return "Could not generate link.";
    }
  }, [deck]);

  const handleCopyLink = useCallback(() => {
    navigator.clipboard.writeText(shareableLink).then(() => {
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    });
  }, [shareableLink]);

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-lg p-6 relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-500 hover:text-white">
          <XIcon />
        </button>

        <h2 className="text-2xl font-bold text-cyan-400 mb-4">Share Your Deck</h2>
        <p className="text-slate-400 mb-6">Anyone with this link will be able to view and use a copy of your deck, "{deck.name}".</p>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={shareableLink}
            className="flex-grow bg-slate-900 border border-slate-600 rounded-md px-3 py-2 text-slate-300 overflow-x-auto"
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={handleCopyLink}
            className="flex-shrink-0 flex items-center justify-center gap-2 px-4 py-2 bg-teal-600 text-white font-semibold rounded-md hover:bg-teal-500 transition-colors w-full sm:w-auto"
          >
            {copyStatus === 'idle' ? (
              <><CopyIcon className="w-5 h-5" /> Copy</>
