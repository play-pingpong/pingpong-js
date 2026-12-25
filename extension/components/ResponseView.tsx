import React, { useMemo, useState } from 'react';
import { CheckCircle2, Copy, Download, Ellipsis, Filter, WrapText, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { JSONPath } from '@pingpong-js/core';
import { cn } from 'cn';
import type { RequestTab } from '../hooks/useTabs';
import { fromBase64 } from '../utils/bytes';
import type { ResponseData } from '../utils/draft';
import { formatJson } from '../utils/json';
import { keysOf } from '../utils/shortcuts';
import { Count, EmptyState, StatusBadge, download, formatSize, formatTime, messageOf } from './bits';
import CodeEditor from './CodeEditor';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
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

export default function ResponseView({ tab, isNarrow }: { tab: RequestTab; isNarrow?: boolean }) {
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
        <EmptyState className="flex-1" title="Waiting for the response"><span className="size-2 animate-ping rounded-full bg-brand" /></EmptyState>
      ) : !response ? (
        <EmptyState className="flex-1" title="Send a request. See what comes back.">{!isNarrow && <p>Press {keysOf('send')} to send from anywhere.</p>}</EmptyState>
      ) : response.error ? (
        <div role="alert" className="m-4 rounded-md bg-destructive-muted p-4">
          <p className="font-medium text-destructive">{response.error.title}</p>
          <p className="mt-1">{response.error.message}</p>
        </div>
      ) : (
        <Content key={response.timestamp} response={response} isRaw={!!tab.isRaw} isNarrow={isNarrow} />
      )}
    </section>
  );
}

function Content({ response, isRaw, isNarrow }: { response: ResponseData; isRaw: boolean; isNarrow?: boolean }) {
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

  const isFile = !!response.base64 && !response.body;
  const type = String(response.headers['content-type'] ?? '').split(';')[0];
  const extension = isFile ? /\/(?:x-)?(\w{2,5})$/.exec(type)?.[1] ?? 'bin' : { json: 'json', xml: 'xml', text: 'txt' }[language];
  const save = () => download(`response.${extension}`, response.base64 ? fromBase64(response.base64) : response.body, 'application/octet-stream');
  return (
    <Tabs value={section} onValueChange={(value) => setSection(String(value))} className="min-h-0 flex-1">
      <div className="flex shrink-0 items-center border-b pr-2">
        <TabsList className="min-w-0 flex-1 border-0">
          <TabsTrigger value="body">Body</TabsTrigger>
          <TabsTrigger value="headers">Headers <Count>{headers.length}</Count></TabsTrigger>
          {!!cookies.length && <TabsTrigger value="cookies">Cookies <Count>{cookies.length}</Count></TabsTrigger>}
          {!!response.assertions?.length && (
            <TabsTrigger value="assertions">Assertions <span className={cn('rounded-sm px-1.5 text-xs leading-5', failed ? 'bg-destructive-muted text-destructive' : 'bg-success-muted text-success')}>{response.assertions.filter(({ passed }) => passed).length}/{response.assertions.length}</span></TabsTrigger>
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
        {isFiltering && language === 'json' && !isRaw && (
          <div className="border-b px-4 py-2">
            <Input autoFocus aria-label="JSON path" className="font-mono" placeholder="$.items[0].sku" value={path} onChange={(event) => setPath(event.target.value)} />
            {problem && <p role="status" className="mt-1 text-destructive">{problem}</p>}
          </div>
        )}
        {response.body ? (
          <CodeEditor label="Response body" className="min-h-0 flex-1" language={isRaw ? 'text' : language} value={text} wrap={isNarrow || wrap} />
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
