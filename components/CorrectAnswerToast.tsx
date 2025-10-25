import React from 'react';

type CorrectAnswerToastProps = {
  message: string;
};

const CorrectAnswerToast: React.FC<CorrectAnswerToastProps> = ({ message }) => {
  return (
    <div 
      className="fixed top-20 left-1/2 -translate-x-1/2 bg-gradient-to-br from-[var(--color-accent-gradient-from)] to-[var(--color-accent-gradient-to)] text-white text-xl font-bold px-8 py-4 rounded-full shadow-lg z-[100]
                 animate-in fade-in-0 slide-in-from-top-12 zoom-in-90 duration-500"
      style={{
        animationIterationCount: '1',
        animationFillMode: 'forwards',
        animationName: 'toast-in-out',
      }}
    >
      {message}
      <style>{`
        @keyframes toast-in-out {
          0% { transform: translate(-50%, -50px) scale(0.9); opacity: 0; }
          20% { transform: translate(-50%, 0) scale(1); opacity: 1; }
          80% { transform: translate(-50%, 0) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -50px) scale(0.9); opacity: 0; }
        }
      `}</style>
    </div>
  );
};

export default CorrectAnswerToast;