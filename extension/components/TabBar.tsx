import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Clock, Folder, Layers, Play, Plus, Settings, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { isDirty, tabName, type RequestTab, type Tab } from '../hooks/useTabs';
import { changesIn } from '../utils/changes';
import { Method, messageOf } from './bits';
import { askToSave } from './Dialogs';
import { allFolders } from '../utils/project';
import { Button } from './ui/button';
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from './ui/context-menu';

const SCREENS = {
  settings: { icon: Settings, title: 'Settings' },
  environments: { icon: Layers, title: 'Environments' },
  collection: { icon: Folder, title: 'Collection' },
  runner: { icon: Play, title: 'Run' },
  compare: { icon: ArrowLeftRight, title: 'Compare' },
  past: { icon: Clock, title: 'History' },
};

/** Closes tabs, after asking when changes would be lost */
export function useCloseTabs() {
  const { closeTabs, saveTab } = useApp();
  return async (tabs: Tab[]) => {
    const dirty = tabs.filter((tab): tab is RequestTab => isDirty(tab));
    if (dirty.length) {
      const isOne = dirty.length === 1;
      const choice = await askToSave({
        title: `Save ${isOne ? tabName(dirty[0]) : `${dirty.length} requests`} before closing?`, action: isOne ? 'Save and close' : 'Save all and close', content: <Unsaved tabs={dirty} />,
      });
      if (!choice) return;
      try {
        if (choice === 'save') for (const tab of dirty) await saveTab(tab);
      } catch (error) {
        toast.error(messageOf(error));
        return;
      }
    }
    closeTabs(tabs.map(({ id }) => id));
  };
}

/** What would be lost, next to what is saved */
function Unsaved({ tabs }: { tabs: RequestTab[] }) {
  const most = tabs.length > 1 ? 4 : 10;
  return (
    <div className="grid gap-5">
      {tabs.map((tab) => {
        const changes = changesIn(tab.saved!, { name: tabName(tab), draft: tab.draft });
        return (
          <section key={tab.id} className="grid gap-2">
            {tabs.length > 1 && <h3 className="flex gap-2 font-medium"><Method method={tab.draft.method} className="leading-5" /> {tab.saved!.name}</h3>}
            <table className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-md border text-left [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:break-words [&_td+td]:border-l [&_th]:px-3 [&_th]:py-2 [&_th]:font-normal [&_th]:text-muted-foreground [&_th+th]:border-l">
              <thead><tr><th className="w-[26%]">Changed</th><th>Saved</th><th>Now</th></tr></thead>
              <tbody>
                {changes.slice(0, most).map(({ what, before, after }, index) => (
                  <tr key={index}><td>{what}</td><td className="font-mono text-[13px] text-muted-foreground">{short(before)}</td><td className="font-mono text-[13px]">{short(after)}</td></tr>
                ))}
              </tbody>
            </table>
            {changes.length > most && <p className="text-muted-foreground">And {changes.length - most} more {changes.length - most === 1 ? 'change' : 'changes'}</p>}
          </section>
        );
      })}
    </div>
  );
}
const short = (text?: string): string => (!text ? 'None' : text.length > 120 ? `${text.slice(0, 120)}\u2026` : text);

export default function TabBar() {
  const { tabs, activeTab, collections, selectTab, moveTab, openRequest } = useApp();
  const close = useCloseTabs();
  const [dragged, setDragged] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.parentElement?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [activeTab.id]);

  const titleOf = (tab: Tab): string => {
    if (tab.kind === 'request') return tabName(tab);
    if (tab.kind === 'past') return tab.title;
    const { title } = SCREENS[tab.kind];
    const folder = tab.kind === 'collection' && tab.folderId && allFolders(collections.find(({ id }) => id === tab.collectionId) ?? {}).find(({ id }: any) => id === tab.folderId);
    if (folder) return folder.name;
    return 'collectionId' in tab ? `${tab.kind === 'runner' ? 'Run ' : ''}${collections.find(({ id }) => id === tab.collectionId)?.name ?? title}` : title;
  };
  // Arrow keys move between tabs, as in any list of tabs
  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const next = { ArrowRight: tabs[index + 1], ArrowLeft: tabs[index - 1], Home: tabs[0], End: tabs[tabs.length - 1] }[event.key];
    if (event.key === 'Delete') void close([tabs[index]]);
    if (!next) return;
    event.preventDefault();
    selectTab(next.id);
    listRef.current?.querySelector<HTMLElement>(`[data-tab="${next.id}"]`)?.focus();
  };

  return (
    <div className="flex h-11 shrink-0 items-end gap-1 border-b px-2">
      <div ref={listRef} role="tablist" aria-label="Open tabs" className="flex h-9 min-w-0 gap-1 overflow-x-auto [scrollbar-width:none]">
        {tabs.map((tab, index) => {
          const isActive = tab === activeTab;
          const title = titleOf(tab);
          const Icon = tab.kind === 'request' ? null : SCREENS[tab.kind].icon;
          return (
            <ContextMenu key={tab.id}>
              <ContextMenuTrigger
                className={cn('group relative flex max-w-56 min-w-28 shrink-0 items-center rounded-t-md border border-b-0 pr-1', isActive ? 'border-border bg-card after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-brand' : 'border-transparent bg-muted hover:bg-secondary', dragged === tab.id && 'opacity-50')}
                onDragOver={(event) => dragged && event.preventDefault()}
                onDrop={() => dragged && moveTab(dragged, tab.id)}
                onAuxClick={(event) => event.button === 1 && void close([tab])}
              >
                <button
                  type="button"
                  role="tab"
                  data-tab={tab.id}
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  title={tab.kind === 'request' ? tab.draft.url || title : title}
                  draggable
                  onDragStart={() => setDragged(tab.id)}
                  onDragEnd={() => setDragged(null)}
                  onClick={() => selectTab(tab.id)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={cn('flex h-full min-w-0 flex-1 items-center gap-2 rounded-sm pl-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset', !isActive && 'text-muted-foreground')}
                >
                  {tab.kind === 'request' ? <Method method={tab.draft.method} /> : Icon && <Icon className="size-4 shrink-0" />}
                  <span className="truncate">{title}</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={`Close ${title}`}
                  title="Close"
                  onClick={() => void close([tab])}
                  className="relative ml-1 grid size-6 shrink-0 place-items-center rounded-sm text-muted-foreground hover:bg-border hover:text-foreground"
                >
                  {isDirty(tab) && <span className="absolute size-2 rounded-full bg-brand group-hover:hidden" aria-label="Not saved" />}
                  <X className={cn('size-3.5', isDirty(tab) && 'invisible group-hover:visible')} />
                </button>
              </ContextMenuTrigger>
              <ContextMenuContent>
                {tab.kind === 'request' && <ContextMenuItem onClick={() => openRequest({ draft: tab.draft, name: tab.name && `${tab.name} copy` })}>Duplicate</ContextMenuItem>}
                {tab.kind === 'request' && <ContextMenuSeparator />}
                <ContextMenuItem onClick={() => void close([tab])}>Close</ContextMenuItem>
                <ContextMenuItem disabled={tabs.length === 1} onClick={() => void close(tabs.filter((item) => item !== tab))}>Close others</ContextMenuItem>
                <ContextMenuItem onClick={() => void close(tabs)}>Close all</ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}
      </div>
      <Button variant="ghost" size="icon" className="mb-0.5" aria-label="New request" title="New request" onClick={() => openRequest()}><Plus /></Button>
    </div>
  );
}
