import React, { useState } from 'react';
import { ChevronRight, FolderPlus, Layers, Plus, Search, Upload } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import CollectionTree, { useCollectionActions } from './CollectionTree';
import HistoryList from './HistoryList';
import type { PassphraseTask } from './PassphraseDialog';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

interface SidebarProps {
  view: 'collections' | 'history';
  /** Without it, the views are chosen somewhere else */
  onViewChange?: (view: 'collections' | 'history') => void;
  onPassphrase: (task: PassphraseTask) => void;
  /** Called when something from the list opens in a tab */
  onOpen: () => void;
}

/** Collections or history, with a search */
export default function Sidebar({ view, onViewChange, onPassphrase, onOpen }: SidebarProps) {
  const { openRequest, openScreen } = useApp();
  const { createCollection, importCollection } = useCollectionActions();
  const [search, setSearch] = useState('');
  return (
    <aside aria-label="Collections and history" className={onViewChange ? 'flex w-72 shrink-0 flex-col border-r' : 'flex min-w-0 flex-1 flex-col'}>
      {onViewChange && (
        <Tabs value={view} onValueChange={(value) => { onViewChange(value as SidebarProps['view']); setSearch(''); }}>
          <TabsList className="h-11 px-2">
            <TabsTrigger value="collections">Collections</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      <div className="flex gap-2 p-3 pb-1">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" className="pl-8" aria-label={`Search ${view}`} placeholder={`Search ${view}`} value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>
        {view === 'collections' && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="Add" title="Add" />}><Plus /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              <DropdownMenuItem onClick={() => { openRequest(); onOpen(); }}><Plus /> New request</DropdownMenuItem>
              <DropdownMenuItem onClick={createCollection}><FolderPlus /> New collection</DropdownMenuItem>
              <DropdownMenuItem onClick={importCollection}><Upload /> Import collection</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {view === 'collections' ? <CollectionTree search={search} onOpen={onOpen} /> : <HistoryList search={search} onPassphrase={onPassphrase} onOpen={onOpen} />}
      </div>
      <button type="button" className="flex h-12 shrink-0 items-center gap-2 border-t px-4 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={() => { openScreen({ kind: 'environments' }); onOpen(); }}>
        <Layers className="size-4" /> Environments <ChevronRight className="ml-auto size-4 text-muted-foreground" />
      </button>
    </aside>
  );
}
