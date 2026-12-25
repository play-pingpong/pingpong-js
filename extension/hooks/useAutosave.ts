import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';

/** A form that saves itself. Edits show at once and are stored when typing pauses, or when the form closes. */
export function useAutosave<T>(saved: T, save: (value: T) => Promise<unknown>): [T, (changes: Partial<T>) => void] {
  const [edited, setEdited] = useState<T | null>(null);
  const pending = useRef<{ value: T; timer: ReturnType<typeof setTimeout> } | null>(null);
  const latestSave = useRef(save);
  latestSave.current = save;

  const flush = async () => {
    if (!pending.current) return;
    const { value, timer } = pending.current;
    clearTimeout(timer);
    pending.current = null;
    try {
      await latestSave.current(value);
      // Changes made on another page show again, unless there is a newer edit here
      if (!pending.current) setEdited(null);
    } catch (error) {
      console.error('Failed to save:', error);
      toast.error('Your changes could not be saved');
    }
  };
  useEffect(() => {
    const save = () => void flush();
    window.addEventListener('pagehide', save);
    return () => {
      window.removeEventListener('pagehide', save);
      save();
    };
  }, []);

  const value = edited ?? saved;
  const change = (changes: Partial<T>) => {
    const next = { ...(pending.current?.value ?? value), ...changes };
    clearTimeout(pending.current?.timer);
    pending.current = { value: next, timer: setTimeout(flush, 400) };
    setEdited(next);
  };
  return [value, change];
}
