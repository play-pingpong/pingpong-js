import React, { useEffect, useState } from 'react';
import { Check, ChevronRight, Folder, FolderOpen, Plus } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { tabName, type RequestTab } from '../hooks/useTabs';
import { addItem, allFolders, foldersIn } from '../utils/project';
import { FormRow } from './RequestEditor';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

type Target = { collectionId: string; parentId: string; name: string };

/** Asks where to save a request that isn't in a collection yet */
export default function SaveDialog({ tab, isOpen, onClose, onSave }: { tab: RequestTab; isOpen: boolean; onClose: () => void; onSave: (target: Target) => Promise<void> }) {
  const { collections, updateCollections } = useApp();
  const [name, setName] = useState('');
  const [place, setPlace] = useState('');
  /** Something new to save it in: a folder in the chosen place, or a collection */
  const [adding, setAdding] = useState<'folder' | 'collection' | null>(null);
  const [newName, setNewName] = useState('');
  const [open, setOpen] = useState<string[]>([]);
  useEffect(() => {
    if (!isOpen) return;
    const first = collections.find(({ isHidden }) => !isHidden) ?? collections[0];
    setName(tab.name ?? (tab.draft.url ? tabName(tab) : ''));
    setPlace(first?.id ?? '');
    setOpen(first ? [first.id] : []);
    setAdding(first ? null : 'collection');
    setNewName('');
  }, [isOpen]);

  const collection = collections.find((item) => item.id === place || allFolders(item).some(({ id }) => id === place));
  const chosen = collection && [collection, ...allFolders(collection)].find(({ id }) => id === place);
  const isReady = !!name.trim() && (adding ? !!newName.trim() : !!chosen);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isReady) return;
    const id = uuidv4();
    if (adding === 'collection') await updateCollections((own) => [...own, { id, name: newName.trim(), requests: [], folders: [], createdAt: Date.now(), updatedAt: Date.now() }]);
    else if (adding) await updateCollections((own) => own.map((item) => (item.id === collection!.id ? { ...addItem(item, place, { id, type: 'folder', name: newName.trim(), requests: [], folders: [] }), updatedAt: Date.now() } : item)));
    await onSave({ collectionId: adding === 'collection' ? id : collection!.id, parentId: adding ? id : place, name: name.trim() });
    onClose();
  };

  const row = (node: any, depth: number): React.ReactNode => {
    const folders = foldersIn(node);
    const isShown = open.includes(node.id);
    const isChosen = place === node.id && adding !== 'collection';
    const Icon = isShown && folders.length ? FolderOpen : Folder;
    return (
      <li key={node.id}>
        <div className={cn('flex h-8 items-center rounded-md has-focus-visible:ring-2 has-focus-visible:ring-ring', isChosen ? 'bg-accent' : 'hover:bg-accent/60')} style={{ paddingLeft: 4 + depth * 20 }}>
          <button type="button" tabIndex={-1} aria-label={`${isShown ? 'Close' : 'Open'} ${node.name}`} className={cn('rounded-sm p-1 text-muted-foreground', !folders.length && 'invisible')} onClick={() => setOpen(isShown ? open.filter((id) => id !== node.id) : [...open, node.id])}><ChevronRight className={cn('size-4 transition-transform', isShown && 'rotate-90')} /></button>
          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 self-stretch pr-2">
            <input type="radio" name="place" className="sr-only" checked={isChosen} onChange={() => { setPlace(node.id); setAdding((current) => (current === 'collection' ? null : current)); if (!isShown) setOpen([...open, node.id]); }} />
            <Icon className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{node.name}</span>
            {isChosen && !adding && <Check className="ml-auto size-4 shrink-0 text-brand" />}
          </label>
        </div>
        {isShown && !!folders.length && <ul>{folders.map((folder) => row(folder, depth + 1))}</ul>}
      </li>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <form className="grid min-w-0 gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Save request</DialogTitle>
          </DialogHeader>
          <FormRow label="Name">
            <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} />
          </FormRow>
          {!!collections.length && (
            <fieldset className="grid gap-1.5">
              <legend className="mb-1.5 text-muted-foreground">Save in</legend>
              <ul className="max-h-[40vh] overflow-y-auto rounded-md border p-1">{collections.map((item) => row(item, 0))}</ul>
            </fieldset>
          )}
          {adding ? (
            <FormRow label={adding === 'folder' ? `New folder in ${chosen?.name}` : 'New collection'}>
              <span className="flex gap-2"><Input autoFocus={!!collections.length} aria-label={adding === 'folder' ? 'Folder name' : 'Collection name'} value={newName} onChange={(event) => setNewName(event.target.value)} />{!!collections.length && <Button type="button" variant="ghost" onClick={() => setAdding(null)}>Don't</Button>}</span>
            </FormRow>
          ) : (
            <div className="flex flex-wrap gap-1">
              {chosen && <Button type="button" variant="ghost" size="sm" className="text-brand hover:text-brand" onClick={() => { setAdding('folder'); setNewName(''); }}><Plus /> New folder in {chosen.name}</Button>}
              <Button type="button" variant="ghost" size="sm" className="text-brand hover:text-brand" onClick={() => { setAdding('collection'); setNewName(''); }}><Plus /> New collection</Button>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!isReady}>Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
