import React, { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useApp } from '../contexts/AppContext';
import { tabName, type RequestTab } from '../hooks/useTabs';
import { foldersIn } from '../utils/project';
import { FormRow } from './RequestEditor';
import Choice from './Choice';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { Input } from './ui/input';

const NEW = 'new';
type Target = { collectionId: string; parentId: string; name: string };

const foldersWithPath = (node: any, prefix: string): { value: string; label: string }[] =>
  foldersIn(node).flatMap((folder) => [{ value: folder.id, label: `${prefix} / ${folder.name}` }, ...foldersWithPath(folder, `${prefix} / ${folder.name}`)]);

/** Asks where to save a request that isn't in a collection yet */
export default function SaveDialog({ tab, isOpen, onClose, onSave }: { tab: RequestTab; isOpen: boolean; onClose: () => void; onSave: (target: Target) => Promise<void> }) {
  const { collections, updateCollections } = useApp();
  const [name, setName] = useState('');
  const [newCollection, setNewCollection] = useState('');
  const [place, setPlace] = useState(NEW);
  useEffect(() => {
    if (!isOpen) return;
    setName(tab.name ?? (tab.draft.url ? tabName(tab) : ''));
    setPlace(collections[0]?.id ?? NEW);
  }, [isOpen]);

  const places = [
    ...collections.map((collection) => ({ collectionId: collection.id, options: [{ value: collection.id, label: collection.name }, ...foldersWithPath(collection, collection.name)] })),
  ];
  const isReady = !!name.trim() && (place !== NEW || !!newCollection.trim());

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isReady) return;
    let target: Target;
    if (place === NEW) {
      const id = uuidv4();
      await updateCollections((own) => [...own, { id, name: newCollection.trim(), requests: [], folders: [], createdAt: Date.now(), updatedAt: Date.now() }]);
      target = { collectionId: id, parentId: id, name: name.trim() };
    } else {
      const { collectionId } = places.find(({ options }) => options.some(({ value }) => value === place))!;
      target = { collectionId, parentId: place, name: name.trim() };
    }
    await onSave(target);
    setNewCollection('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form className="grid gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Save request</DialogTitle>
          </DialogHeader>
          <FormRow label="Name">
            <Input autoFocus value={name} onChange={(event) => setName(event.target.value)} />
          </FormRow>
          <div className="grid gap-1.5">
            <span className="text-muted-foreground">Save in</span>
            <Choice label="Save in" className="w-full" value={place} options={[...places.flatMap(({ options }) => options), { value: NEW, label: 'New collection' }]} onChange={setPlace} />
          </div>
          {place === NEW && (
            <FormRow label="Collection name">
              <Input value={newCollection} onChange={(event) => setNewCollection(event.target.value)} />
            </FormRow>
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
