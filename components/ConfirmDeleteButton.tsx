import React, { useState, useEffect, useRef } from 'react';
import { TrashIcon } from './Icons';

type ConfirmDeleteButtonProps = {
  onConfirm: () => void;
  children?: React.ReactNode;
  className?: string;
  confirmText?: string;
};

const ConfirmDeleteButton: React.FC<ConfirmDeleteButtonProps> = ({ onConfirm, children, className, confirmText = 'Confirm?' }) => {
  const [isConfirming, setIsConfirming] = useState(false);
  const timerRef = useRef<number | null>(null);
  const componentRef = useRef<HTMLButtonElement>(null);

  const startConfirm = () => {
    setIsConfirming(true);
    timerRef.current = window.setTimeout(() => {
        setIsConfirming(false);
    }, 3000); // Reset after 3 seconds
  }
  
  const reset = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setIsConfirming(false);
  }

  const handleClick = () => {
    if (isConfirming) {
      reset();
      onConfirm();
    } else {
      startConfirm();
    }
  };

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
        if (componentRef.current && !componentRef.current.contains(event.target as Node)) {
            reset();
        }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => {
        if (timerRef.current) clearTimeout(timerRef.current);
        document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, []);

  const baseClasses = "p-2 transition-colors duration-200 rounded-md";
  const finalClassName = `${baseClasses} ${className || ''} ${isConfirming ? 'text-white bg-red-600 hover:bg-red-500' : 'text-slate-400 hover:text-red-500'}`;

  return (
    <button ref={componentRef} onClick={handleClick} className={finalClassName}>
      {isConfirming ? (
        <span className="px-2">{confirmText}</span>
      ) : (
        children || <TrashIcon className="w-5 h-5" />
      )}
    </button>
  );
};

export default ConfirmDeleteButton;