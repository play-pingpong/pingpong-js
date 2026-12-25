import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Folder, Layers, Play, Plus, Search, Settings, type LucideIcon } from 'lucide-react';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { allRequests } from '../utils/project';
import { keysOf } from '../utils/shortcuts';
import { Method } from './bits';
import { useCollectionActions } from './CollectionTree';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';

interface Command { id: string; label: string; detail?: string; keys?: string; method?: string; icon?: LucideIcon; run: () => unknown }

/** Finds requests and commands by typing. `onRun` shows the tabs, where most of them open. */
export default function CommandPalette({ isOpen, onClose, onRun }: { isOpen: boolean; onClose: () => void; onRun: () => void }) {
  const { collections, environments, activeEnvironment, workspaces, workspace, openRequest, openSaved, openScreen, setActiveEnvironment, switchWorkspace } = useApp();
  const { createCollection, importCollection, openRunner, openSettings } = useCollectionActions();
  const [search, setSearch] = useState('');
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => { if (isOpen) { setSearch(''); setIndex(0); } }, [isOpen]);

  const commands = useMemo((): Command[] => !isOpen ? [] : [
    { id: 'new', label: 'New request', icon: Plus, run: () => openRequest() },
    { id: 'environments', label: 'Open environments', icon: Layers, keys: keysOf('environments'), run: () => openScreen({ kind: 'environments' }) },
    { id: 'settings', label: 'Open settings', icon: Settings, keys: keysOf('settings'), run: () => openScreen({ kind: 'settings' }) },
    { id: 'new-collection', label: 'New collection', icon: Folder, run: createCollection },
    { id: 'import-collection', label: 'Import a collection or cURL command', icon: Folder, run: importCollection },
    ...environments.filter(({ name }) => name !== activeEnvironment).map(({ name }): Command => ({ id: `environment ${name}`, label: `Use environment ${name}`, icon: Layers, run: () => setActiveEnvironment(name) })),
    ...workspaces.filter(({ id }) => id !== workspace.id).map(({ id, name }): Command => ({ id, label: `Switch to workspace ${name}`, icon: Layers, run: () => switchWorkspace(id) })),
    ...collections.filter(({ isHidden }) => !isHidden).flatMap((collection): Command[] => [
      { id: `run ${collection.id}`, label: `Run ${collection.name}`, icon: Play, run: () => openRunner(collection) },
      { id: `settings ${collection.id}`, label: `Settings of ${collection.name}`, icon: Settings, run: () => openSettings(collection) },
      ...allRequests(collection).map((request): Command => ({ id: request.id, label: request.name, detail: collection.name, method: request.method, run: () => openSaved(collection, request) })),
    ]),
  ], [isOpen, collections, environments, activeEnvironment, workspaces, workspace]);

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const found = commands.filter(({ label, detail, method }) => words.every((word) => `${method ?? ''} ${label} ${detail ?? ''}`.toLowerCase().includes(word))).slice(0, 50);
  const active = found[Math.min(index, found.length - 1)];
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [active]);

  const run = (command: Command) => { onClose(); onRun(); void command.run(); };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter' && active) run(active);
    else if (event.key === 'ArrowDown') setIndex(Math.min(index + 1, found.length - 1));
    else if (event.key === 'ArrowUp') setIndex(Math.max(index - 1, 0));
    else return;
    event.preventDefault();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="top-[12vh] translate-y-0 gap-0 p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">Search requests and commands</DialogTitle>
        <div className="flex items-center gap-2 border-b px-3">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus role="combobox" aria-expanded aria-controls="commands" aria-activedescendant={active && `command-${found.indexOf(active)}`} aria-label="Search requests and commands"
            className="h-11 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" placeholder="Search requests and commands"
            value={search} onChange={(event) => { setSearch(event.target.value); setIndex(0); }} onKeyDown={onKeyDown}
          />
        </div>
        <ul ref={listRef} id="commands" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-1">
          {found.map((command, i) => (
            <li key={command.id} id={`command-${i}`} role="option" aria-selected={command === active} onMouseMove={() => setIndex(i)} onClick={() => run(command)} className={cn('flex h-9 cursor-pointer items-center gap-2 rounded-md px-2', command === active && 'bg-accent')}>
              {command.method ? <Method method={command.method} className="w-9 shrink-0" /> : command.icon && <command.icon className="mx-2.5 size-4 shrink-0 text-muted-foreground" />}
              <span className="truncate">{command.label}</span>
              {command.detail && <span className="truncate text-muted-foreground">{command.detail}</span>}
              {command.keys && <kbd className="ml-auto font-sans text-xs text-muted-foreground">{command.keys}</kbd>}
            </li>
          ))}
          {!found.length && <li className="py-6 text-center text-muted-foreground">Nothing matches "{search}"</li>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
