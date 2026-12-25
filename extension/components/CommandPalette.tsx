import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Folder, Layers, Play, Plus, Search, Settings, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { shortUrl } from '../utils/draft';
import { allRequests } from '../utils/project';
import { placesIn } from '../utils/runs';
import { hasWords, piecesOf, variablesFor, wordsIn } from '../utils/search';
import { isMac, keysOf } from '../utils/shortcuts';
import { Keys, Method, StatusBadge } from './bits';
import { useCollectionActions } from './CollectionTree';
import { useReplay } from './HistoryList';
import { momentOf, nameOf } from './PastView';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

interface Item {
  id: string;
  label: string;
  /** What is searched next to the label */
  words?: string;
  detail?: React.ReactNode;
  method?: string;
  icon?: LucideIcon;
  isCode?: boolean;
  open: () => unknown;
  /** Only requests can be sent */
  send?: () => unknown;
}
const MOST = { Requests: 8, History: 5, Variables: 6, Commands: 8 };

/** Finds requests, history, variables and commands by typing. `onRun` shows the tabs, where most of them open. */
export default function CommandPalette({ isOpen, onClose, onRun }: { isOpen: boolean; onClose: () => void; onRun: () => void }) {
  const app = useApp();
  const { collections, environments, activeEnvironment, workspaces, workspace, history, openRequest, openSaved, openScreen, send, placeOf, setActiveEnvironment, switchWorkspace } = app;
  const { createCollection, importCollection, openRunner, openSettings } = useCollectionActions();
  const replay = useReplay();
  const [search, setSearch] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => { if (isOpen) { setSearch(''); setIndex(0); } }, [isOpen]);

  const all = useMemo((): Record<keyof typeof MOST, Item[]> => {
    if (!isOpen) return { Requests: [], History: [], Variables: [], Commands: [] };
    const shown = collections.filter(({ isHidden }) => !isHidden);
    const key = (id: Parameters<typeof keysOf>[0]) => <Keys>{keysOf(id)}</Keys>;
    return {
      Requests: shown.flatMap((collection) => {
        const places = placesIn(collection);
        return allRequests(collection).map((request): Item => {
          const place = [collection.name, places.get(request.id)].filter(Boolean).join(', ');
          return { id: request.id, label: request.name || shortUrl(request.url), words: `${request.method} ${request.url} ${place}`, detail: place, method: request.method, open: () => openSaved(collection, request), send: () => send(openSaved(collection, request)) };
        });
      }),
      History: history.map((item): Item => ({
        id: item.id, label: shortUrl(item.sent?.url ?? item.request.url), words: `${item.request.method} ${item.request.url} ${item.name ?? ''} ${item.response.status}`, method: item.request.method, isCode: true,
        detail: <><StatusBadge status={item.response.status} statusText="" /> {momentOf(item.timestamp)}</>, open: () => openScreen({ kind: 'past', item: item.id, title: `${momentOf(item.timestamp).split(', ').pop()} ${nameOf(item)}` }), send: () => replay(item),
      })),
      Variables: variablesFor(shown, environments, activeEnvironment, (id) => placeOf(id).saved).map(({ name, detail, collectionId, folderId }, i): Item => ({
        id: `variable ${i}`, label: name, detail, icon: Layers, isCode: true,
        open: () => openScreen(collectionId ? { kind: 'collection', collectionId, folderId, show: { section: detail.includes(', saved by ') ? 'overview' : 'variables' } } : { kind: 'environments', show: { search: name } }),
      })),
      Commands: [
        { id: 'new', label: 'New request', icon: Plus, open: () => openRequest() },
        { id: 'environments', label: 'Open environments', icon: Layers, detail: key('environments'), open: () => openScreen({ kind: 'environments' }) },
        { id: 'settings', label: 'Open settings', icon: Settings, detail: key('settings'), open: () => openScreen({ kind: 'settings' }) },
        { id: 'new-collection', label: 'New collection', icon: Folder, open: createCollection },
        { id: 'import-collection', label: 'Import a collection or cURL command', icon: Folder, open: importCollection },
        ...environments.filter(({ name }) => name !== activeEnvironment).map(({ name }): Item => ({ id: `environment ${name}`, label: `Use environment ${name}`, icon: Layers, open: () => setActiveEnvironment(name) })),
        ...workspaces.filter(({ id }) => id !== workspace.id).map(({ id, name }): Item => ({ id, label: `Switch to workspace ${name}`, icon: Layers, open: () => switchWorkspace(id) })),
        ...shown.flatMap((collection): Item[] => [
          { id: `run ${collection.id}`, label: `Run ${collection.name}`, icon: Play, open: () => openRunner(collection) },
          { id: `settings ${collection.id}`, label: `Settings of ${collection.name}`, icon: Settings, open: () => openSettings(collection) },
        ]),
      ],
    };
  }, [isOpen, collections, environments, activeEnvironment, workspaces, workspace, history]);

  const onlyCommands = search.trimStart().startsWith('>');
  const words = wordsIn(onlyCommands ? search.trimStart().slice(1) : search);
  const groups = (onlyCommands ? ['Commands'] as const : words.length ? ['Requests', 'History', 'Variables', 'Commands'] as const : ['Commands', 'Requests', 'History'] as const).map((name) => {
    const found = all[name].filter(({ label, words: more }) => hasWords(words, label, more));
    // What has the words in its own name comes before what only has them in its address
    const named = found.filter(({ label }) => hasWords(words, label));
    return { name, count: found.length, isNamed: !!named.length, items: [...named, ...found.filter((item) => !named.includes(item))].slice(0, onlyCommands ? 50 : MOST[name]) };
  }).filter(({ count }) => count).sort((a, b) => Number(b.isNamed) - Number(a.isNamed));
  const found = groups.flatMap(({ items }) => items);
  const active = found[Math.min(index, found.length - 1)];
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const run = (action?: () => unknown) => { if (!action) return; onClose(); onRun(); void action(); };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && active) run((isMac ? event.metaKey : event.ctrlKey) ? active.send : active.open);
    else if (event.key === 'ArrowDown') setIndex(Math.min(index + 1, found.length - 1));
    else if (event.key === 'ArrowUp') setIndex(Math.max(index - 1, 0));
    else return;
    event.preventDefault();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">Search everything</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus role="combobox" aria-expanded aria-controls="commands" aria-activedescendant={active && `command-${found.indexOf(active)}`} aria-label="Search requests, history, variables and commands"
            className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" placeholder="Search requests, history and variables"
            value={search} onChange={(event) => { setSearch(event.target.value); setIndex(0); }} onKeyDown={onKeyDown}
          />
          <Keys>esc</Keys>
        </div>
        <ul ref={listRef} id="commands" role="listbox" aria-label="Results" className="max-h-[min(26rem,55vh)] overflow-y-auto p-1.5">
          {groups.map(({ name, count, items }) => (
            <li key={name} role="presentation">
              <p id={`group-${name}`} className="flex justify-between px-2 pt-2 pb-1 text-muted-foreground">{name}{count > items.length && <span className="text-xs">{items.length} of {count}</span>}</p>
              <ul role="group" aria-labelledby={`group-${name}`}>
                {items.map((item) => {
                  const i = found.indexOf(item);
                  return (
                    <li key={item.id} id={`command-${i}`} role="option" aria-selected={item === active} onMouseMove={() => setIndex(i)} onClick={() => run(item.open)} className={cn('flex h-9 cursor-pointer items-center gap-3 rounded-md px-2', item === active && 'bg-accent')}>
                      {item.method ? <Method method={item.method} className="w-9 shrink-0" /> : item.icon && <span className="flex w-9 shrink-0"><item.icon className="size-4 text-muted-foreground" /></span>}
                      <span className={cn('min-w-0 truncate', item.isCode && 'font-mono text-[13px]')}>{piecesOf(item.label, words).map(({ text, isMatch }, at) => (isMatch ? <mark key={at} className="bg-transparent font-semibold text-code-variable">{text}</mark> : text))}</span>
                      {item.detail && <span className="ml-auto flex max-w-[55%] shrink-0 items-center gap-2 truncate text-muted-foreground">{typeof item.detail === 'string' ? <span className="truncate">{item.detail}</span> : item.detail}</span>}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
          {!found.length && <li className="py-6 text-center text-muted-foreground">Nothing matches "{search.trim()}"</li>}
        </ul>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-3 py-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5"><Keys>↵</Keys> open</span>
          {active?.send && <span className="flex items-center gap-1.5"><Keys>{keysOf('send')}</Keys> send</span>}
          {!onlyCommands && <span className="ml-auto flex items-center gap-1.5">Type <Keys>&gt;</Keys> for commands only</span>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
