import React, { useMemo, useRef, useState } from 'react';
import { Bookmark, CheckCircle2, Code, Copy, Download, Ellipsis, Filter, ListChecks, WrapText, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { JSONPath } from '@pingpong-js/core';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { tabName, type RequestTab } from '../hooks/useTabs';
import { expressionOf, jsonPath, quoteText } from '../utils/assertions';
import { fromBase64 } from '../utils/bytes';
import { compareLines } from '../utils/compare';
import type { ResponseData } from '../utils/draft';
import { formatJson } from '../utils/json';
import { valueAt, type Path } from '../utils/jsonTree';
import type { Preview } from '../utils/send';
import { keysOf } from '../utils/shortcuts';
import { newAction } from './AfterResponse';
import { Count, EmptyState, StatusBadge, dayOf, download, formatClock, formatSize, formatTime, messageOf } from './bits';
import CodeEditor from './CodeEditor';
import { linesOf } from './CompareView';
import { valueClicks } from './editorExtensions';
import ResponseProblem, { Waiting } from './ResponseProblem';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

type Language = 'json' | 'xml' | 'text';
export const languageOf = ({ headers, body }: Pick<ResponseData, 'headers' | 'body'>): Language => {
  const type = String(headers['content-type'] ?? '');
  if (/\b(xml|html)\b/i.test(type)) return 'xml';
  try {
    JSON.parse(body);
    return 'json';
  } catch {
    return 'text';
  }
};

const cookiesIn = ({ headers }: ResponseData): string[] => [headers['set-cookie'] ?? []].flat();

export default function ResponseView({ tab, preview, isNarrow }: { tab: RequestTab; preview: Preview; isNarrow?: boolean }) {
  const { response, isSending } = tab;
  return (
    <section aria-label="Response" aria-busy={isSending} className="flex h-full min-h-0 flex-col">
      <header className="flex h-10 shrink-0 items-center gap-3 border-b px-4">
        <h2 className="mr-auto font-semibold">Response</h2>
        {response && !isSending && (
          <>
            <StatusBadge {...response} />
            {!response.error && <span className="whitespace-nowrap text-muted-foreground">{formatTime(response.time)}</span>}
            {!response.error && <span className="whitespace-nowrap text-muted-foreground">{formatSize(response.size)}</span>}
          </>
        )}
      </header>
      {isSending ? (
        <Waiting tab={tab} url={preview.url} />
      ) : !response ? (
        <EmptyState className="flex-1" title="Send a request. See what comes back.">{!isNarrow && <p>Press {keysOf('send')} to send from anywhere.</p>}</EmptyState>
      ) : response.error ? (
        <ResponseProblem tab={tab} error={response.error} />
      ) : (
        <ResponseContent key={response.timestamp} tab={tab} response={response} isRaw={!!tab.isRaw} isNarrow={isNarrow} />
      )}
    </section>
  );
}

/** What is different from the response before it to the same request */
function SinceLast({ response }: { response: ResponseData }) {
  const { history, openScreen } = useApp();
  // Very old ones have no time, and would all look like the same one
  const index = history.findIndex((item) => !!response.timestamp && item.response.timestamp === response.timestamp);
  const current = history[index];
  const last = current && history.slice(index + 1).find((item) =>
    item.request.method === current.request.method && item.request.url === current.request.url && item.environment === current.environment && !item.response.isBodyLeftOut);
  const changed = useMemo(() => {
    // Longer ones take a moment, and can still be compared from the history
    if (!last || current.response.isBodyLeftOut || last.response.body.length + current.response.body.length > 200_000) return null;
    return compareLines(linesOf(last), linesOf(current)).flatMap((row) => (row.kind === 'changed' ? [row] : []));
  }, [current?.id, last?.id]);
  if (!last || !changed) return null;
  const [only] = changed;
  const isStatusNew = last.response.status !== current.response.status;
  const isSameDay = dayOf(last.timestamp) === dayOf(current.timestamp);
  const when = isSameDay ? `at ${formatClock(last.timestamp)}` : `${dayOf(last.timestamp)}, ${formatClock(last.timestamp)}`;
  return (
    <p className="shrink-0 border-b px-4 py-1.5 text-xs text-muted-foreground">
      {isStatusNew ? `The status was ${last.response.status} ${when}. ` : changed.length ? `${changed.length} ${changed.length === 1 ? 'line' : 'lines'} changed since ${when.replace('at ', '')}. ` : `Same body as ${when}.`}
      {!isStatusNew && changed.length === 1 && only.before && <>It was <span className="font-mono text-foreground">{only.before.text.trim().replace(/,$/, '').slice(0, 60)}</span>. </>}
      {(isStatusNew || !!changed.length) && <button type="button" className="rounded-sm text-brand underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => openScreen({ kind: 'compare', items: [last.id, current.id] })}>Compare</button>}
    </p>
  );
}

/** A name for a value: its own, with what it belongs to when that says little */
function nameFor(path: Path, url: string): string {
  const words = path.filter((step): step is string => typeof step === 'string');
  const own = words.pop() ?? 'value';
  const parent = words.pop() ?? url.replace(/[?#].*$/, '').split('/').filter((part) => /^[a-z][a-z_-]*$/i.test(part) && !/^v\d/.test(part)).pop();
  const name = /^(id|name|value|key|code|type)$/i.test(own) && parent ? `${parent.replace(/ies$/, 'y').replace(/s$/, '')}_${own}` : own;
  return name.replace(/[^\w.-]+/g, '_');
}

interface Picked { path: Path; value: unknown; box: DOMRect }

/** What can be done with a value that was clicked in the response */
function ValueMenu({ tab, picked, onClose }: { tab: RequestTab; picked: Picked | null; onClose: () => void }) {
  const { updateDraft, updateTab, placeOf, saveValues } = useApp();
  // Kept while the menu fades out
  const last = useRef(picked);
  if (picked) last.current = picked;
  if (!last.current) return null;
  const { path, value, box } = last.current;
  const expression = expressionOf(path);
  const shown = typeof value === 'string' ? value : JSON.stringify(value);
  const { actions, assertions } = tab.draft;
  const showAfter = () => updateTab(tab.id, () => ({ section: 'after' }));
  const save = () => {
    const first = nameFor(path, tab.draft.url);
    let name = first;
    for (let n = 2; actions.some(({ variable }) => variable.name === name); n++) name = `${first}_${n}`;
    updateDraft(tab.id, { actions: [...actions, newAction(name, expression)] });
    saveValues(placeOf(tab.collectionId).key, tabName(tab), { [name]: value });
    showAfter();
    toast.success(`Saved as ${name}`);
  };
  const check = () => {
    updateDraft(tab.id, { assertions: [...assertions, value === null ? { expression, operator: 'isNull' } : { expression, operator: 'eq', value: typeof value === 'string' ? quoteText(value) : JSON.stringify(value) }] });
    showAfter();
  };
  const copy = async (text: string) => { await navigator.clipboard.writeText(text); toast.success('Copied'); };
  return (
    <DropdownMenu open={!!picked} onOpenChange={(open) => !open && onClose()}>
      <DropdownMenuContent anchor={{ getBoundingClientRect: () => box }} className="w-auto max-w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate font-normal"><span className="font-mono text-foreground">{jsonPath(expression)}</span> is <span className="font-mono text-foreground">{shown.slice(0, 40)}</span></DropdownMenuLabel>
          <DropdownMenuItem onClick={save}><Bookmark /> Save as a variable</DropdownMenuItem>
          <DropdownMenuItem onClick={check}><ListChecks /> Check this value</DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copy(shown)}><Copy /> Copy the value</DropdownMenuItem>
          <DropdownMenuItem onClick={() => void copy(jsonPath(expression))}><Code /> Copy the path</DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ImageView({ response, type, onSave }: { response: ResponseData; type: string; onSave: () => void }) {
  const [size, setSize] = useState('');
  const [isBroken, setIsBroken] = useState(false);
  const imageRef = useRef<HTMLImageElement>(null);
  const copy = async () => {
    try {
      // The clipboard only takes PNG
      const { naturalWidth: width, naturalHeight: height } = imageRef.current!;
      const canvas = Object.assign(document.createElement('canvas'), { width, height });
      canvas.getContext('2d')!.drawImage(imageRef.current!, 0, 0);
      const png = new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('it could not be read'))), 'image/png'));
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
      toast.success('Copied');
    } catch (error) {
      toast.error(`The image can't be copied: ${messageOf(error)}`);
    }
  };
  return (
    <>
      <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-card p-4">
        {isBroken ? <p className="text-muted-foreground">The browser can't show this image.</p>
          : <img ref={imageRef} alt="The response" className="max-h-full max-w-full object-contain" src={`data:${type};base64,${response.base64}`} onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => setSize(`${naturalWidth} by ${naturalHeight}`)} onError={() => setIsBroken(true)} />}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-4 py-2">
        <span className="mr-auto text-muted-foreground">{[type, size].filter(Boolean).join(', ')}</span>
        {!isBroken && <Button variant="ghost" onClick={() => void copy()}><Copy /> Copy image</Button>}
        <Button variant="outline" onClick={onSave}><Download /> Save to a file</Button>
      </div>
    </>
  );
}

/** The parts of a response. With the tab of its request, a click on a value saves or checks it. */
export function ResponseContent({ tab, response, isRaw = false, isNarrow }: { tab?: RequestTab; response: ResponseData; isRaw?: boolean; isNarrow?: boolean }) {
  const failed = response.assertions?.some(({ passed }) => !passed);
  const [section, setSection] = useState(failed ? 'assertions' : 'body');
  const [path, setPath] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);
  const [wrap, setWrap] = useState(false);
  const language = useMemo(() => languageOf(response), [response]);
  const cookies = cookiesIn(response);
  const headers = Object.entries(response.headers).flatMap(([name, value]) => [value].flat().map((item) => [name, item] as const));

  const { text, problem } = useMemo(() => {
    if (isRaw || language !== 'json') return { text: response.body, problem: '' };
    if (!isFiltering || !path.trim()) return { text: formatJson(response.body), problem: '' };
    try {
      const found = JSONPath.extract(JSON.parse(response.body), path);
      return { text: JSON.stringify(found, null, 2) ?? '', problem: found === undefined ? 'Nothing at this path' : '' };
    } catch (error) {
      return { text: '', problem: messageOf(error) };
    }
  }, [response.body, isRaw, language, path, isFiltering]);

  const [picked, setPicked] = useState<Picked | null>(null);
  // Paths only fit the whole body, not a part of it
  const canPick = !!tab && language === 'json' && !(isFiltering && path.trim());
  const pickable = useMemo(() => (canPick ? valueClicks((position, view) => {
    const found = valueAt(view.state.doc.toString(), position);
    const from = found && view.coordsAtPos(found.from);
    const to = found && view.coordsAtPos(found.to);
    if (found && from && to) setPicked({ path: found.path, value: found.value, box: new DOMRect(from.left, from.top, Math.max(1, to.left - from.left), from.bottom - from.top) });
  }) : []), [canPick]);

  const isFile = !!response.base64 && !response.body;
  const type = String(response.headers['content-type'] ?? '').split(';')[0];
  const extension = isFile ? /\/(?:x-)?(\w{2,5})$/.exec(type)?.[1] ?? 'bin' : { json: 'json', xml: 'xml', text: 'txt' }[language];
  const save = () => download(`response.${extension}`, response.base64 ? fromBase64(response.base64) : response.body, 'application/octet-stream');
  const isImage = isFile && /^image\//.test(type);
  return (
    <Tabs value={section} onValueChange={(value) => setSection(String(value))} className="min-h-0 flex-1">
      <div className="flex shrink-0 items-center border-b pr-2">
        <TabsList className="min-w-0 flex-1 border-0">
          <TabsTrigger value="body">{isImage ? 'Preview' : 'Body'}</TabsTrigger>
          <TabsTrigger value="headers">Headers <Count>{headers.length}</Count></TabsTrigger>
          {!!cookies.length && <TabsTrigger value="cookies">Cookies <Count>{cookies.length}</Count></TabsTrigger>}
          {!!response.assertions?.length && (
            <TabsTrigger value="assertions">Checks <span className={cn('rounded-sm px-1.5 text-xs leading-5', failed ? 'bg-destructive-muted text-destructive' : 'bg-success-muted text-success')}>{response.assertions.filter(({ passed }) => passed).length}/{response.assertions.length}</span></TabsTrigger>
          )}
        </TabsList>
        <Button variant="ghost" size="icon-sm" aria-label="Copy" title="Copy" disabled={section === 'body' && !text} onClick={async () => {
          await navigator.clipboard.writeText(section === 'headers' ? headers.map(([name, value]) => `${name}: ${value}`).join('\n') : section === 'cookies' ? cookies.join('\n') : section === 'assertions' ? response.assertions!.map(({ message }) => message).join('\n') : text);
          toast.success('Copied');
        }}><Copy /></Button>
        {section === 'body' && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="More for this response" title="More" />}><Ellipsis /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto">
              {language === 'json' && !isRaw && <DropdownMenuCheckboxItem checked={isFiltering} onCheckedChange={setIsFiltering}><Filter /> Filter by path</DropdownMenuCheckboxItem>}
              {/* Long lines always wrap where there is little room */}
              {!isNarrow && <DropdownMenuCheckboxItem checked={wrap} onCheckedChange={setWrap}><WrapText /> Wrap long lines</DropdownMenuCheckboxItem>}
              <DropdownMenuItem disabled={response.isBodyLeftOut} onClick={save}><Download /> Save to a file</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      <TabsContent value="body" className="flex min-h-0 flex-col">
        <SinceLast response={response} />
        {isFiltering && language === 'json' && !isRaw && (
          <div className="border-b px-4 py-2">
            <Input autoFocus aria-label="JSON path" className="font-mono" placeholder="$.items[0].sku" value={path} onChange={(event) => setPath(event.target.value)} />
            {problem && <p role="status" className="mt-1 text-destructive">{problem}</p>}
          </div>
        )}
        {response.body ? (
          <CodeEditor label="Response body" className="min-h-0 flex-1" language={isRaw ? 'text' : language} value={text} wrap={isNarrow || wrap} extensions={pickable} />
        ) : isImage ? (
          <ImageView response={response} type={type} onSave={save} />
        ) : isFile ? (
          <EmptyState className="flex-1" title="This response isn't text">
            <p>{[type, formatSize(response.size)].filter(Boolean).join(', ')}</p>
            <Button variant="outline" onClick={save}><Download /> Save to a file</Button>
          </EmptyState>
        ) : response.isBodyLeftOut ? (
          <EmptyState className="flex-1" title="This body was too large for the history"><p>Send the request again to see it.</p></EmptyState>
        ) : (
          <EmptyState className="flex-1" title="The response has no body" />
        )}
        {tab && <ValueMenu tab={tab} picked={picked} onClose={() => setPicked(null)} />}
      </TabsContent>
      <TabsContent value="headers" className="overflow-y-auto"><NameValueList items={headers} /></TabsContent>
      <TabsContent value="cookies" className="overflow-y-auto">
        <NameValueList items={cookies.map((cookie) => [cookie.split('=')[0], cookie.slice(cookie.indexOf('=') + 1)])} />
      </TabsContent>
      <TabsContent value="assertions" className="overflow-y-auto">
        <ul>
          {response.assertions?.map((assertion, index) => (
            <li key={index} className="flex gap-2 border-b px-4 py-2">
              {assertion.passed ? <CheckCircle2 aria-label="Passed" className="mt-0.5 size-4 shrink-0 text-success" /> : <XCircle aria-label="Failed" className="mt-0.5 size-4 shrink-0 text-destructive" />}
              <span className="min-w-0 font-mono text-[13px] break-words">{assertion.message.replace(/ ✓$/, '')}</span>
            </li>
          ))}
        </ul>
      </TabsContent>
    </Tabs>
  );
}

const NameValueList = ({ items }: { items: (readonly [string, string])[] }) => (
  <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] font-mono text-[13px]">
    {items.map(([name, value], index) => (
      <React.Fragment key={index}>
        <dt className="border-b px-4 py-2 break-words text-muted-foreground">{name}</dt>
        <dd className="border-b px-4 py-2 break-words">{value}</dd>
      </React.Fragment>
    ))}
  </dl>
);
