import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import type { Collection, CookieJar } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import type { Environment } from './useEnvironments';
import type { HistoryItem } from './useHistory';
import { useKeptTabs } from './useKeptTabs';
import { moveFiles } from '../utils/files';
import { Draft, ResponseData, isSameDraft, newDraft, shortUrl, toDraft, toRequest } from '../utils/draft';
import { addItem, allFolders, allRequests, changeItems, withFileParts } from '../utils/project';
import type { Run } from '../utils/runs';
import { describeSent, sendRequest } from '../utils/send';
import { withValues, type SavedValue } from '../utils/variables';
import type { Workspace } from '../utils/workspace';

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
  /** When it was sent, in milliseconds since 1970 */
  sentAt?: number;
  /** The part of the request that is shown. Null shows none. */
  section?: string | null;
  /** Shows the response as it was received, instead of formatted */
  isRaw?: boolean;
}
/** Screens that open once, and stay as they are while other tabs are used */
export type ScreenTab =
  | { id: string; kind: 'settings' }
  // `show` asks to see something on the screen, each time it is given
  | { id: string; kind: 'environments'; show?: { search: string } }
  /** The settings of a collection, or of a folder in it */
  | { id: string; kind: 'collection'; collectionId: string; folderId?: string; show?: { section: 'overview' | 'variables' } }
  | { id: string; kind: 'runner'; collectionId: string; run?: Run; show?: { suite?: string; past?: string } }
  /** Two responses from the history, or one request from it. There is one tab of each, and it shows what was opened last. */
  | { id: string; kind: 'compare'; items: [string, string] }
  | { id: string; kind: 'past'; item: string; title: string };
export type Tab = RequestTab | ScreenTab;
export type NewScreen = ScreenTab extends infer T ? (T extends ScreenTab ? Omit<T, 'id'> : never) : never;

interface Deps {
  workspaces: Workspace[];
  isLoading: boolean;
  requestDefaults: Draft['settings'];
  environments: Environment[];
  activeEnvironment: string;
  updateEnvironment: (name: string, change: (environment: Environment) => Environment) => Promise<void>;
  collections: Collection[];
  updateCollections: (change: (own: any[]) => any[]) => Promise<void>;
  addToHistory: (item: Omit<HistoryItem, 'id' | 'timestamp'>) => Promise<void>;
  cookieJar: CookieJar;
  saveCookies: () => Promise<void>;
}

type Open = { tabs: Tab[]; activeId: string };

export const isDirty = (tab: Tab): boolean =>
  tab.kind === 'request' && !!tab.saved && (tab.name !== tab.saved.name || !isSameDraft(tab.draft, tab.saved.draft));
/** Nothing was typed in it yet */
export const isBlank = (tab: Tab): boolean =>
  tab.kind === 'request' && !tab.requestId && !tab.response && !tab.isSending && isSameDraft(tab.draft, newDraft(tab.draft.settings));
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

  // Those of a deleted workspace are gone too
  const all = Object.entries(open).filter(([id]) => deps.workspaces.some((item) => item.id === id));
  const [restored, setRestored] = useState(0);
  const reencryptTabs = useKeptTabs<Record<string, Open>>(
    Object.fromEntries(all.flatMap(([id, current]) => {
      const kept = current.tabs.flatMap((tab): Tab[] =>
        tab.kind === 'request' ? (isBlank(tab) ? [] : [{ ...tab, response: null, isSending: false }]) : tab.kind === 'runner' && tab.run ? [{ ...tab, show: undefined }] : []);
      return kept.length ? [[id, { ...current, tabs: kept }]] : [];
    })),
    (left) => {
      setOpen((all) => {
        const next = { ...all };
        // An older version can have left drafts without everything that is in one now
        const complete = (tab: Tab): Tab => tab.kind !== 'request' ? tab : {
          ...tab, draft: { ...newDraft(), ...tab.draft }, ...(tab.saved && { saved: { ...tab.saved, draft: { ...newDraft(), ...tab.saved.draft } } }),
        };
        for (const [id, { tabs, activeId }] of left.flatMap(Object.entries<Open>).map(([id, item]) => [id, { ...item, tabs: item.tabs.map(complete) }] as const)) {
          const here = next[id]?.tabs.every(isBlank) ? [] : next[id]?.tabs ?? [];
          const merged = [...tabs.filter((tab) => !here.some((item) => item.id === tab.id)), ...here];
          const active = here.length ? next[id].activeId : activeId;
          next[id] = { tabs: merged, activeId: merged.some((tab) => tab.id === active) ? active : merged[0].id };
        }
        return next;
      });
      setRestored((count) => count + 1);
    }
  );

  const updateTab = useCallback((id: string, edit: (tab: RequestTab) => Partial<RequestTab>) =>
    change((current) => ({ ...current, tabs: current.tabs.map((tab) => (tab.id === id && tab.kind === 'request' ? { ...tab, ...edit(tab) } : tab)) })), [change]);

  const selectTab = useCallback((id: string) => change((current) => ({ ...current, activeId: id })), [change]);

  /** Opens a request in a new tab, or in the active one if nothing was typed there yet */
  const openRequest = (content: Partial<RequestTab> = {}): RequestTab => {
    const tab: RequestTab = { ...blank(), ...content };
    change((current) => {
      const active = current.tabs.find(({ id }) => id === current.activeId);
      // One that came from another page can be here already
      const others = current.tabs.filter(({ id }) => id !== tab.id);
      return {
        tabs: active && isBlank(active) && content.draft ? others.map((item) => (item === active ? tab : item)) : [...others, tab],
        activeId: tab.id,
      };
    });
    return tab;
  };

  const openSaved = (collection: Collection, request: any, response: ResponseData | null = null): RequestTab => {
    const existing = tabs.find((tab): tab is RequestTab => tab.kind === 'request' && tab.requestId === request.id);
    if (existing) {
      if (response) updateTab(existing.id, () => ({ response }));
      selectTab(existing.id);
      return existing;
    }
    const draft = toDraft(request);
    return openRequest({ draft, name: request.name, saved: { name: request.name, draft }, collectionId: collection.id, requestId: request.id, response });
  };

  const openScreen = (screen: NewScreen) => {
    // There is one of each screen for each collection and folder
    const placeIn = ({ collectionId, folderId }: any) => JSON.stringify([collectionId, folderId]);
    const existing = tabs.find((tab) => tab.kind === screen.kind && placeIn(tab) === placeIn(screen));
    if (existing) return change((current) => ({ tabs: current.tabs.map((tab) => (tab.id === existing.id ? { ...tab, ...screen } as Tab : tab)), activeId: existing.id }));
    const tab = { ...screen, id: uuidv4() } as Tab;
    change((current) => ({ tabs: [...current.tabs, tab], activeId: tab.id }));
  };

  const closeTabs = (ids: string[]) => {
    ids.forEach(cancel);
    change((current) => {
      const left = current.tabs.filter(({ id }) => !ids.includes(id));
      const remaining = left.length ? left : [blank()];
      const index = current.tabs.findIndex(({ id }) => id === current.activeId);
      const isOpen = remaining.some(({ id }) => id === current.activeId);
      return { tabs: remaining, activeId: isOpen ? current.activeId : remaining[Math.min(index, remaining.length - 1)].id };
    });
  };

  // Values that requests saved, by collection and environment, so a token of one server never goes to another
  const saved = useRef<Record<string, Record<string, SavedValue>>>({});
  const [, showSaved] = useState(0);
  const placeOf = (collectionId: string | undefined, environment = latest.current.activeEnvironment) => {
    const collection = latest.current.collections.find(({ id }) => id === collectionId);
    const inUse = collection?.environment || environment;
    const key = JSON.stringify([collectionId, inUse]);
    return { collection, inUse, key, saved: saved.current[key] ?? {} };
  };
  /** `place` is the key of a collection and an environment, from `placeOf` */
  const saveValues = (key: string, by: string, values: Record<string, unknown>) => {
    const at = Date.now();
    saved.current[key] = { ...saved.current[key], ...Object.fromEntries(Object.entries(values).map(([name, value]) => [name, { value, by, at }])) };
    showSaved((count) => count + 1);
  };
  const forgetValue = (collectionId: string | undefined, name: string) => {
    const { key } = placeOf(collectionId);
    const { [name]: _forgotten, ...rest } = saved.current[key] ?? {};
    saved.current[key] = rest;
    showSaved((count) => count + 1);
  };
  /** Keeps values in the environment that is in use, also after PingPong closes */
  const keepInEnvironment = async (collectionId: string | undefined, values: Record<string, unknown>, { environment, isSecret, updateEnvironment = latest.current.updateEnvironment }: { environment?: string; isSecret?: boolean; updateEnvironment?: Deps['updateEnvironment'] } = {}) => {
    const { inUse } = placeOf(collectionId, environment);
    if (Object.keys(values).length) await updateEnvironment(inUse, (current) => withValues(current, values, isSecret));
  };

  type Sent = Pick<RequestTab, 'id' | 'name' | 'collectionId' | 'requestId' | 'draft'>;
  const sending = useRef(new Map<string, AbortController>());
  const cancel = (id: string) => sending.current.get(id)?.abort();

  /** Sends a request, saves its values and adds it to the history. Gives null when it was cancelled. */
  const deliver = async ({ id, name, collectionId, requestId, draft }: Sent, environment: string, { given = {}, onResponse }: { given?: Record<string, unknown>; onResponse?: (response: ResponseData) => void } = {}): Promise<ResponseData | null> => {
    // Another workspace can be open when the response arrives. What it brings belongs in this one.
    const { environments, cookieJar, saveCookies, updateEnvironment } = latest.current;
    const { collection, key: place, saved: values } = placeOf(collectionId, environment);
    const request = toRequest(draft);
    const controller = new AbortController();
    sending.current.set(id, controller);
    const options = {
      collection, requestId, environments, cookieJar,
      activeEnvironment: environment,
      saved: { ...Object.fromEntries(Object.entries(values).map(([key, { value }]) => [key, value])), ...given },
      filesOf: requestId ?? id,
    };
    const sent = await sendRequest(request, { ...options, signal: controller.signal }).finally(() => sending.current.delete(id));
    if (!sent) return null;
    const { response, forEnvironment } = sent;
    onResponse?.(response);
    const isKept = ([key]: [string, unknown]) => forEnvironment.includes(key);
    saveValues(place, name ?? shortUrl(request.url), Object.fromEntries(Object.entries(sent.saved).filter((entry) => !isKept(entry))));
    try {
      await keepInEnvironment(collectionId, Object.fromEntries(Object.entries(sent.saved).filter(isKept)), { environment, isSecret: true, updateEnvironment });
      if (response.headers['set-cookie']) await saveCookies();
      if (!response.error && draft.settings.autoSaveHistory) {
        const described = await describeSent(request, options).catch(() => undefined);
        // The one of now, because a passphrase can have been set since this was sent
        await latest.current.addToHistory({ workspace, environment, name, collectionId, requestId, request, ...(described && { sent: described }), response });
      }
    } catch (error) {
      console.error('Failed to save the request to the history:', error);
      toast.error('This request could not be added to the history');
    }
    return response;
  };

  /** Sends what is in a tab. `given` are values that were typed just now, and may not be in the environment yet. */
  const send = async (tab: RequestTab, environment = latest.current.activeEnvironment, given?: Record<string, unknown>) => {
    if (!tab.draft.url.trim() || sending.current.has(tab.id)) return;
    updateTab(tab.id, () => ({ isSending: true, sentAt: Date.now() }));
    try {
      await deliver(tab, environment, { given, onResponse: (response) => updateTab(tab.id, () => ({ response, isSending: false })) });
    } finally {
      updateTab(tab.id, () => ({ isSending: false }));
    }
  };

  /** The saved request that gives a variable its value */
  const saverOf = (tab: RequestTab, name: string): any => {
    const { collection } = placeOf(tab.collectionId);
    return collection && allRequests(collection).find((request) => request.id !== tab.requestId && withFileParts(request).actions.some(({ variable, disabled }: any) => !disabled && variable.name === name));
  };
  /** Sends a saved request for the values it saves. When it doesn't work it opens, to show why. */
  const sendSaved = async (collectionId: string | undefined, request: any, { as = request.id, after = '' }: { as?: string; after?: string } = {}): Promise<boolean> => {
    const response = await deliver({ id: as, name: request.name, collectionId, requestId: request.id, draft: toDraft(request) }, latest.current.activeEnvironment);
    if (!response) return false;
    if (!response.error && !response.assertions?.some(({ passed }) => !passed)) return true;
    toast.error(`${request.name} didn't work${after}`);
    openSaved(placeOf(collectionId).collection!, request, response);
    return false;
  };
  /** Sends another request for a value it saves, and then the one in the tab */
  const sendAfter = async (tab: RequestTab, request: any) => {
    updateTab(tab.id, () => ({ isSending: true, sentAt: Date.now() }));
    const isDone = await sendSaved(tab.collectionId, request, { as: tab.id, after: `, so ${tabName(tab)} wasn't sent` }).finally(() => updateTab(tab.id, () => ({ isSending: false })));
    if (isDone) await send(tab);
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
      moveFiles(tab.id, request.id);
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
    if (deps.isLoading || !open[workspace]) return;
    const requests = new Map(collections.flatMap((collection) => allRequests(collection).map((request) => [request.id, request] as const)));
    const isThere = (tab: Extract<Tab, { collectionId: string; kind: 'collection' | 'runner' }>) => {
      const collection = collections.find(({ id }) => id === tab.collectionId);
      return !!collection && (tab.kind === 'runner' || !tab.folderId || allFolders(collection).some(({ id }) => id === tab.folderId));
    };
    change((current) => {
      let isChanged = false;
      const next = current.tabs.flatMap((tab): Tab[] => {
        if (tab.kind === 'collection' || tab.kind === 'runner') {
          isChanged ||= !isThere(tab);
          return isThere(tab) ? [tab] : [];
        }
        const request = tab.kind === 'request' && tab.saved && requests.get(tab.requestId!);
        if (tab.kind !== 'request' || !request || !tab.saved) return [tab];
        const saved = { name: request.name, draft: toDraft(request) };
        if (saved.name === tab.saved.name && isSameDraft(saved.draft, tab.saved.draft)) return [tab];
        isChanged = true;
        // What was edited here stays, and the rest follows
        const isRenamed = tab.name !== tab.saved.name;
        const isEdited = !isSameDraft(tab.draft, tab.saved.draft);
        return [{ ...tab, saved, ...(!isRenamed && { name: saved.name }), ...(!isEdited && { draft: saved.draft }) }];
      });
      if (!isChanged) return current;
      const remaining = next.length ? next : [blank()];
      return { tabs: remaining, activeId: remaining.some(({ id }) => id === current.activeId) ? current.activeId : remaining[0].id };
    });
  }, [collections, deps.isLoading, restored]);

  // Settings are read after the first tab is made
  useEffect(() => {
    updateTab(first.id, ({ draft, requestId }) => (requestId || draft.url ? {} : { draft: { ...draft, settings: requestDefaults } }));
  }, [JSON.stringify(requestDefaults)]);

  return {
    tabs,
    activeTab,
    reencryptTabs,
    /** Runs in other workspaces, which go on */
    runsElsewhere: all.flatMap(([id, current]) => (id === workspace ? [] : current.tabs.filter((tab) => tab.kind === 'runner'))),
    keepRun: useCallback((id: string, run: Run) =>
      setOpen((all) => Object.fromEntries(Object.entries(all).map(([key, current]) =>
        [key, { ...current, tabs: current.tabs.map((tab) => (tab.id === id && tab.kind === 'runner' ? { ...tab, run } : tab)) }]))), []),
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
    cancel,
    sendAfter,
    sendSaved,
    saverOf,
    placeOf,
    saveValues,
    forgetValue,
    keepInEnvironment,
    saveTab,
  };
}
