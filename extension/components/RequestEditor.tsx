import React, { useEffect, useRef, useState } from 'react';
import { Copy, Download, Ellipsis, Plus, Save, Send, SlidersHorizontal, Square, Terminal } from 'lucide-react';
import toast from 'react-hot-toast';
import type { EditorView } from '@codemirror/view';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { isDirty, type RequestTab } from '../hooks/useTabs';
import { notSentByBrowser } from '../utils/browserHeaders';
import { fromCurl, toCurl } from '../utils/curl';
import { Draft, queryFields, toRequest, withQuery } from '../utils/draft';
import { withInherited } from '../utils/project';
import type { Preview } from '../utils/send';
import { isDialogOpen, keysOf, shortcutOf, type ShortcutId } from '../utils/shortcuts';
import { Count, Method, messageOf } from './bits';
import AfterResponse from './AfterResponse';
import AuthEditor, { Origins } from './AuthEditor';
import BodyEditor from './BodyEditor';
import Choice from './Choice';
import CodeEditor from './CodeEditor';
import CurlDialog from './CurlDialog';
import FieldTable from './FieldTable';
import SaveDialog from './SaveDialog';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map((value) => ({ value, label: <Method method={value} className="text-sm" /> }));

/** Method, address, Send and Save */
export function UrlBar({ tab, isNarrow }: { tab: RequestTab; isNarrow?: boolean }) {
  const { updateDraft, send, cancel, saveTab } = useApp();
  const urlRef = useRef<EditorView | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { draft } = tab;

  const save = async () => {
    if (!tab.requestId) return setIsSaving(true);
    if (!isDirty(tab)) return;
    try {
      await saveTab(tab);
      toast.success('Request saved');
    } catch (error) {
      toast.error(messageOf(error));
    }
  };

  const barRef = useRef<HTMLDivElement>(null);
  const actions = useRef<Partial<Record<ShortcutId, () => unknown>>>({});
  actions.current = { save, send: () => send(tab), address: () => urlRef.current?.focus() };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = actions.current[shortcutOf(event)!];
      // In the side panel a list can be in front of the request
      if (!action || isDialogOpen() || !barRef.current?.offsetParent) return;
      event.preventDefault();
      event.stopPropagation();
      void action();
    };
    // Before the editors see the key, because they would add a line for Cmd+Enter
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  return (
    <div ref={barRef} className={cn('flex gap-2', isNarrow && 'flex-wrap')}>
      <div className={cn('flex min-w-0 flex-1 items-center rounded-md border border-input bg-card focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40', isNarrow && 'basis-full')}>
        <Choice label="Method" value={draft.method} options={METHODS} onChange={(method) => updateDraft(tab.id, { method })} className="h-9 rounded-r-none border-0 border-r border-input dark:bg-transparent" />
        <CodeEditor
          isSingleLine
          label="Address"
          className="min-w-0 flex-1 px-3"
          placeholder="https://api.example.com, or paste a cURL command"
          value={draft.url}
          onChange={(url) => updateDraft(tab.id, { url, params: [...queryFields(url), ...draft.params.filter(({ enabled }) => !enabled)] })}
          onEnter={() => void send(tab)}
          onPaste={(text) => {
            const pasted = fromCurl(text);
            if (pasted) updateDraft(tab.id, pasted);
            return !!pasted;
          }}
          editorRef={urlRef}
        />
      </div>
      {tab.isSending ? (
        <Button size="lg" variant="outline" className={cn('min-w-24', isNarrow && 'flex-1')} onClick={() => cancel(tab.id)}><Square /> Cancel</Button>
      ) : (
        <Button size="lg" className={cn('min-w-24', isNarrow && 'flex-1')} disabled={!draft.url.trim()} onClick={() => void send(tab)} title={`Send (${keysOf('send')})`}><Send /> Send</Button>
      )}
      <Button variant="outline" size="icon-lg" className="relative" onClick={() => void save()} title={`${tab.requestId ? 'Save' : 'Save to a collection'} (${keysOf('save')})`} aria-label={isDirty(tab) ? 'Save changes' : 'Save'}>
        <Save />
        {isDirty(tab) && <span className="absolute top-1 right-1 size-1.5 rounded-full bg-brand" />}
      </Button>
      <SaveDialog tab={tab} isOpen={isSaving} onClose={() => setIsSaving(false)} onSave={async (target) => {
        await saveTab(tab, target);
        toast.success('Request saved');
      }} />
    </div>
  );
}

type Section = 'params' | 'auth' | 'headers' | 'body' | 'after' | 'settings';

/** Everything about a request except its address. In the side panel a section opens when it is needed. */
export function RequestSections({ tab, preview, isNarrow }: { tab: RequestTab; preview: Preview; isNarrow?: boolean }) {
  const { updateTab, updateDraft, openRequest, placeOf } = useApp();
  const { draft } = tab;
  const section = (tab.section !== undefined ? tab.section : isNarrow ? null : draft.bodyType !== 'none' ? 'body' : 'params') as Section | null;
  const setSection = (next: Section | null) => updateTab(tab.id, () => ({ section: next }));
  const [isImporting, setIsImporting] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [section]);
  const change = (changes: Partial<Draft>) => updateDraft(tab.id, changes);
  const enabled = (list: { enabled: boolean }[]) => list.filter((item) => item.enabled).length;
  const replaced = notSentByBrowser(draft.headers.filter((header) => header.enabled).map(({ name }) => name));
  const counts: Partial<Record<Section, number>> = { params: enabled(draft.params), headers: enabled(draft.headers), after: draft.assertions.length + draft.actions.length };

  const trigger = (value: Section, label: string) => (
    <TabsTrigger value={value} className="px-2" onClick={() => isNarrow && section === value && setSection(null)}>
      {label}
      {!!counts[value] && <Count>{counts[value]}</Count>}
      {value === 'body' && draft.bodyType !== 'none' && <span className="size-1.5 rounded-full bg-brand" aria-label="has content" />}
      {value === 'auth' && draft.auth.type !== 'none' && <span className="size-1.5 rounded-full bg-brand" aria-label="is set" />}
    </TabsTrigger>
  );
  const pane = 'overflow-y-auto p-4';

  return (
    <Tabs value={section} onValueChange={(value) => setSection(value as Section)} className={cn(isNarrow ? 'max-h-[60%] shrink-0' : 'h-full')}>
      <div className="flex shrink-0 border-b">
        <TabsList ref={listRef} className="min-w-0 flex-1 border-0 pl-2">
          {trigger('params', 'Params')}
          {trigger('auth', 'Auth')}
          {trigger('headers', 'Headers')}
          {trigger('body', 'Body')}
          {trigger('after', 'After response')}
          {/* Opened from the menu, so it only has a tab while it is shown */}
          {section === 'settings' && trigger('settings', 'Settings')}
        </TabsList>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="m-1" aria-label="More for this request" title="More" />}>
            <Ellipsis />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {isNarrow && <DropdownMenuItem onClick={() => openRequest()}><Plus /> New request</DropdownMenuItem>}
            <DropdownMenuItem onClick={() => setSection('settings')}><SlidersHorizontal /> Settings</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setIsImporting(true)}><Download /> Import cURL</DropdownMenuItem>
            <DropdownMenuItem disabled={!draft.url} onClick={async () => {
              await navigator.clipboard.writeText(toCurl(withInherited(toRequest(draft), placeOf(tab.collectionId).collection, tab.requestId)));
              toast.success('Copied as cURL');
            }}><Terminal /> Copy as cURL</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <TabsContent value="params" className={cn(pane, 'grid content-start gap-6')}>
        <section>
          <h2 className="mb-2 font-semibold">Query parameters</h2>
          <FieldTable label="Parameter" fields={draft.params} onChange={(params) => change({ params, url: withQuery(draft.url, params) })} />
        </section>
        {draft.url.includes('{{') && (
          <section aria-label="Sent as" className="grid gap-2">
            <h2 className="flex h-7 items-center justify-between font-semibold">
              Sent as
              {preview.url && <Button variant="ghost" size="icon-sm" aria-label="Copy the address" title="Copy" onClick={async () => { await navigator.clipboard.writeText(preview.url!); toast.success('Copied'); }}><Copy /></Button>}
            </h2>
            {preview.url
              ? <p className="rounded-md border bg-card px-3 py-2 font-mono text-[13px] break-all"><Method method={draft.method} className="text-[13px]" /> {preview.url}</p>
              : preview.error && <p role="status" className="text-warning">{preview.error}</p>}
            <Origins collectionId={tab.collectionId} id={tab.requestId} text={draft.url} />
          </section>
        )}
      </TabsContent>
      <TabsContent value="auth" className={pane}>
        <AuthEditor auth={draft.auth} place={{ kind: 'request', collectionId: tab.collectionId, id: tab.requestId, name: tab.name, method: draft.method }} preview={preview} onChange={(auth) => change({ auth })} />
      </TabsContent>
      <TabsContent value="headers" className={pane}>
        <FieldTable label="Header" fields={draft.headers} onChange={(headers) => change({ headers })} />
        {!!replaced.length && <p role="status" className="mt-3 text-warning">This browser doesn't let PingPong set {replaced.join(', ')}. It leaves {replaced.length === 1 ? 'it' : 'them'} out or sends its own.</p>}
      </TabsContent>
      <TabsContent value="body" className="flex min-h-0 flex-col">
        <BodyEditor tab={tab} onChange={change} isNarrow={isNarrow} />
      </TabsContent>
      <TabsContent value="after" className={pane}>
        <AfterResponse tab={tab} onChange={change} />
      </TabsContent>
      <TabsContent value="settings" className={pane}>
        <RequestSettings settings={draft.settings} onChange={(settings) => change({ settings })} />
      </TabsContent>
      <CurlDialog isOpen={isImporting} onClose={() => setIsImporting(false)} onImport={change} />
    </Tabs>
  );
}

export const UserAgentNote = () =>
  notSentByBrowser(['User-Agent']).length ? <p className="-mt-2 text-warning">This browser always sends its own User-Agent. Only other clients use this one, after an export.</p> : null;

export const FormRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="grid max-w-md gap-1.5">
    <span className="text-muted-foreground">{label}</span>
    {children}
  </label>
);

function RequestSettings({ settings, onChange }: { settings: Draft['settings']; onChange: (settings: Draft['settings']) => void }) {
  return (
    <div className="grid gap-4">
      <FormRow label="Timeout in milliseconds, 0 for none">
        <Input type="number" min={0} step={1000} value={settings.timeout} onChange={(event) => onChange({ ...settings, timeout: Math.max(0, event.target.valueAsNumber || 0) })} />
      </FormRow>
      <FormRow label="User-Agent">
        <Input className="font-mono" value={settings.userAgent} onChange={(event) => onChange({ ...settings, userAgent: event.target.value })} />
      </FormRow>
      <UserAgentNote />
      <label className="flex items-center gap-2">
        <Checkbox checked={settings.followRedirects} onCheckedChange={(followRedirects) => onChange({ ...settings, followRedirects })} /> Follow redirects
      </label>
      <label className="flex items-center gap-2">
        <Checkbox checked={settings.autoSaveHistory} onCheckedChange={(autoSaveHistory) => onChange({ ...settings, autoSaveHistory })} /> Save to history
      </label>
    </div>
  );
}
