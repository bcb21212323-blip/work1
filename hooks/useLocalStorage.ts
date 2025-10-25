
import React, { useState, useEffect, Dispatch, SetStateAction, useCallback, useRef } from 'react';
import type { AppState, Deck } from '../types';

export function useLocalStorage<T,>(key: string, initialValue: T): [T, Dispatch<SetStateAction<T>>] {
  const [storedValue, setStoredValue] = useState<T>(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  const setValue = (value: T | ((val: T) => T)) => {
    try {
      const valueToStore = value instanceof Function ? value(storedValue) : value;
      setStoredValue(valueToStore);

      const stateToPersist = JSON.parse(JSON.stringify(valueToStore));

      if (stateToPersist && typeof stateToPersist === 'object') {
        const partialState = stateToPersist as Partial<AppState>;
        if (partialState.decks && Array.isArray(partialState.decks)) {
          partialState.decks.forEach((deck: Deck) => {
            deck.cards.forEach((card: any) => {
                delete card.audio
            });
          });
        }
        if (partialState.transcriptions && Array.isArray(partialState.transcriptions)) {
          partialState.transcriptions.forEach((t: any) => delete t.audio);
        }
      }
      
      window.localStorage.setItem(key, JSON.stringify(stateToPersist));
    } catch (error) {
      if (error instanceof DOMException && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
            console.warn("LocalStorage quota exceeded. Stripping images as a fallback to save critical state.");
            try {
                const valueToStore = value instanceof Function ? value(storedValue) : value;
                const stateToPersist = JSON.parse(JSON.stringify(valueToStore));
                
                if (stateToPersist && typeof stateToPersist === 'object') {
                    const partialState = stateToPersist as Partial<AppState>;
                    if (partialState.decks && Array.isArray(partialState.decks)) {
                        partialState.decks.forEach((deck: Deck) => {
                            deck.cards.forEach((card: any) => {
                                delete card.audio;
                                delete card.imageUrl;
                            });
                        });
                    }
                    if (partialState.transcriptions && Array.isArray(partialState.transcriptions)) {
                       partialState.transcriptions.forEach((t: any) => delete t.audio);
                    }
                }
                window.localStorage.setItem(key, JSON.stringify(stateToPersist));
            } catch (e) {
                console.error("CRITICAL: Failed to save to localStorage even after stripping all large fields.", e);
                alert("Your session data is too large to save. To prevent data loss, please consider clearing some old decks or texts.");
            }
      } else {
         console.error(error);
      }
    }
  };
  
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue) {
        setStoredValue(JSON.parse(e.newValue));
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [key]);

  return [storedValue, setValue];
}


export function useDraggable(
  storageKey: string,
  initialPosition: { x: number; y: number },
  constraints: { top: number, left: number, right: number, bottom: number },
  snapMode: 'corner-left' | 'corner-right' | 'side' | 'corner-all' = 'side'
) {
  const [position, setPosition] = useState(() => {
    try {
      const item = window.localStorage.getItem(storageKey);
      return item ? JSON.parse(item) : initialPosition;
    } catch (error) {
      return initialPosition;
    }
  });

  const [isDragging, setIsDragging] = useState(false);
  const [isSnapping, setIsSnapping] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const elementStartPos = useRef({ x: 0, y: 0 });
  const hasMoved = useRef(false);

  const handleDragStart = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    setIsDragging(true);
    hasMoved.current = false;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    dragStartPos.current = { x: clientX, y: clientY };
    elementStartPos.current = position;
  }, [position]);

  const handleDragMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDragging) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const deltaX = clientX - dragStartPos.current.x;
    const deltaY = clientY - dragStartPos.current.y;
    
    if (!hasMoved.current && (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5)) {
        hasMoved.current = true;
    }

    let newX = elementStartPos.current.x + deltaX;
    let newY = elementStartPos.current.y + deltaY;

    newX = Math.max(constraints.left, Math.min(newX, constraints.right));
    newY = Math.max(constraints.top, Math.min(newY, constraints.bottom));

    setPosition({ x: newX, y: newY });
  }, [isDragging, constraints]);

  const handleDragEnd = useCallback(() => {
    if (!isDragging) return;
    
    setIsDragging(false);
    setIsSnapping(true);
    const snapTimer = setTimeout(() => setIsSnapping(false), 300);

    setPosition(currentPos => {
      const screenWidth = window.innerWidth;
      const screenHeight = window.innerHeight;
      const buttonSize = 64;

      let finalX, finalY;

      if (snapMode === 'corner-all') {
        finalX = currentPos.x + buttonSize / 2 < screenWidth / 2 ? constraints.left : constraints.right;
        finalY = currentPos.y + buttonSize / 2 < screenHeight / 2 ? constraints.top : constraints.bottom;
      } else if (snapMode.startsWith('corner')) {
        finalX = snapMode === 'corner-left' ? constraints.left : constraints.right;
        finalY = currentPos.y + buttonSize / 2 < screenHeight / 2 ? constraints.top : constraints.bottom;
      } else { // 'side' mode
        if (currentPos.x + buttonSize / 2 < screenWidth / 2) {
          finalX = constraints.left;
        } else {
          finalX = constraints.right;
        }
        finalY = screenHeight / 2 - buttonSize / 2;
      }
      
      const finalPosition = { x: finalX, y: finalY };
      localStorage.setItem(storageKey, JSON.stringify(finalPosition));
      return finalPosition;
    });

    return () => clearTimeout(snapTimer);
  }, [isDragging, storageKey, constraints, snapMode]);
  
  const handleClickCapture = useCallback((e: React.MouseEvent) => {
      if (hasMoved.current) {
          e.stopPropagation();
          e.preventDefault();
      }
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', handleDragMove);
      window.addEventListener('touchend', handleDragEnd);
    }

    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);
  
  useEffect(() => {
      setPosition(currentPos => ({
          x: Math.max(constraints.left, Math.min(currentPos.x, constraints.right)),
          y: Math.max(constraints.top, Math.min(currentPos.y, constraints.bottom)),
      }))
  }, [constraints.right, constraints.bottom, constraints.left, constraints.top]);

  return {
    position,
    isDragging,
    isSnapping,
    handleDragStart,
    handleClickCapture,
  };
}


export function useDraggableAndResizable(
  storageKey: string,
  initialState: { width: number; height: number },
  constraints: { minWidth: number, minHeight: number }
) {
  const [size, setSize] = useState(() => {
    try {
      const item = window.localStorage.getItem(storageKey);
      return item ? JSON.parse(item) : { width: initialState.width, height: initialState.height };
    } catch {
      return { width: initialState.width, height: initialState.height };
    }
  });

  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, elementX: 0, elementY: 0, width: 0, height: 0 });

  const onDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = { 
      x: e.clientX, y: e.clientY, 
      elementX: position.x, elementY: position.y,
      width: size.width, height: size.height
    };
  }, [position, size]);
  
  const onResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    dragStartRef.current = { 
      x: e.clientX, y: e.clientY, 
      elementX: position.x, elementY: position.y,
      width: size.width, height: size.height
    };
  }, [position, size]);
  
  const onMouseMove = useCallback((e: MouseEvent) => {
    if (isDragging) {
      const deltaX = e.clientX - dragStartRef.current.x;
      const deltaY = e.clientY - dragStartRef.current.y;
      
      let newX = dragStartRef.current.elementX + deltaX;
      let newY = dragStartRef.current.elementY + deltaY;

      newX = Math.max(0, Math.min(newX, window.innerWidth - size.width));
      newY = Math.max(0, Math.min(newY, window.innerHeight - size.height));
      
      setPosition({ x: newX, y: newY });
    }
    if (isResizing) {
      const deltaX = e.clientX - dragStartRef.current.x;
      const deltaY = e.clientY - dragStartRef.current.y;

      let newWidth = dragStartRef.current.width + deltaX;
      let newHeight = dragStartRef.current.height + deltaY;

      newWidth = Math.max(constraints.minWidth, Math.min(newWidth, window.innerWidth - position.x));
      newHeight = Math.max(constraints.minHeight, Math.min(newHeight, window.innerHeight - position.y));

      setSize({ width: newWidth, height: newHeight });
    }
  }, [isDragging, isResizing, size, position, constraints]);

  const onMouseUp = useCallback(() => {
    if (isResizing) {
      setSize(currentSize => {
          localStorage.setItem(storageKey, JSON.stringify(currentSize));
          return currentSize;
      });
    }
    setIsDragging(false);
    setIsResizing(false);
  }, [isResizing, storageKey]);

  useEffect(() => {
    if (isDragging || isResizing) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isDragging, isResizing, onMouseMove, onMouseUp]);
  
  return { ...size, ...position, setPosition, onDragStart, onResizeStart };
}