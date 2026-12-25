import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { Collection, CookieJar } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import type { Environment } from './useEnvironments';
import type { HistoryItem } from './useHistory';
import { Draft, ResponseData, isSameDraft, newDraft, shortUrl, toDraft, toRequest } from '../utils/draft';
import { addItem, allRequests, changeItems } from '../utils/project';
import { sendRequest } from '../utils/send';

export interface RequestTab {
  id: string;
  kind: 'request';
  draft: Draft;
  /** Name and content as saved, for requests that are in a collection */
  saved?: { name: string; draft: Draft };
  name?: string;
  collectionId?: string;
  requestId?: string;
  response: ResponseData | null;
  isSending: boolean;
  /** Shows the response as it was received, instead of formatted */
  isRaw?: boolean;
}
/** Screens that open once, and stay as they are while other tabs are used */
export type ScreenTab =
  | { id: string; kind: 'settings' | 'environments' }
  | { id: string; kind: 'collection' | 'runner'; collectionId: string }
  | { id: string; kind: 'compare'; items: [string, string] };
export type Tab = RequestTab | ScreenTab;
export type NewScreen = ScreenTab extends infer T ? (T extends ScreenTab ? Omit<T, 'id'> : never) : never;

interface Deps {
  requestDefaults: Draft['settings'];
  environments: Environment[];
  activeEnvironment: string;
  collections: Collection[];
  updateCollections: (change: (own: any[]) => any[]) => Promise<void>;
  addToHistory: (item: Omit<HistoryItem, 'id' | 'timestamp' | 'workspace'>) => Promise<void>;
  cookieJar: CookieJar;
  saveCookies: () => Promise<void>;
}

type Open = { tabs: Tab[]; activeId: string };

export const isDirty = (tab: Tab): boolean =>
  tab.kind === 'request' && !!tab.saved && (tab.name !== tab.saved.name || !isSameDraft(tab.draft, tab.saved.draft));
export const tabName = (tab: RequestTab): string => tab.name ?? (tab.draft.url ? shortUrl(tab.draft.url) : 'New request');

/** The open tabs. Each workspace has its own, and at least one. */
export function useTabs(workspace: string, deps: Deps) {
  const { requestDefaults, collections, updateCollections } = deps;
  const latest = useRef(deps);
  latest.current = deps;

  const blank = (): RequestTab => ({ id: uuidv4(), kind: 'request', draft: newDraft(latest.current.requestDefaults), response: null, isSending: false });
  const [first] = useState(blank);
  const [open, setOpen] = useState<Record<string, Open>>({});
  const { tabs, activeId } = open[workspace] ?? { tabs: [first], activeId: first.id };
  const activeTab = tabs.find(({ id }) => id === activeId) ?? tabs[0];

  const change = useCallback((edit: (current: Open) => Open) =>
    setOpen((all) => ({ ...all, [workspace]: edit(all[workspace] ?? { tabs: [first], activeId: first.id }) })), [workspace, first]);

  const updateTab = useCallback((id: string, edit: (tab: RequestTab) => Partial<RequestTab>) =>
    change((current) => ({ ...current, tabs: current.tabs.map((tab) => (tab.id === id && tab.kind === 'request' ? { ...tab, ...edit(tab) } : tab)) })), [change]);

  const selectTab = useCallback((id: string) => change((current) => ({ ...current, activeId: id })), [change]);

  /** Opens a request in a new tab, or in the active one if nothing was typed there yet */
  const openRequest = (content: Partial<RequestTab> = {}): RequestTab => {
    const tab: RequestTab = { ...blank(), ...content };
    change((current) => {
      const active = current.tabs.find(({ id }) => id === current.activeId);
      const isEmpty = active?.kind === 'request' && !active.requestId && !active.response && !active.draft.url && !active.isSending;
      return {
        tabs: isEmpty && content.draft ? current.tabs.map((item) => (item === active ? tab : item)) : [...current.tabs, tab],
        activeId: tab.id,
      };
    });
    return tab;
  };

  const openSaved = (collection: Collection, request: any, response: ResponseData | null = null) => {
    const existing = tabs.find((tab) => tab.kind === 'request' && tab.requestId === request.id);
    if (existing) {
      if (response) updateTab(existing.id, () => ({ response }));
      return selectTab(existing.id);
    }
    const draft = toDraft(request);
    openRequest({ draft, name: request.name, saved: { name: request.name, draft }, collectionId: collection.id, requestId: request.id, response });
  };

  const openScreen = (screen: NewScreen) => {
    const { kind, ...rest } = screen;
    const existing = tabs.find((tab) => tab.kind === kind && Object.entries(rest).every(([key, value]) => JSON.stringify((tab as any)[key]) === JSON.stringify(value)));
    if (existing) return selectTab(existing.id);
    const tab = { ...screen, id: uuidv4() } as Tab;
    change((current) => ({ tabs: [...current.tabs, tab], activeId: tab.id }));
  };

  const closeTabs = (ids: string[]) =>
    change((current) => {
      const left = current.tabs.filter(({ id }) => !ids.includes(id));
      const remaining = left.length ? left : [blank()];
      const index = current.tabs.findIndex(({ id }) => id === current.activeId);
      const isOpen = remaining.some(({ id }) => id === current.activeId);
      return { tabs: remaining, activeId: isOpen ? current.activeId : remaining[Math.min(index, remaining.length - 1)].id };
    });

  /** Sends what is in a tab and adds it to the history */
  const send = async (tab: RequestTab, environment = latest.current.activeEnvironment) => {
    if (!tab.draft.url.trim() || tab.isSending) return;
    updateTab(tab.id, () => ({ isSending: true }));
    const { environments, cookieJar, saveCookies, addToHistory } = latest.current;
    const request = toRequest(tab.draft);
    try {
      const response = await sendRequest(request, {
        collection: latest.current.collections.find(({ id }) => id === tab.collectionId),
        requestId: tab.requestId,
        environments,
        activeEnvironment: environment,
        cookieJar,
      });
      updateTab(tab.id, () => ({ response }));
      if (response.headers['set-cookie']) await saveCookies();
      if (!response.error && tab.draft.settings.autoSaveHistory) {
        await addToHistory({ environment, name: tab.name, collectionId: tab.collectionId, requestId: tab.requestId, request, response });
      }
    } catch (error) {
      console.error('Failed to save the request to the history:', error);
      toast.error('This request could not be added to the history');
    } finally {
      updateTab(tab.id, () => ({ isSending: false }));
    }
  };

  /** Shows a request from the history again, with the response it got */
  const openHistoryItem = (item: HistoryItem): RequestTab => {
    const collection = collections.find(({ id }) => id === item.collectionId);
    const request = collection && allRequests(collection).find(({ id }) => id === item.requestId);
    return openRequest({
      draft: toDraft(item.request),
      response: item.response,
      ...(request && { name: request.name, saved: { name: request.name, draft: toDraft(request) }, collectionId: collection.id, requestId: request.id }),
    });
  };

  /** Saves a tab to the request it came from, or as a new one in `target` */
  const saveTab = async (tab: RequestTab, target?: { collectionId: string; parentId: string; name: string }) => {
    const data = toRequest(tab.draft);
    if (target) {
      const request = { id: uuidv4(), type: 'request', name: target.name, ...data, createdAt: Date.now(), updatedAt: Date.now() };
      await updateCollections((own) => own.map((item) => (item.id === target.collectionId ? addItem(item, target.parentId, request) : item)));
      updateTab(tab.id, ({ draft }) => ({ name: target.name, saved: { name: target.name, draft: tab.draft }, draft, collectionId: target.collectionId, requestId: request.id }));
      return;
    }
    let isFound = false;
    const name = tabName(tab);
    await updateCollections((own) => own.map((item) => (item.id !== tab.collectionId ? item : changeItems(item, (entry) => {
      if (entry.id !== tab.requestId) return [entry];
      isFound = true;
      return [{ ...entry, ...data, name, updatedAt: Date.now() }];
    }))));
    if (!isFound) {
      updateTab(tab.id, () => ({ saved: undefined, collectionId: undefined, requestId: undefined }));
      throw new Error('This request was deleted from its collection. Save it again to choose a new place.');
    }
    updateTab(tab.id, () => ({ saved: { name, draft: tab.draft } }));
  };

  // A request that isn't being edited shows what is saved, whichever page changed it. Screens of a deleted collection close.
  useEffect(() => {
    if (!open[workspace]) return;
    const requests = new Map(collections.flatMap((collection) => allRequests(collection).map((request) => [request.id, request] as const)));
    const hasCollection = (id: string) => collections.some((collection) => collection.id === id);
    change((current) => {
      let isChanged = false;
      const next = current.tabs.flatMap((tab): Tab[] => {
        if (tab.kind === 'collection' || tab.kind === 'runner') {
          isChanged ||= !hasCollection(tab.collectionId);
          return hasCollection(tab.collectionId) ? [tab] : [];
        }
        const request = tab.kind === 'request' && tab.saved && requests.get(tab.requestId!);
        if (tab.kind !== 'request' || !request || !tab.saved) return [tab];
        const saved = { name: request.name, draft: toDraft(request) };
        if (saved.name === tab.saved.name && isSameDraft(saved.draft, tab.saved.draft)) return [tab];
        isChanged = true;
        return [isDirty(tab) ? { ...tab, saved } : { ...tab, saved, ...saved }];
      });
      if (!isChanged) return current;
      const remaining = next.length ? next : [blank()];
      return { tabs: remaining, activeId: remaining.some(({ id }) => id === current.activeId) ? current.activeId : remaining[0].id };
    });
  }, [collections]);

  // Settings are read after the first tab is made
  useEffect(() => {
    updateTab(first.id, ({ draft, requestId }) => (requestId || draft.url ? {} : { draft: { ...draft, settings: requestDefaults } }));
  }, [JSON.stringify(requestDefaults)]);

  return {
    tabs,
    activeTab,
    selectTab,
    updateTab,
    updateDraft: (id: string, changes: Partial<Draft>) => updateTab(id, ({ draft }) => ({ draft: { ...draft, ...changes } })),
    openRequest,
    openSaved,
    openHistoryItem,
    openScreen,
    closeTabs,
    moveTab: (id: string, before: string) =>
      change((current) => {
        const from = current.tabs.findIndex((tab) => tab.id === id);
        const to = current.tabs.findIndex((tab) => tab.id === before);
        if (from < 0 || to < 0) return current;
        const next = [...current.tabs];
        next.splice(to, 0, next.splice(from, 1)[0]);
        return { ...current, tabs: next };
      }),
    send,
    saveTab,
  };
}
