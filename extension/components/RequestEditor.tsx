import React, { useEffect, useRef, useState } from 'react';
import { Braces, CheckCheck, ChevronDown, Download, Plus, Save, Send, SlidersHorizontal, Terminal } from 'lucide-react';
import toast from 'react-hot-toast';
import type { EditorView } from '@codemirror/view';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { isDirty, type RequestTab } from '../hooks/useTabs';
import { notSentByBrowser } from '../utils/browserHeaders';
import { fromCurl, toCurl } from '../utils/curl';
import { BodyType, Draft, queryFields, toRequest, withBodyType, withQuery } from '../utils/draft';
import { formatJson } from '../utils/json';
import { isDialogOpen, keysOf, shortcutOf, type ShortcutId } from '../utils/shortcuts';
import { Count, Method, messageOf } from './bits';
import AssertionsPanel from './AssertionsPanel';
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
  const { updateDraft, send, saveTab } = useApp();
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
      <Button size="lg" className={cn('min-w-24', isNarrow && 'flex-1')} disabled={!draft.url.trim() || tab.isSending} onClick={() => void send(tab)} title={`Send (${keysOf('send')})`}>
        <Send /> {tab.isSending ? 'Sending' : 'Send'}
      </Button>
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

type Section = 'params' | 'auth' | 'headers' | 'body' | 'assertions' | 'settings';

/** Everything about a request except its address. In the side panel a section opens when it is needed. */
export function RequestSections({ tab, isNarrow }: { tab: RequestTab; isNarrow?: boolean }) {
  const { updateDraft, openRequest } = useApp();
  const [section, setSection] = useState<Section | null>(isNarrow ? null : tab.draft.bodyType !== 'none' ? 'body' : 'params');
  const [isImporting, setIsImporting] = useState(false);
  const { draft } = tab;
  const change = (changes: Partial<Draft>) => updateDraft(tab.id, changes);
  const enabled = (list: { enabled: boolean }[]) => list.filter((item) => item.enabled).length;
  const replaced = notSentByBrowser(draft.headers.filter((header) => header.enabled).map(({ name }) => name));
  const counts: Partial<Record<Section, number>> = { params: enabled(draft.params), headers: enabled(draft.headers), assertions: draft.assertions.length };

  const trigger = (value: Section, label: string) => (
    <TabsTrigger value={value} className={cn(isNarrow && 'px-2')} onClick={() => isNarrow && section === value && setSection(null)}>
      {label}
      {!!counts[value] && <Count>{counts[value]}</Count>}
      {value === 'body' && draft.bodyType !== 'none' && <span className="size-1.5 rounded-full bg-brand" aria-label="has content" />}
      {value === 'auth' && draft.auth.type !== 'none' && <span className="size-1.5 rounded-full bg-brand" aria-label="is set" />}
    </TabsTrigger>
  );
  const pane = 'overflow-y-auto p-4';

  return (
    <Tabs value={section} onValueChange={(value) => setSection(value as Section)} className={cn(isNarrow ? 'shrink-0' : 'h-full')}>
      <div className="flex border-b">
        <TabsList className="min-w-0 flex-1 border-0">
          {trigger('params', 'Params')}
          {trigger('auth', 'Auth')}
          {trigger('headers', 'Headers')}
          {trigger('body', 'Body')}
          {!isNarrow && trigger('assertions', 'Assertions')}
          {!isNarrow && trigger('settings', 'Settings')}
        </TabsList>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon" className="m-1" aria-label="More for this request" title="More" />}>
            <ChevronDown />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            {isNarrow && <DropdownMenuItem onClick={() => openRequest()}><Plus /> New request</DropdownMenuItem>}
            {isNarrow && <DropdownMenuItem onClick={() => setSection('assertions')}><CheckCheck /> Assertions</DropdownMenuItem>}
            {isNarrow && <DropdownMenuItem onClick={() => setSection('settings')}><SlidersHorizontal /> Settings</DropdownMenuItem>}
            <DropdownMenuItem onClick={() => setIsImporting(true)}><Download /> Import cURL</DropdownMenuItem>
            <DropdownMenuItem disabled={!draft.url} onClick={async () => {
              await navigator.clipboard.writeText(toCurl(toRequest(draft)));
              toast.success('Copied as cURL');
            }}><Terminal /> Copy as cURL</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <TabsContent value="params" className={pane}>
        <h2 className="mb-2 text-muted-foreground">Query parameters</h2>
        <FieldTable label="Parameter" fields={draft.params} onChange={(params) => change({ params, url: withQuery(draft.url, params) })} />
      </TabsContent>
      <TabsContent value="auth" className={pane}>
        <AuthEditor auth={draft.auth} canInherit={!!tab.collectionId} onChange={(auth) => change({ auth })} />
      </TabsContent>
      <TabsContent value="headers" className={pane}>
        <FieldTable label="Header" fields={draft.headers} onChange={(headers) => change({ headers })} />
        {!!replaced.length && <p role="status" className="mt-3 text-warning">This browser doesn't let PingPong set {replaced.join(', ')}. It leaves {replaced.length === 1 ? 'it' : 'them'} out or sends its own.</p>}
      </TabsContent>
      <TabsContent value="body" className="flex min-h-0 flex-col">
        <BodyEditor draft={draft} onChange={change} isNarrow={isNarrow} />
      </TabsContent>
      <TabsContent value="assertions" className={pane}>
        <p className="mb-3 text-muted-foreground">Checked after each response, and when the collection runs.</p>
        <AssertionsPanel assertions={draft.assertions} onChange={(assertions) => change({ assertions })} />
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

const AUTH_TYPES = [
  { value: 'none', label: 'No auth' },
  { value: 'inherit', label: 'From its folder or collection' },
  { value: 'bearer', label: 'Bearer token' },
  { value: 'basic', label: 'Basic auth' },
  { value: 'apikey', label: 'API key' },
] as const;

function AuthEditor({ auth, canInherit, onChange }: { auth: Draft['auth']; canInherit: boolean; onChange: (auth: Draft['auth']) => void }) {
  const text = (key: 'username' | 'password' | 'token' | 'key' | 'value', label: string, isSecret?: boolean) => (
    <FormRow label={label}>
      <Input className="font-mono" type={isSecret && !/^\{\{.*\}\}$/.test(auth[key] ?? '') ? 'password' : 'text'} autoComplete="off" value={auth[key] ?? ''} onChange={(event) => onChange({ ...auth, [key]: event.target.value })} />
    </FormRow>
  );
  return (
    <div className="grid gap-4">
      <Choice label="Type of authorization" value={auth.type} options={AUTH_TYPES.filter(({ value }) => value !== 'inherit' || canInherit || auth.type === 'inherit')} onChange={(type) => onChange({ ...auth, type, ...(type === 'apikey' && { placement: auth.placement ?? 'header' }) })} />
      {auth.type === 'none' && <p className="text-muted-foreground">Sent without credentials.</p>}
      {auth.type === 'inherit' && <p className="text-muted-foreground">Uses what the closest folder sets, or else the collection.</p>}
      {auth.type === 'bearer' && text('token', 'Token', true)}
      {auth.type === 'basic' && <>{text('username', 'User name')}{text('password', 'Password', true)}</>}
      {auth.type === 'apikey' && (
        <>
          {text('key', 'Name')}
          {text('value', 'Key', true)}
          <Choice label="Where to send the key" value={auth.placement ?? 'header'} options={[{ value: 'header', label: 'In a header' }, { value: 'query', label: 'In the address' }]} onChange={(placement) => onChange({ ...auth, placement })} />
        </>
      )}
    </div>
  );
}

const BODY_TYPES: { value: BodyType; label: string }[] = [
  { value: 'none', label: 'No body' },
  { value: 'json', label: 'JSON' },
  { value: 'form', label: 'Form' },
  { value: 'text', label: 'Text' },
  { value: 'xml', label: 'XML' },
];

function BodyEditor({ draft, onChange, isNarrow }: { draft: Draft; onChange: (changes: Partial<Draft>) => void; isNarrow?: boolean }) {
  const { method, bodyType, body, form } = draft;
  const format = () => {
    try {
      onChange({ body: formatJson(body) });
    } catch (error) {
      toast.error(`This isn't valid JSON: ${messageOf(error)}`);
    }
  };
  return (
    <>
      <div className="flex min-h-12 items-center gap-2 px-4 py-2">
        <Choice label="Type of body" value={bodyType} options={BODY_TYPES} onChange={(type) => { const { headers } = withBodyType(draft, type); onChange({ bodyType: type, headers }); }} />
        {bodyType === 'json' && <Button variant="ghost" className="ml-auto" onClick={format}><Braces /> Format</Button>}
      </div>
      {['GET', 'HEAD'].includes(method) && bodyType !== 'none' && <p className="px-4 pb-2 text-warning">{method} requests are sent without a body.</p>}
      {bodyType === 'form' && <div className="overflow-y-auto p-4 pt-0"><FieldTable label="Field" fields={form} onChange={(fields) => onChange({ form: fields })} /></div>}
      {(bodyType === 'json' || bodyType === 'text' || bodyType === 'xml') && (
        <div className={cn('min-h-0 border-t', isNarrow ? 'h-52' : 'flex-1')}>
          <CodeEditor key={bodyType} label="Body" className="h-full" language={bodyType} value={body} onChange={(text) => onChange({ body: text })} />
        </div>
      )}
    </>
  );
}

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
