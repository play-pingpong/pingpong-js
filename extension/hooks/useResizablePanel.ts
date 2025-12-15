import { useState, useEffect, useCallback, useRef } from 'react';
import platformAPI from '../utils/platformAPI';

interface ResizablePanelOptions {
  storageKey: string;
  defaultWidth: number;
  minWidth: number;
  maxWidth: number;
}

/**
 * Custom hook for resizable panels with persistence
 * Handles resize logic, constraints, and storage
 */
export function useResizablePanel(options: ResizablePanelOptions) {
  const { storageKey, defaultWidth, minWidth, maxWidth } = options;
  
  const [width, setWidth] = useState(defaultWidth);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStartX = useRef<number>(0);
  const resizeStartWidth = useRef<number>(0);

  // Load width from storage on mount
  useEffect(() => {
    const loadWidth = async () => {
      try {
        const result = await platformAPI.storage.get(storageKey);
        const savedWidth = result[storageKey];
        if (savedWidth !== undefined && savedWidth >= minWidth && savedWidth <= maxWidth) {
          setWidth(savedWidth);
        }
      } catch (error) {
        console.error(`Failed to load ${storageKey}:`, error);
      }
    };
    loadWidth();
  }, [storageKey, minWidth, maxWidth]);

  // Save width to storage (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        await platformAPI.storage.set({ [storageKey]: width });
      } catch (error) {
        console.error(`Failed to save ${storageKey}:`, error);
      }
    }, 500); // Debounce by 500ms

    return () => clearTimeout(timeoutId);
  }, [width, storageKey]);

  // Start resize
  const startResize = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    resizeStartX.current = clientX;
    resizeStartWidth.current = width;
  }, [width]);

  // Handle resize move
  const handleResizeMove = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isResizing) return;

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const deltaX = clientX - resizeStartX.current;
    const remSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const deltaRem = deltaX / remSize;
    const newWidth = Math.max(minWidth, Math.min(maxWidth, resizeStartWidth.current + deltaRem));
    
    setWidth(newWidth);
  }, [isResizing, minWidth, maxWidth]);

  // Stop resize
  const stopResize = useCallback(() => {
    setIsResizing(false);
  }, []);

  // Attach mouse and touch event listeners
  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleResizeMove);
      window.addEventListener('mouseup', stopResize);
      window.addEventListener('touchmove', handleResizeMove);
      window.addEventListener('touchend', stopResize);
      return () => {
        window.removeEventListener('mousemove', handleResizeMove);
        window.removeEventListener('mouseup', stopResize);
        window.removeEventListener('touchmove', handleResizeMove);
        window.removeEventListener('touchend', stopResize);
      };
    }
  }, [isResizing, handleResizeMove, stopResize]);

  return {
    width,
    isResizing,
    startResize,
    setWidth,
  };
}
