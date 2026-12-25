import React, { useState } from 'react';
import { ChevronRight, Copy, Download, FileJson, Folder, FolderOpen, FolderPlus, Pencil, Play, Plus, Settings, Terminal, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { v4 as uuidv4 } from 'uuid';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useStored } from '../hooks/useStored';
import { CollectionImportExport } from '../utils/collectionImportExport';
import { toCurl } from '../utils/curl';
import { newDraft, toDraft, toRequest } from '../utils/draft';
import { addItem, allRequests, changeItems, collectionToFiles, copyItem, filesToCollection, foldersIn, isFolder, moveItem, requestsIn, slug, withoutTypedCredentials } from '../utils/project';
import { unzipProject, zipProject } from '../utils/projectZip';
import { Method, download, messageOf, pickFile } from './bits';
import { askText, confirm } from './Dialogs';
import RowMenu, { type RowAction } from './RowMenu';
import { TYPED, tellLeftOut } from './Switchers';
import { forgetRuns } from '../utils/runs';
import { Button } from './ui/button';

const requestCount = (count: number): string => `${count} ${count === 1 ? 'request' : 'requests'}`;

/** A name that no environment in the list has yet */
const freeName = (name: string, taken: string[]): string => {
  for (let count = 1; ; count++) {
    const next = count > 1 ? `${name} (${count})` : name;
    if (!taken.includes(next)) return next;
  }
};

/** What can be done with collections as a whole */
export function useCollectionActions() {
  const app = useApp();
  const { workspace, environments, updateCollections, addEnvironments, openScreen } = app;

  const addWithEnvironments = async (collection: any, own: typeof environments) => {
    await updateCollections((all) => [...all, collection]);
    if (!own.length) return;
    const taken = environments.map(({ name }) => name);
    await addEnvironments(own.map((environment) => {
      const name = freeName(environment.name, taken);
      taken.push(name);
      return { ...environment, name };
    }));
  };

  return {
    createCollection: async () => {
      const name = await askText({ title: 'New collection', label: 'Name', action: 'Create' });
      if (name) await updateCollections((all) => [...all, { id: uuidv4(), name, requests: [], folders: [], createdAt: Date.now(), updatedAt: Date.now() }]);
    },
    importCollection: () => pickFile('.json,.zip', async (file) => {
      try {
        if (/\.zip$/i.test(file.name)) {
          const files = unzipProject(new Uint8Array(await file.arrayBuffer()));
          if (files['workspace.yml']) throw new Error('it has a whole workspace. Use Import workspace in the workspace menu.');
          const { collection, environments: own, notShown } = filesToCollection(files, uuidv4);
          await addWithEnvironments(collection, own);
          toast.success(`${collection.name} imported`);
          tellLeftOut('These files can\'t be shown here, but stay in the collection:', notShown);
        } else {
          const { collection: imported, leftOut } = CollectionImportExport.importFromJSON(await file.text(), environments);
          const { workspace: _, ...collection } = imported as any;
          await updateCollections((all) => [...all, collection]);
          toast.success(`${collection.name} imported`);
          tellLeftOut('Not imported, because PingPong doesn\'t support it yet:', leftOut);
        }
      } catch (error) {
        toast.error(`This file can't be imported: ${messageOf(error)}`);
      }
    }),
    exportCollection: (collection: any) => {
      try {
        const { collection: safe, typed } = withoutTypedCredentials(collection);
        const { files, leftOut } = collectionToFiles(safe, environments);
        const folder = slug(collection.name);
        download(`${folder}.zip`, zipProject(folder, files), 'application/zip');
        toast.success('Collection exported, without its secret values');
        tellLeftOut('Not in the files:', leftOut);
        tellLeftOut(TYPED, typed);
      } catch (error) {
        toast.error(`This collection can't be exported: ${messageOf(error)}`);
      }
    },
    exportForPostman: (collection: any) => {
      const { collection: safe, typed } = withoutTypedCredentials(collection);
      download(`${slug(collection.name)}.json`, CollectionImportExport.exportAsJSON(safe), 'application/json');
      tellLeftOut(TYPED, typed);
    },
    duplicateCollection: async (collection: any) => {
      const { folder: _, ...copy } = copyItem(collection, uuidv4);
      const own = environments.filter(({ project }) => project === collection.id).map((environment) => ({ ...environment, name: `${environment.name} copy`, project: copy.id }));
      await addWithEnvironments({ ...copy, name: `${collection.name} copy`, isDefault: false, createdAt: Date.now(), updatedAt: Date.now() }, own);
    },
    deleteCollection: async (collection: any) => {
      const count = allRequests(collection).length;
      if (!(await confirm({ title: `Delete ${collection.name}?`, description: `This deletes the collection and its ${requestCount(count)} from ${workspace.name}. It can't be undone.`, action: 'Delete collection' }))) return;
      await updateCollections((all) => all.filter(({ id }) => id !== collection.id));
      await forgetRuns([collection.id]);
    },
    openSettings: (collection: any) => openScreen({ kind: 'collection', collectionId: collection.id }),
    openRunner: (collection: any) => openScreen({ kind: 'runner', collectionId: collection.id }),
  };
}

const matches = (item: any, term: string): boolean => [item.name, item.url, item.method].some((text) => text?.toLowerCase().includes(term));
/** Keeps what matches. A folder or collection whose own name matches keeps everything in it. */
const filterNode = (node: any, term: string): any | null => {
  if (!term || matches({ name: node.name }, term)) return node;
  const requests = requestsIn(node).filter((request) => matches(request, term));
  const folders = foldersIn(node).flatMap((folder) => filterNode(folder, term) ?? []);
  return requests.length || folders.length ? { ...node, requests, folders } : null;
};

type Drop = { id: string; place: 'before' | 'after' | 'inside' };

/** The collections of the workspace, with their folders and requests. `search` shows only what matches it. */
export default function CollectionTree({ search, onOpen }: { search: string; onOpen: () => void }) {
  const { collections, activeTab, requestDefaults, updateCollections, openSaved, openRequest } = useApp();
  const actions = useCollectionActions();
  // Stored, because the side panel shows one thing at a time and is often closed
  const toggled = useStored<Record<string, boolean>>('openItems', {});
  const [dragged, setDragged] = useState<{ id: string; collectionId: string; isFolder: boolean } | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);

  const term = search.trim().toLowerCase();
  const shown = collections.filter(({ isHidden }) => !isHidden).flatMap((collection) => filterNode(collection, term) ?? []);
  const hidden = collections.filter(({ isHidden }) => isHidden);

  // A few collections start open, folders start closed, and a search opens everything
  const isOpen = (node: any, isCollection: boolean) => !!term || (toggled.value[node.id] ?? (isCollection && collections.length <= 3));
  const setOpen = (id: string, open: boolean) => toggled.update((all) => ({ ...all, [id]: open }));

  const edit = (collectionId: string, change: (collection: any) => any) =>
    updateCollections((all) => all.map((item) => (item.id === collectionId ? { ...change(item), updatedAt: Date.now() } : item)));
  const editItem = (collectionId: string, id: string, change: (item: any) => any[]) =>
    edit(collectionId, (collection) => changeItems(collection, (item) => (item.id === id ? change(item) : [item])));

  const rename = async (collection: any, item: any) => {
    const name = await askText({ title: `Rename ${item.name}`, label: 'Name', action: 'Rename', value: item.name });
    if (!name) return;
    if (item.id === collection.id) await edit(collection.id, (current) => ({ ...current, name }));
    else await editItem(collection.id, item.id, (current) => [{ ...current, name }]);
  };
  const addFolder = async (collection: any, parentId: string) => {
    const name = await askText({ title: 'New folder', label: 'Name', action: 'Create' });
    if (!name) return;
    await edit(collection.id, (current) => addItem(current, parentId, { id: uuidv4(), type: 'folder', name, requests: [], folders: [] }));
    setOpen(parentId, true);
  };
  const addRequest = async (collection: any, parentId: string) => {
    const name = await askText({ title: 'New request', label: 'Name', action: 'Create' });
    if (!name) return;
    const draft = newDraft(requestDefaults);
    const request = { id: uuidv4(), type: 'request', name, ...toRequest(draft), createdAt: Date.now(), updatedAt: Date.now() };
    await edit(collection.id, (current) => addItem(current, parentId, request));
    setOpen(parentId, true);
    openRequest({ draft, name, saved: { name, draft }, collectionId: collection.id, requestId: request.id });
    onOpen();
  };
  const remove = async (collection: any, item: any) => {
    const description = isFolder(item) ? `This deletes the folder and its ${requestCount(allRequests(item).length)}. It can't be undone.` : 'It can\'t be undone.';
    if (await confirm({ title: `Delete ${item.name}?`, description, action: isFolder(item) ? 'Delete folder' : 'Delete request' })) await editItem(collection.id, item.id, () => []);
  };

  const placeAt = (event: React.DragEvent, target: any, collectionId: string): Drop | null => {
    if (!dragged || dragged.collectionId !== collectionId || dragged.id === target.id) return null;
    const { top, height } = event.currentTarget.getBoundingClientRect();
    const at = (event.clientY - top) / height;
    if (!isFolder(target)) return dragged.isFolder ? null : { id: target.id, place: at < 0.5 ? 'before' : 'after' };
    if (!dragged.isFolder || target.id === collectionId) return { id: target.id, place: 'inside' };
    return { id: target.id, place: at < 0.25 ? 'before' : at > 0.75 ? 'after' : 'inside' };
  };
  const dragProps = (collectionId: string, item: any) => ({
    onDragOver: (event: React.DragEvent) => {
      const next = placeAt(event, item, collectionId);
      if (next) event.preventDefault();
      setDrop((current) => (current?.id === next?.id && current?.place === next?.place ? current : next));
    },
    onDrop: (event: React.DragEvent) => {
      const next = placeAt(event, item, collectionId);
      if (next && dragged) void edit(collectionId, (collection) => moveItem(collection, dragged.id, next.id, next.place));
      setDrop(null);
    },
    className: cn(
      drop?.id === item.id && drop?.place === 'inside' && 'bg-accent',
      drop?.id === item.id && drop?.place === 'before' && 'shadow-[0_-2px_0_var(--brand)]',
      drop?.id === item.id && drop?.place === 'after' && 'shadow-[0_2px_0_var(--brand)]',
      dragged?.id === item.id && 'opacity-50'
    ),
  });
  const handle = (collectionId: string, item: any) => ({
    draggable: !term,
    onDragStart: (event: React.DragEvent) => {
      event.dataTransfer.effectAllowed = 'move';
      setDragged({ id: item.id, collectionId, isFolder: isFolder(item) });
    },
    onDragEnd: () => { setDragged(null); setDrop(null); },
  });

  // Up and down move between rows, left and right close and open them
  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-row]');
    if (!row) return;
    const rows = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-row]')];
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) rows[rows.indexOf(row) + step]?.focus();
    else if (event.key === 'ArrowRight' && row.getAttribute('aria-expanded') === 'false') setOpen(row.dataset.row!, true);
    else if (event.key === 'ArrowLeft' && row.getAttribute('aria-expanded') === 'true') setOpen(row.dataset.row!, false);
    else return;
    event.preventDefault();
  };

  const rowClass = 'flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md pr-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset';
  const indent = (depth: number) => ({ paddingLeft: 8 + depth * 16 });

  const renderItems = (collection: any, node: any, depth: number): React.ReactNode => {
    const items = [...requestsIn(node), ...foldersIn(node)];
    if (!items.length) return <li className="py-1 text-muted-foreground" style={{ paddingLeft: 32 + (depth - 1) * 16 }}>{term ? 'Nothing here matches' : 'No requests yet'}</li>;
    return items.map((item) => {
      if (isFolder(item)) return renderFolder(collection, item, depth);
      const isActive = activeTab.kind === 'request' && activeTab.requestId === item.id;
      const menu: RowAction[] = [
        { label: 'Rename', icon: Pencil, onClick: () => rename(collection, item) },
        { label: 'Duplicate', icon: Copy, onClick: () => editItem(collection.id, item.id, (current) => [current, { ...copyItem(current, uuidv4), name: `${current.name} copy` }]) },
        { label: 'Copy as cURL', icon: Terminal, onClick: async () => { await navigator.clipboard.writeText(toCurl(toRequest(toDraft(item)))); toast.success('Copied as cURL'); } },
        'separator',
        { label: 'Delete', icon: Trash2, isDestructive: true, onClick: () => remove(collection, item) },
      ];
      const { className, ...drag } = dragProps(collection.id, item);
      return (
        <li key={item.id}>
          <RowMenu name={item.name} actions={menu} className={cn(isActive ? 'bg-accent' : 'hover:bg-accent/60', className)} {...drag}>
            <button type="button" data-row={item.id} aria-current={isActive || undefined} title={item.url} className={rowClass} style={indent(depth)} onClick={() => { openSaved(collections.find(({ id }) => id === collection.id)!, item); onOpen(); }} {...handle(collection.id, item)}>
              <Method method={item.method} className="w-9 shrink-0" />
              <span className="truncate">{item.name || 'Request without a name'}</span>
            </button>
          </RowMenu>
        </li>
      );
    });
  };

  const renderFolder = (collection: any, folder: any, depth: number) => {
    const isCollection = folder.id === collection.id;
    const open = isOpen(folder, isCollection);
    const Icon = open ? FolderOpen : Folder;
    const full = isCollection ? collections.find(({ id }) => id === folder.id)! : folder;
    const menu: RowAction[] = [
      { label: 'New request', icon: Plus, onClick: () => addRequest(collection, folder.id) },
      { label: 'New folder', icon: FolderPlus, onClick: () => addFolder(collection, folder.id) },
      'separator',
      ...(isCollection
        ? ([
            { label: 'Run', icon: Play, onClick: () => { actions.openRunner(full); onOpen(); } },
            { label: 'Collection settings', icon: Settings, onClick: () => { actions.openSettings(full); onOpen(); } },
            { label: 'Export', icon: Download, onClick: () => actions.exportCollection(full) },
            { label: 'Export for Postman', icon: FileJson, onClick: () => actions.exportForPostman(full) },
            { label: 'Duplicate', icon: Copy, onClick: () => actions.duplicateCollection(full) },
          ] satisfies RowAction[])
        : []),
      { label: 'Rename', icon: Pencil, onClick: () => rename(collection, folder) },
      { label: 'Delete', icon: Trash2, isDestructive: true, onClick: () => (isCollection ? actions.deleteCollection(full) : remove(collection, folder)) },
    ];
    const { className, ...drag } = dragProps(collection.id, folder);
    return (
      <li key={folder.id}>
        <RowMenu name={folder.name} actions={menu} className={cn('hover:bg-accent/60', className)} {...drag}>
          <button type="button" data-row={folder.id} aria-expanded={open} className={cn(rowClass, isCollection && 'font-medium')} style={indent(depth)} onClick={() => setOpen(folder.id, !open)} {...(!isCollection && handle(collection.id, folder))}>
            <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} />
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate">{folder.name}</span>
            {!open && <span className="ml-auto text-xs text-muted-foreground" title={requestCount(allRequests(folder).length)}>{allRequests(folder).length}</span>}
          </button>
        </RowMenu>
        {open && <ul>{renderItems(collection, folder, depth + 1)}</ul>}
      </li>
    );
  };

  return (
    <div className="p-2" onKeyDown={onKeyDown}>
      {!shown.length && <p className="px-2 py-6 text-center text-muted-foreground">{term ? `Nothing matches "${search.trim()}"` : 'Save a request to start a collection, or import one.'}</p>}
      <ul>{shown.map((collection) => renderFolder(collection, collection, 0))}</ul>
      <div className="mt-2 flex flex-col items-start">
        <Button variant="ghost" size="sm" className="text-brand hover:text-brand" onClick={actions.createCollection}><Plus /> New collection</Button>
        {!!hidden.length && <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => updateCollections((all) => all.map((item) => ({ ...item, isHidden: false })))}>Show {hidden.length} hidden</Button>}
      </div>
    </div>
  );
}
