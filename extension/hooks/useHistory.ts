import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { usePassphrase } from '../contexts/PassphraseContext';
import type { RequestData, ResponseData } from '../utils/draft';
import { decryptData, encryptData } from '../utils/encryption';
import { trimHistory, withoutLargeBody } from '../utils/history';
import platformAPI from '../utils/platformAPI';
import type { SentRequest } from '../utils/send';
import { belongsTo } from '../utils/workspace';
import { useStored } from './useStored';

export interface HistoryItem {
  id: string;
  timestamp: string;
  workspace?: string;
  /** Name of the environment it was sent with */
  environment?: string;
  name?: string;
  collectionId?: string;
  requestId?: string;
  request: RequestData;
  /** What was sent for it, without secret values. Older ones don't have it. */
  sent?: SentRequest;
  response: ResponseData;
}

type StoredItem = HistoryItem | (Omit<HistoryItem, 'request' | 'sent' | 'response'> & { encrypted: true; request: string; sent?: string; response: string });
const NONE: StoredItem[] = [];
const isEncrypted = (item: any): boolean => item.encrypted === true;

const decryptItem = async (item: any, passphrase: string): Promise<HistoryItem> => {
  const { encrypted: _, ...rest } = item;
  const read = async (text: string) => JSON.parse(await decryptData(text, passphrase));
  return { ...rest, request: await read(item.request), ...(item.sent && { sent: await read(item.sent) }), response: await read(item.response) };
};
const encryptItem = async ({ sent, ...item }: HistoryItem, passphrase: string): Promise<StoredItem> => ({
  ...item,
  encrypted: true,
  ...(sent && { sent: await encryptData(JSON.stringify(sent), passphrase) }),
  request: await encryptData(JSON.stringify(item.request), passphrase),
  response: await encryptData(JSON.stringify(item.response), passphrase),
});

/** The requests sent from a workspace, newest first */
export function useHistory(workspace: string, maxItems: number) {
  const { isPassphraseSet, currentPassphrase } = usePassphrase();
  const stored = useStored<StoredItem[]>('history', NONE);
  const own = useMemo(() => stored.value.filter(belongsTo(workspace)), [stored.value, workspace]);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    let isCurrent = true;
    Promise.all(own.map(async (item) => {
      if (!isEncrypted(item)) return [item as HistoryItem];
      return currentPassphrase ? decryptItem(item, currentPassphrase).then((read) => [read], () => []) : [];
    })).then((items) => isCurrent && setHistory(items.flat()));
    return () => {
      isCurrent = false;
    };
  }, [own, currentPassphrase]);

  return {
    history,
    /** Whether there is a history, also while it is locked or still loading */
    hasHistory: stored.isLoading || !!own.length,
    /** A passphrase is set but wasn't entered yet. Nothing is saved until it is, because it couldn't be encrypted. */
    isLocked: isPassphraseSet && !currentPassphrase,
    /** An item can say which workspace it was sent from, when that isn't the open one any more */
    addToHistory: async (item: Omit<HistoryItem, 'id' | 'timestamp'>) => {
      // Asked again, because another page can set a passphrase at any moment
      const { passphraseHash } = await platformAPI.storage.get('passphraseHash');
      if (passphraseHash && !currentPassphrase) {
        toast('Your history is locked, so this request isn\'t in it. Unlock it under History.', { id: 'history-locked' });
        return;
      }
      const added = { ...item, response: withoutLargeBody(item.response), id: uuidv4(), timestamp: new Date().toISOString(), workspace: item.workspace ?? workspace };
      const saved = currentPassphrase ? await encryptItem(added, currentPassphrase) : added;
      await stored.update((all) => {
        const kept = trimHistory([saved, ...all], maxItems);
        if (!kept.includes(saved)) throw new Error('This request is too large for the history');
        return kept;
      });
    },
    deleteFromHistory: (ids: string[]) => stored.update((all) => all.filter(({ id }) => !ids.includes(id))),
    clearHistory: () => stored.update((all) => all.filter((item) => !belongsTo(workspace)(item))),
    /** Encrypts or decrypts everything saved so far, in every workspace */
    reencryptHistory: async (from: string | null, to: string | null) => {
      const { history: saved = NONE } = (await platformAPI.storage.get('history')) as { history?: StoredItem[] };
      const read = await Promise.all(saved.map((item) => (isEncrypted(item) && from ? decryptItem(item, from).catch(() => item) : item)));
      const written = await Promise.all(read.map((item) => (to && !isEncrypted(item) ? encryptItem(item as HistoryItem, to) : item)));
      await stored.update((all) => trimHistory([...all.filter(({ id }) => !written.some((item) => item.id === id)), ...written], maxItems));
    },
  };
}
