import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Folder, Play, Send } from 'lucide-react';
import type { ProjectAssertion, ProjectField } from '@pingpong-js/core';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useAutosave } from '../hooks/useAutosave';
import type { Environment } from '../hooks/useEnvironments';
import { usePreviewOf } from '../hooks/usePreview';
import { useStored } from '../hooks/useStored';
import type { ScreenTab } from '../hooks/useTabs';
import { toProjectAssertion } from '../utils/assertions';
import { notSentByBrowser } from '../utils/browserHeaders';
import type { Auth } from '../utils/draft';
import { allFolders, allRequests, authUses, changeItems, defaultsOf, foldersIn, parentsOf, requestsIn, sendingAround, sendingOf, settingsOf, withSending, type AuthUse, type Sending } from '../utils/project';
import { RUNS, type PastRun } from '../utils/runs';
import { suitesOf } from '../utils/suites';
import { isSecretName, needsOf } from '../utils/variables';
import AssertionsPanel from './AssertionsPanel';
import AuthEditor, { labelOf } from './AuthEditor';
import { Count, EmptyState, Method, formatTime } from './bits';
import Choice from './Choice';
import { useCollectionActions } from './CollectionTree';
import { askText } from './Dialogs';
import FieldTable from './FieldTable';
import { FormRow } from './RequestEditor';
import { whenOf } from './RunResults';
import SendingSettings from './SendingSettings';
import SuitesEditor from './SuitesEditor';
import VariableTable from './VariableTable';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface Form { name: string; description: string; environment: string; auth: Auth; headers: ProjectField[]; variables: Environment['variables']; settings: Sending; assertions: ProjectAssertion[] }
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const readForm = (node: any): Form => ({
  name: node.name, description: node.description ?? '', environment: node.environment ?? '', ...defaultsOf(node), assertions: (node.assertions ?? []).map(toProjectAssertion),
});
/** Only what was changed goes into the item. The rest stays as its file has it. */
function withForm(node: any, before: Form, next: Form): any {
  const changed = (key: keyof Form) => !same(before[key], next[key]);
  return {
    ...node,
    ...(changed('name') && next.name.trim() && { name: next.name.trim() }),
    ...(changed('description') && { description: next.description }),
    ...(changed('environment') && { environment: next.environment || undefined }),
    ...((changed('auth') || changed('headers') || changed('settings')) && { defaults: { ...node.defaults, ...(changed('auth') && { auth: next.auth }), ...(changed('headers') && { headers: next.headers }), ...(changed('settings') && { settings: next.settings }) } }),
    ...(changed('variables') && { variables: next.variables }),
    ...(changed('assertions') && { assertions: next.assertions }),
  };
}

type Section = 'overview' | 'auth' | 'headers' | 'variables' | 'checks' | 'suites';

/** The settings of a collection or a folder. They apply to every request in it. */
export default function CollectionView({ tab, isNarrow }: { tab: Extract<ScreenTab, { kind: 'collection' }>; isNarrow: boolean }) {
  const { collections } = useApp();
  const collection: any = collections.find(({ id }) => id === tab.collectionId);
  const node = tab.folderId ? collection && allFolders(collection).find(({ id }) => id === tab.folderId) : collection;
  return node ? <Settings collection={collection} node={node} show={tab.show} isNarrow={isNarrow} /> : null;
}

function Settings({ collection, node, show, isNarrow }: { collection: any; node: any; show?: { section: Section }; isNarrow: boolean }) {
  const { updateCollections } = useApp();
  const { exportCollection, openRunner } = useCollectionActions();
  const isFolder = node !== collection;
  const [section, setSection] = useState<Section>('overview');
  useEffect(() => { if (show) setSection(show.section); }, [show]);
  const saved = readForm(node);
  const [form, change] = useAutosave(saved, (next) => updateCollections((all) => all.map((item) => {
    if (item.id !== collection.id) return item;
    const edit = (current: any) => withForm(current, saved, next);
    return { ...(isFolder ? changeItems(item, (entry) => [entry.id === node.id ? edit(entry) : entry]) : edit(item)), updatedAt: Date.now() };
  })));
  const suites = useMemo(() => (isFolder ? 0 : countSuites(collection)), [collection, isFolder]);

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [section]);

  const hasAuth = !['none', 'inherit'].includes(form.auth.type);
  const trigger = (value: Section, label: string, count = 0, isSet = false) => (
    <TabsTrigger value={value}>{label} {!!count && <Count>{count}</Count>}{isSet && <span className="size-1.5 rounded-full bg-brand" aria-label="is set" />}</TabsTrigger>
  );
  const pane = 'max-w-3xl p-4';
  const inIt = isFolder ? 'this folder' : 'this collection';
  const actions = !isFolder && (
    <>
      <Button variant="outline" onClick={() => exportCollection(collection)}><Download /> Export</Button>
      <Button onClick={() => openRunner(collection)}><Play /> Run</Button>
    </>
  );
  return (
    <Tabs value={section} onValueChange={(value) => setSection(value as Section)} className="h-full">
      <header className="flex min-h-14 shrink-0 flex-wrap items-center gap-2 px-4 pt-2">
        <h1 className={cn('mr-auto min-w-0 truncate font-semibold', isNarrow ? 'text-base' : 'text-lg')}>
          {node.name}{' '}{isFolder && <span className="pl-1 text-sm font-normal text-muted-foreground">in {parentsOf(collection, node.id).reverse().map(({ name }) => name).join(' / ')}</span>}
        </h1>
        {!isNarrow && actions}
      </header>
      <TabsList ref={listRef} className="px-1">
        {trigger('overview', 'Overview')}
        {trigger('auth', 'Auth', 0, hasAuth)}
        {trigger('headers', 'Headers', form.headers.filter(({ name, disabled }) => name && !disabled).length)}
        {trigger('variables', 'Variables', form.variables.filter(({ key }) => key).length)}
        {trigger('checks', 'Checks', form.assertions.length)}
        {!isFolder && trigger('suites', 'Suites', suites)}
      </TabsList>
      <TabsContent value="overview" className="overflow-y-auto">
        <Halves isNarrow={isNarrow} side={<><LastRun collection={collection} node={node} /><Needs collection={collection} node={node} /></>}>
          <FormRow label="Name"><Input value={form.name} onChange={(event) => change({ name: event.target.value })} /></FormRow>
          <FormRow label="Description">
            <textarea rows={3} className="resize-y rounded-md border border-input bg-transparent px-3 py-2 outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" value={form.description} onChange={(event) => change({ description: event.target.value })} />
          </FormRow>
          {!isFolder && <EnvironmentOf value={form.environment} onChange={(environment) => change({ environment })} />}
          <SendingSettings value={form.settings} around={sendingAround(isFolder ? collection : undefined, node.id)} onChange={(settings) => change({ settings })} />
          <OwnSending collection={collection} node={node} settings={form.settings} />
          <Folders collection={collection} node={node} isNarrow={isNarrow} />
        </Halves>
      </TabsContent>
      <TabsContent value="auth" className="overflow-y-auto">
        <AuthSection collection={collection} node={node} auth={form.auth} isFolder={isFolder} isNarrow={isNarrow} onChange={(auth) => change({ auth })} />
      </TabsContent>
      <TabsContent value="headers" className="overflow-y-auto">
        <div className={cn(pane, 'grid gap-3')}>
          <p className="text-muted-foreground">Sent with every request in {inIt}, unless the request{isFolder ? '' : ' or its folder'} has a header with the same name.</p>
          <FieldTable
            label="Header"
            fields={form.headers.map(({ name, value, disabled }) => ({ name, value, enabled: !disabled }))}
            onChange={(fields) => change({ headers: fields.map(({ name, value, enabled }, index) => {
              const { disabled: _disabled, ...rest } = (fields.length >= form.headers.length && form.headers[index]) || {} as ProjectField;
              return { ...rest, name, value, ...(!enabled && { disabled: true }) };
            }) })}
          />
          <NotSent names={form.headers.filter(({ disabled }) => !disabled).map(({ name }) => name)} />
        </div>
      </TabsContent>
      <TabsContent value="variables" className="overflow-y-auto">
        <div className={cn(pane, 'grid gap-3')}>
          <p className="text-muted-foreground">For the requests in {inIt}. These come before variables with the same name in {isFolder ? 'the collection and in environments' : 'the workspace\'s environments'}. Secret values stay on this device.</p>
          <VariableTable variables={form.variables} onChange={(variables) => change({ variables })} />
        </div>
      </TabsContent>
      <TabsContent value="checks" className="overflow-y-auto">
        <div className={cn(pane, 'grid gap-3')}>
          <p className="text-muted-foreground">Checked after every request in {inIt} when the collection runs. A request you send alone only has its own checks.</p>
          <AssertionsPanel assertions={form.assertions} onChange={(assertions) => change({ assertions })} />
        </div>
      </TabsContent>
      {!isFolder && <TabsContent value="suites" className="overflow-y-auto"><SuitesEditor collection={collection} isNarrow={isNarrow} /></TabsContent>}
      {isNarrow && actions && <footer className="flex shrink-0 gap-2 border-t bg-card p-3 *:flex-1">{actions}</footer>}
    </Tabs>
  );
}

function countSuites(collection: any): number {
  try {
    return suitesOf(collection).size;
  } catch (error) {
    console.error('Failed to read the suites:', error);
    return 0;
  }
}

/** Something to change, and next to it what that means */
const Halves = ({ isNarrow, side, children }: { isNarrow: boolean; side: React.ReactNode; children: React.ReactNode }) => (
  <div className={cn(!isNarrow && 'grid min-h-full grid-cols-[minmax(0,1fr)_minmax(18rem,2fr)] lg:grid-cols-[minmax(0,6fr)_minmax(18rem,5fr)]')}>
    <div className="grid content-start gap-6 p-4">{children}</div>
    <div className={cn('grid content-start gap-7 p-4', isNarrow ? 'border-t' : 'border-l')}>{side}</div>
  </div>
);

export const NotSent = ({ names }: { names: string[] }) => {
  const replaced = notSentByBrowser(names);
  return replaced.length ? <p role="status" className="text-warning">This browser doesn't let PingPong set {replaced.join(', ')}. It leaves {replaced.length === 1 ? 'it' : 'them'} out or sends its own.</p> : null;
};

function EnvironmentOf({ value, onChange }: { value: string; onChange: (environment: string) => void }) {
  const { environments } = useApp();
  return (
    <div className="grid max-w-md gap-1.5">
      <span className="text-muted-foreground">Environment</span>
      <Choice label="Environment" className="w-full" value={value} options={[{ value: '', label: 'The one in use' }, ...environments.map(({ name }) => ({ value: name, label: `Always ${name}` }))]} onChange={onChange} />
      <span className="text-xs text-muted-foreground">Choose one to always send this collection's requests with it.</span>
    </div>
  );
}

/** Requests that set these themselves don't notice what is set here, so this says which, and can change that */
function OwnSending({ collection, node, settings }: { collection: any; node: any; settings: Sending }) {
  const { updateCollections } = useApp();
  const requests = useMemo(() => allRequests(node).map((request) => ({ id: request.id as string, name: request.name as string, own: sendingOf(settingsOf(request)) })), [node]);
  const isIn = ({ own }: { own: Sending }) => (settings.timeout !== undefined && own.timeout !== undefined) || (settings.followRedirects !== undefined && own.followRedirects !== undefined);
  const others = requests.filter(isIn);
  if (!others.length) return null;
  const ids = new Set(others.map(({ id }) => id));
  const use = () => updateCollections((all) => all.map((item) => (item.id !== collection.id ? item : changeItems(item, (entry) => {
    if (!ids.has(entry.id)) return [entry];
    const { timeout, followRedirects } = sendingOf(settingsOf(entry));
    return [{ ...entry, updatedAt: Date.now(), requestSettings: withSending(settingsOf(entry), { ...(settings.timeout === undefined && { timeout }), ...(settings.followRedirects === undefined && { followRedirects }) }) }];
  }))));
  return (
    <div className="flex max-w-md flex-wrap items-center gap-2 text-muted-foreground">
      <span className="min-w-0 flex-1 basis-48" title={others.map(({ name }) => name).join(', ')}>{others.length === 1 ? `${others[0].name} sets its own.` : `${others.length} requests set their own.`}</span>
      <Button variant="outline" size="sm" onClick={() => void use()}>Use this for {others.length === 1 ? 'it' : 'them'} too</Button>
    </div>
  );
}

const useLastRun = (collectionId: string): PastRun | undefined => {
  const { value } = useStored<PastRun[]>(RUNS, []);
  return useMemo(() => value.filter((run) => run.collectionId === collectionId).sort((a, b) => b.at - a.at)[0], [value, collectionId]);
};
const table = 'w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-md border text-left [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_td+td]:border-l [&_th]:px-3 [&_th]:py-2 [&_th]:font-normal [&_th]:text-muted-foreground [&_th+th]:border-l';

function Folders({ collection, node, isNarrow }: { collection: any; node: any; isNarrow: boolean }) {
  const { openScreen } = useApp();
  const last = useLastRun(collection.id);
  const folders = foldersIn(node);
  const count = allRequests(node).length;
  const lastOf = (ids: string[]) => {
    const items = last?.items.filter(({ id }) => ids.includes(id)) ?? [];
    const countOf = (outcome: string) => items.filter((item) => item.outcome === outcome).length;
    if (!items.length) return <span className="text-muted-foreground">Not run</span>;
    if (countOf('failed')) return <span className="text-destructive">{countOf('failed')} failed</span>;
    return countOf('not sent') ? <span className="text-muted-foreground">{countOf('not sent')} not sent</span> : <span className="text-success">Passed</span>;
  };
  return (
    <section className="grid gap-2">
      <h2 className="flex justify-between font-semibold">Folders <span className="font-normal text-muted-foreground">{count} {count === 1 ? 'request' : 'requests'}</span></h2>
      {folders.length ? (
        <table className={table}>
          <thead><tr><th className="w-[40%]">Folder</th><th>Requests</th>{!isNarrow && <th>Checks</th>}<th>Last run</th></tr></thead>
          <tbody>
            {folders.map((folder) => {
              const requests = allRequests(folder);
              return (
                <tr key={folder.id}>
                  <td className="p-0!"><button type="button" title={`Open the settings of ${folder.name}`} className="flex w-full items-center gap-2 px-3 py-2 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={() => openScreen({ kind: 'collection', collectionId: collection.id, folderId: folder.id })}><Folder className="size-4 shrink-0 text-muted-foreground" /><span className="truncate">{folder.name}</span></button></td>
                  <td>{requests.length}</td>
                  {!isNarrow && <td>{requests.reduce((sum, { assertions }) => sum + (assertions?.length ?? 0), 0)}</td>}
                  <td>{lastOf(requests.map(({ id }) => id))}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : <p className="text-muted-foreground">No folders in it.</p>}
    </section>
  );
}

function LastRun({ collection, node }: { collection: any; node: any }) {
  const { openScreen } = useApp();
  const last = useLastRun(collection.id);
  const ids = allRequests(node).map(({ id }) => id);
  const items = last?.items.filter(({ id }) => ids.includes(id)) ?? [];
  const parts = ([['passed', 'text-success'], ['failed', 'text-destructive'], ['not sent', 'text-muted-foreground']] as const).map(([outcome, tone]) => [outcome, tone, items.filter((item) => item.outcome === outcome).length] as const).filter(([, , count]) => count);
  return (
    <section className="grid gap-1.5">
      <h2 className="flex items-baseline justify-between gap-3 font-semibold">Last run {last && <button type="button" className="rounded-sm font-normal text-brand underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => openScreen({ kind: 'runner', collectionId: collection.id, show: { past: last.id } })}>Open the results</button>}</h2>
      {!last ? <p className="text-muted-foreground">This collection hasn't run yet.</p> : (
        <>
          <p className="flex flex-wrap gap-x-3 text-base font-semibold">{parts.length ? parts.map(([outcome, tone, count]) => <span key={outcome} className={tone}>{count} {outcome}</span>) : <span className="text-muted-foreground">None of these requests were in it</span>}</p>
          <p className="text-muted-foreground">{whenOf(last.at)}, on {last.environment}. Took {formatTime(last.took)}.</p>
        </>
      )}
    </section>
  );
}

/** The variables that its requests use, with what they are now, and a way to give a value to those that have none */
function Needs({ collection, node }: { collection: any; node: any }) {
  const { environments, placeOf, sendSaved, keepInEnvironment } = useApp();
  const [sending, setSending] = useState('');
  const place = placeOf(collection.id);
  const needs = useMemo(() => needsOf(collection, allRequests(node), { ...place, collection, environments }), [collection, node, environments, place.saved, place.inUse]);
  const missing = needs.filter(({ found }) => !found);
  if (!needs.length) return null;
  const type = async (name: string) => {
    const value = await askText({ title: `Value of ${name}`, label: `In ${place.inUse}`, action: 'Save' });
    if (value) await keepInEnvironment(collection.id, { [name]: value }, { isSecret: isSecretName(name) });
  };
  const send = async (request: any) => {
    setSending(request.id);
    await sendSaved(collection.id, request).finally(() => setSending(''));
  };
  return (
    <section className="grid gap-3">
      <h2 className="flex justify-between font-semibold">Values it needs {!!missing.length && <span className="font-normal text-warning">{missing.length} missing</span>}</h2>
      <table className={table}>
        <thead><tr><th>Variable</th><th>Now</th><th>From</th></tr></thead>
        <tbody>
          {needs.map(({ name, found, saver }) => (
            <tr key={name}>
              <td className="truncate font-mono text-[13px] text-code-variable" title={name}>{name}</td>
              <td className="truncate" title={found && !found.isSecret && !isSecretName(name) ? String(found.value) : undefined}>{!found ? <span className="text-warning">No value</span> : found.isSecret || isSecretName(name) ? '\u2022'.repeat(8) : typeof found.value === 'string' ? found.value : JSON.stringify(found.value)}</td>
              <td className="break-words text-muted-foreground">{found?.saved || (!found && saver) ? `Saved by ${found?.from ?? saver.name}` : found?.from}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {missing.map(({ name, saver }) => (
        <div key={name} className="flex flex-wrap items-center gap-2">
          {missing.length > 1 && <span className="mr-1 font-mono text-[13px] text-code-variable">{name}</span>}
          {saver && <Button variant="outline" size={missing.length > 1 ? 'sm' : 'default'} disabled={!!sending} onClick={() => void send(saver)}><Send /> {sending === saver.id ? 'Sending' : 'Send'} {saver.name}</Button>}
          <Button variant="ghost" size={missing.length > 1 ? 'sm' : 'default'} onClick={() => void type(name)}>Type a value</Button>
        </div>
      ))}
    </section>
  );
}

function AuthSection({ collection, node, auth, isFolder, isNarrow, onChange }: { collection: any; node: any; auth: Auth; isFolder: boolean; isNarrow: boolean; onChange: (auth: Auth) => void }) {
  const { updateCollections } = useApp();
  const isInherited = isFolder && ['none', 'inherit'].includes(auth.type);
  // Any address will do, because only what the auth adds is shown
  const preview = usePreviewOf({ method: 'GET', url: 'https://example.com/', headers: {}, auth: isInherited ? { type: 'inherit' } : auth, body: '' } as any, { collectionId: collection.id, folderId: isFolder ? node.id : undefined });
  const { using, others } = useMemo(() => authUses(collection, node), [collection, node]);
  const isSet = !['none', 'inherit'].includes(auth.type);
  const open = others.filter(({ type, method }) => type === 'none' && method);
  const use = (ids: string[]) => updateCollections((all) => all.map((item) => (item.id === collection.id ? changeItems(item, (entry) => [ids.includes(entry.id) ? { ...entry, auth: { type: 'inherit' }, updatedAt: Date.now() } : entry]) : item)));
  const countOf = (list: AuthUse[]) => list.reduce((sum, { count }) => sum + count, 0);
  const total = countOf(using) + countOf(others);
  const row = ({ id, name, method, count, type, from }: AuthUse, isUser: boolean) => (
    <li key={id} className="flex min-h-9 items-center gap-2 px-3 py-1 not-first:border-t">
      {method ? <Method method={method} className="w-9 shrink-0" /> : <Folder className="size-4 shrink-0 text-muted-foreground" />}
      <span className="min-w-0 truncate">{name}</span>
      <span className="ml-auto shrink-0 text-muted-foreground">{isUser ? !method && `${count} ${count === 1 ? 'request' : 'requests'}` : `${labelOf(type)}${from ? `, from ${from}` : method ? '' : ', set in the folder'}`}</span>
      {!isUser && method && type === 'none' && <Button variant="ghost" size="sm" className="-mr-2" onClick={() => void use([id])}>Use it</Button>}
    </li>
  );
  const side = isSet && !!total && (
    <>
      <section className="grid gap-2">
        <h2 className="flex justify-between font-semibold">Who uses it <span className="font-normal text-muted-foreground">{countOf(using)} of {total} {total === 1 ? 'request' : 'requests'}</span></h2>
        {using.length ? <ul className="rounded-md border">{using.map((item) => row(item, true))}</ul> : <p className="text-muted-foreground">No request yet. A request uses it when its own auth is "{labelOf('inherit')}".</p>}
      </section>
      {!!others.length && (
        <section className="grid gap-2">
          <h2 className="flex justify-between font-semibold">Who doesn't <span className="font-normal text-muted-foreground">{countOf(others)} {countOf(others) === 1 ? 'request' : 'requests'}</span></h2>
          <ul className="rounded-md border">{others.map((item) => row(item, false))}</ul>
          {open.length > 1 && <Button variant="outline" className="justify-self-start" onClick={() => void use(open.map(({ id }) => id))}>Use it for all {open.length} without auth</Button>}
        </section>
      )}
      {!isFolder && !!foldersIn(node).length && <p className="text-xs text-muted-foreground">A folder has its own auth, headers, variables and checks. Open its settings to change them for its requests only.</p>}
    </>
  );
  const editor = (
    <>
      <p className="text-muted-foreground">{isFolder ? 'Every request in this folder can use this.' : 'Every request can use this, unless its folder sets something else.'}</p>
      <AuthEditor auth={isInherited ? { ...auth, type: 'inherit' } : auth} place={{ kind: isFolder ? 'folder' : 'collection', collectionId: collection.id, id: node.id, name: node.name }} preview={preview} onChange={onChange} />
      {isSet && <p className="text-xs text-muted-foreground">A token, key or password typed here stays on this device, and exports leave it out.</p>}
    </>
  );
  if (!requestsIn(node).length && !foldersIn(node).length) return <div className="grid content-start gap-6 p-4">{editor}<EmptyState title="There are no requests in it yet" /></div>;
  return side ? <Halves isNarrow={isNarrow} side={side}>{editor}</Halves> : <div className="grid content-start gap-6 p-4">{editor}</div>;
}
