import { useCallback, useEffect, useState } from 'react';
import platformAPI from '../utils/platformAPI';

/**
 * A value in storage, up to date on every open page: the side panel and full tabs share the same data.
 * `update` gets what is stored now, not what is on screen, so pages don't overwrite each other's changes.
 */
export function useStored<T>(key: string, fallback: T) {
  const [state, setState] = useState<{ key: string; value: T } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    const show = (value: T | undefined) => isCurrent && setState({ key, value: value ?? fallback });
    platformAPI.storage.get(key).then((stored) => show(stored[key]), (error) => {
      console.error(`Failed to load ${key}:`, error);
      show(undefined);
    });
    const stop = platformAPI.storage.onChanged((changes) => changes[key] && show(changes[key].newValue), 'local');
    return () => {
      isCurrent = false;
      stop();
    };
  }, [key]);

  const update = useCallback(async (change: (value: T) => T): Promise<void> => {
    await navigator.locks.request(`stored:${key}`, async () => {
      const value = change((await platformAPI.storage.get(key))[key] ?? fallback);
      await platformAPI.storage.set({ [key]: value });
      setState({ key, value });
    });
  }, [key]);

  const isLoading = state?.key !== key;
  return { value: isLoading ? fallback : state.value, update, isLoading };
}
