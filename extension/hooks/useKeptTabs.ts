import { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData, encryptData } from '../utils/encryption';
import { useStored } from './useStored';

interface Kept { at: number; text: string; isEncrypted?: boolean }

const lockOf = (page: string): string => `page:${page}`;
const open = async ({ text, isEncrypted }: Kept, passphrase: string | null): Promise<string> => (isEncrypted ? decryptData(text, passphrase ?? '') : text);
const pack = async (text: string, passphrase: string | null): Promise<Omit<Kept, 'at'>> =>
  passphrase ? { text: await encryptData(text, passphrase), isEncrypted: true } : { text };
const without = <T,>(all: Record<string, T>, keys: string[]): Record<string, T> =>
  Object.fromEntries(Object.entries(all).filter(([key]) => !keys.includes(key)));

/**
 * Keeps `content` when PingPong closes. Every open page keeps its own, and `restore` gets what pages that closed left,
 * newest first. Like the history, it is encrypted when there is a passphrase, and waits until that is entered.
 */
export function useKeptTabs<T extends object>(content: T, restore: (left: T[]) => void) {
  const { isLoading, isPassphraseSet, currentPassphrase } = usePassphrase();
  const stored = useStored<Record<string, Kept>>('openTabs', {});
  const [page] = useState(uuidv4);
  const isLocked = isPassphraseSet && !currentPassphrase;
  const isWaiting = isLoading || stored.isLoading || isLocked;

  // Held until this page closes, which is how other pages see that it is open
  useEffect(() => void navigator.locks.request(lockOf(page), () => new Promise<never>(() => {})), [page]);

  const hasLooked = useRef(false);
  useEffect(() => {
    // Only when this page opens. It also waits for a moment when the passphrase changes.
    if (isWaiting || hasLooked.current) return;
    hasLooked.current = true;
    (async () => {
      const { held = [] } = await navigator.locks.query();
      const closed = Object.entries(stored.value)
        .filter(([id]) => id !== page && !held.some(({ name }) => name === lockOf(id)))
        .sort(([, a], [, b]) => b.at - a.at);
      const read = await Promise.all(closed.map(async ([id, kept]) => {
        try {
          return [{ id, content: JSON.parse(await open(kept, currentPassphrase)) as T }];
        } catch {
          return [];
        }
      }));
      // Another page that opens now can't take the same ones
      let taken: typeof read[number] = [];
      await stored.update((all) => {
        taken = read.flat().filter(({ id }) => all[id]);
        return without(all, taken.map(({ id }) => id));
      });
      if (taken.length) restore(taken.map((item) => item.content));
    })().catch((error) => console.error('Failed to open the tabs from last time:', error));
  }, [isWaiting]);

  const text = isLocked ? '{}' : JSON.stringify(content);
  const saved = useRef<string>('{}');
  const save = useCallback(async () => {
    const key = `${currentPassphrase ?? ''}\n${text}`;
    if (isLoading || saved.current === key) return;
    saved.current = key;
    const kept: Kept = { at: Date.now(), ...(await pack(text, currentPassphrase)) };
    await stored.update((all) => ({ ...without(all, [page]), ...(text !== '{}' && { [page]: kept }) }));
  }, [text, currentPassphrase, isLoading]);
  useEffect(() => {
    const run = () => void save().catch((error) => {
      saved.current = '';
      console.error('Failed to keep the open tabs:', error);
    });
    const timer = setTimeout(run, 300);
    window.addEventListener('pagehide', run);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', run);
    };
  }, [save]);

  /** Encrypts or decrypts what is kept, for when the passphrase changes */
  return async (from: string | null, to: string | null): Promise<void> => {
    const written = await Promise.all(Object.entries(stored.value).map(async ([id, kept]) =>
      [id, await open(kept, from).then(async (read) => ({ at: kept.at, ...(await pack(read, to)) }), () => kept)] as const));
    await stored.update((all) => ({ ...all, ...Object.fromEntries(written.filter(([id]) => all[id])) }));
  };
}
