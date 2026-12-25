import React, { useMemo, useState } from 'react';
import { Copy, Ellipsis, GripVertical, Play, Plus, Trash2, TriangleAlert, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useAutosave } from '../hooks/useAutosave';
import { useStored } from '../hooks/useStored';
import { allRequests } from '../utils/project';
import { RUNS, contextOf, type Context, type PastRun } from '../utils/runs';
import { environmentsFor, removeSuite, saveSuite, suiteNameOf, suitesOf, type Suite, type SuiteForm } from '../utils/suites';
import { EmptyState, Method, dayOf, messageOf } from './bits';
import Choice from './Choice';
import { confirm } from './Dialogs';
import { FormRow } from './RequestEditor';
import { Flow, Picker } from './RunSetup';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';

const plural = (count: number): string => `${count} ${count === 1 ? 'request' : 'requests'}`;

/** The test suites of a collection. Each one sends some of its requests in an order of its own. */
export default function SuitesEditor({ collection, isNarrow }: { collection: any; isNarrow: boolean }) {
  const { updateCollections, openScreen } = useApp();
  const runs = useStored<PastRun[]>(RUNS, []);
  const suites = useMemo(() => {
    try {
      return [...suitesOf(collection).values()].sort((a, b) => a.info.info.name.localeCompare(b.info.info.name));
    } catch (error) {
      console.error('Failed to read the suites:', error);
      return [];
    }
  }, [collection]);
  const context = useMemo(() => contextOf(collection), [collection]);
  const [selected, setSelected] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const suite = suites.find(({ path }) => path === selected) ?? suites[0];

  /** Adds a suite and shows it. The collection can have changed since it was drawn, so its path is only known then. */
  const add = async (form: SuiteForm) => {
    let added = '';
    try {
      await updateCollections((all) => all.map((item) => {
        if (item.id !== collection.id) return item;
        const saved = saveSuite(item, undefined, form);
        added = saved.path;
        return { ...saved.collection, updatedAt: Date.now() };
      }));
      setSelected(added);
    } catch (error) {
      toast.error(`The suite could not be saved: ${messageOf(error)}`);
    }
  };
  const remove = async ({ path, info }: Suite) => {
    if (await confirm({ title: `Delete ${info.info.name}?`, description: 'Its requests stay in the collection. It can\'t be undone.', action: 'Delete suite' })) await updateCollections((all) => all.map((item) => (item.id === collection.id ? removeSuite(item, path) : item)));
  };
  const lastOf = ({ path }: Suite) => {
    const last = runs.value.filter((run) => run.collectionId === collection.id && run.suite === path).sort((a, b) => b.at - a.at)[0];
    if (!last) return { text: 'not run yet' };
    const failed = last.items.filter(({ outcome }) => outcome === 'failed').length;
    return failed ? { text: `${failed} failed`, isFailed: true } : { text: `${last.items.every(({ outcome }) => outcome === 'passed') ? 'passed' : 'stopped'} ${dayOf(new Date(last.at).toISOString()).replace(/^(Today|Yesterday)/, (day) => day.toLowerCase())}` };
  };

  const dialog = <PickDialog key={String(isAdding)} isOpen={isAdding} title="New suite" action="Create" withName collection={collection} context={context} onClose={() => setIsAdding(false)} onDone={(requests, name) => void add({ name, onFailure: 'stop', requests })} />;
  if (!suite) {
    return (
      <EmptyState className="h-full" title="No suites yet">
        <p className="max-w-sm">A suite sends some of these requests in an order of its own, for example a customer who signs in, orders and pays.</p>
        <Button disabled={!allRequests(collection).length} onClick={() => setIsAdding(true)}><Plus /> New suite</Button>
        {dialog}
      </EmptyState>
    );
  }
  const editor = (
    <SuiteEditor
      key={suite.path} collection={collection} suite={suite} context={context}
      onRun={() => openScreen({ kind: 'runner', collectionId: collection.id, show: { suite: suite.path } })} onRemove={() => void remove(suite)}
      onDuplicate={() => void add({ ...formOf(suite), name: `${suite.info.info.name} copy` })}
    />
  );
  return (
    <div className={cn(!isNarrow && 'flex min-h-full')}>
      {dialog}
      {isNarrow ? (
        <div className="flex gap-2 border-b p-4">
          <Choice label="Suite" className="min-w-0 flex-1" value={suite.path} options={suites.map(({ path, info }) => ({ value: path, label: info.info.name }))} onChange={setSelected} />
          <Button variant="outline" size="icon" aria-label="New suite" title="New suite" onClick={() => setIsAdding(true)}><Plus /></Button>
        </div>
      ) : (
        <nav aria-label="Suites" className="w-56 shrink-0 border-r p-2">
          <ul>
            {suites.map((item) => {
              const { text, isFailed } = lastOf(item);
              return (
                <li key={item.path}>
                  <button type="button" aria-current={item === suite || undefined} onClick={() => setSelected(item.path)} className={cn('grid w-full gap-0.5 rounded-md px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', item === suite ? 'bg-accent' : 'hover:bg-accent/60')}>
                    <span className="truncate font-medium">{item.info.info.name}</span>
                    <span className={cn('text-xs', isFailed ? 'text-destructive' : 'text-muted-foreground')}>{plural(item.requests.length)}, {text}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Button variant="ghost" size="sm" className="mt-1 text-brand hover:text-brand" onClick={() => setIsAdding(true)}><Plus /> New suite</Button>
        </nav>
      )}
      <div className="min-w-0 flex-1">{editor}</div>
    </div>
  );
}

const formOf = ({ info, requests }: Suite): Required<SuiteForm> => ({
  name: info.info.name, description: info.info.description ?? '', environment: info.environment ?? '', onFailure: info.onFailure ?? 'stop', requests: requests.map(({ id }) => ({ id })),
});

function SuiteEditor({ collection, suite, context, onRun, onRemove, onDuplicate }: { collection: any; suite: Suite; context: Context; onRun: () => void; onRemove: () => void; onDuplicate: () => void }) {
  const { environments, updateCollections } = useApp();
  const [form, change] = useAutosave(formOf(suite), (next) => updateCollections((all) => all.map((item) => (item.id === collection.id
    // It can be deleted before this is saved
    ? item.otherFiles?.[suite.path] ? { ...saveSuite(item, suite.path, { ...next, name: next.name.trim() || suite.info.info.name }).collection, updatedAt: Date.now() } : item
    : item))));
  const [isAdding, setIsAdding] = useState(false);
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const known = new Map([...suite.requests, ...allRequests(collection)].map((request) => [request.id, request]));
  const setRequests = (requests: { id: string }[]) => change({ requests });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= form.requests.length || from === to) return;
    const next = [...form.requests];
    next.splice(to, 0, next.splice(from, 1)[0]);
    setRequests(next);
  };
  const choices = environmentsFor(collection, environments).map((environment) => ({ value: suiteNameOf(environment), label: environment.name }));
  const isKnown = !form.environment || choices.some(({ value }) => value === form.environment);

  return (
    <div className="grid max-w-3xl content-start gap-5 p-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-48 flex-1"><FormRow label="Name"><Input value={form.name} onChange={(event) => change({ name: event.target.value })} /></FormRow></div>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More for this suite" title="More" />}><Ellipsis /></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuItem onClick={onDuplicate}><Copy /> Duplicate</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onRemove}><Trash2 /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" onClick={onRun}><Play /> Run this suite</Button>
      </div>
      <label className="grid gap-1.5"><span className="text-muted-foreground">Description</span><Input value={form.description} placeholder="What it goes through" onChange={(event) => change({ description: event.target.value })} /></label>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(12rem,100%),1fr))] gap-3">
        <div className="grid min-w-0 gap-1.5">
          <span className="text-muted-foreground">Environment</span>
          <Choice label="Environment of the suite" className="w-full" value={form.environment} options={[{ value: '', label: 'The one in use' }, ...choices, ...(isKnown ? [] : [{ value: form.environment, label: `${form.environment}, which isn't here` }])]} onChange={(environment) => change({ environment })} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <span className="text-muted-foreground">When a request fails</span>
          <Choice label="When a request fails" className="w-full" value={form.onFailure} options={[{ value: 'stop', label: 'Stop the suite' }, { value: 'continue', label: 'Go on with the next' }]} onChange={(onFailure) => change({ onFailure })} />
        </div>
      </div>
      <section className="grid gap-2">
        <h2 className="font-semibold">Requests, in the order they are sent</h2>
        <ol className="rounded-md border">
          {form.requests.map(({ id }, index) => {
            const request = known.get(id) ?? { id, name: id, isGone: true };
            return (
              <li
                key={index}
                onDragOver={(event) => { if (dragged === null) return; event.preventDefault(); setOver(index); }}
                onDrop={() => { if (dragged !== null) move(dragged, index); setDragged(null); setOver(null); }}
                className={cn('flex h-10 items-center gap-2 px-2 not-first:border-t', dragged === index && 'opacity-50', over === index && dragged !== null && dragged !== index && (dragged > index ? 'shadow-[0_-2px_0_var(--brand)]' : 'shadow-[0_2px_0_var(--brand)]'))}
              >
                <button
                  type="button" draggable aria-label={`Move ${request.name}, which is number ${index + 1}. Use the arrow keys.`} title="Drag, or use the arrow keys" className="cursor-grab rounded-sm p-1 text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; setDragged(index); }} onDragEnd={() => { setDragged(null); setOver(null); }}
                  onKeyDown={(event) => {
                    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                    if (!step) return;
                    event.preventDefault();
                    // The focus goes along with the request
                    const rows = event.currentTarget.closest('ol')!.querySelectorAll<HTMLElement>('[draggable]');
                    move(index, index + step);
                    rows[index + step]?.focus();
                  }}
                ><GripVertical className="size-4" /></button>
                <span className="w-5 shrink-0 text-right text-muted-foreground">{index + 1}</span>
                {request.isGone ? <TriangleAlert className="size-4 w-9 shrink-0 text-warning" /> : <Method method={request.method} className="w-9 shrink-0" />}
                <span className={cn('min-w-0 truncate', request.isGone && 'text-warning')}>{request.isGone ? `${request.name} isn't there any more` : request.name}</span>
                <Flow id={id} context={context} />
                <Button variant="ghost" size="icon-sm" className={cn('shrink-0', !context.saves.get(id)?.length && !context.uses.get(id)?.length && 'ml-auto')} aria-label={`Leave out ${request.name}, number ${index + 1}`} title={form.requests.length === 1 ? 'A suite needs a request' : 'Leave it out'} disabled={form.requests.length === 1} onClick={() => setRequests(form.requests.filter((_, i) => i !== index))}><X /></Button>
              </li>
            );
          })}
        </ol>
        <Button variant="ghost" size="sm" className="justify-self-start text-brand hover:text-brand" onClick={() => setIsAdding(true)}><Plus /> Add requests</Button>
      </section>
      <p className="text-xs text-muted-foreground">Saved in the project as <span className="font-mono">{suite.path}</span>. Every PingPong client can run it.</p>
      <PickDialog key={String(isAdding)} isOpen={isAdding} title={`Add requests to ${form.name}`} action="Add" collection={collection} context={context} onClose={() => setIsAdding(false)} onDone={(requests) => setRequests([...form.requests, ...requests])} />
    </div>
  );
}

/** Asks for some requests, and for a name if there is none yet */
function PickDialog({ isOpen, title, action, withName, collection, context, onClose, onDone }: { isOpen: boolean; title: string; action: string; withName?: boolean; collection: any; context: Context; onClose: () => void; onDone: (requests: { id: string }[], name: string) => void }) {
  const all = allRequests(collection);
  const [name, setName] = useState('');
  const [leftOut, setLeftOut] = useState<string[]>(() => all.map(({ id }) => id));
  const chosen = all.filter(({ id }) => !leftOut.includes(id));
  const isReady = !!chosen.length && (!withName || !!name.trim());
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <form className="grid min-w-0 gap-4" onSubmit={(event) => { event.preventDefault(); if (!isReady) return; onDone(chosen.map(({ id }) => ({ id })), name.trim()); onClose(); }}>
          <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
          {withName && <label className="grid gap-1.5"><span className="text-muted-foreground">Name</span><Input autoFocus value={name} placeholder="Checkout" onChange={(event) => setName(event.target.value)} /></label>}
          <div className="grid gap-1.5">
            <span className="text-muted-foreground">Requests{withName && '. You can change their order afterwards'}</span>
            <div className="max-h-[45vh] overflow-y-auto rounded-md border p-2"><Picker node={collection} context={context} leftOut={leftOut} onChange={setLeftOut} /></div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={!isReady}>{action}{chosen.length ? ` ${withName ? 'with ' : ''}${plural(chosen.length)}` : ''}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
