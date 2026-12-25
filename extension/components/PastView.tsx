import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Pencil, RotateCw, Terminal } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { HistoryItem } from '../hooks/useHistory';
import type { ScreenTab } from '../hooks/useTabs';
import { toCurl } from '../utils/curl';
import { partRows, shortUrl } from '../utils/draft';
import { formatJson } from '../utils/json';
import { changesSince, habitOf, isSameRequest } from '../utils/past';
import { allRequests } from '../utils/project';
import { EmptyState, Method, StatusBadge, dayOf, formatClock, formatSize, formatTime } from './bits';
import { useReplay } from './HistoryList';
import { ResponseContent } from './ResponseView';
import { Button } from './ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

export const momentOf = (timestamp: string, withSeconds = false): string => `${dayOf(timestamp)}, ${formatClock(timestamp, withSeconds)}`;
/** "120 to 180 ms" */
const rangeOf = (low: number, high: number): string => {
  const [from, to] = [formatTime(low), formatTime(high)];
  return from === to ? to : `${from.slice(-2) === to.slice(-2) ? from.replace(/ \w+$/, '') : from} to ${to}`;
};
export const nameOf = ({ name, request }: HistoryItem): string => name ?? shortUrl(request.url).replace(/\?.*$/, '');

/** One request from the history: what was sent, and what came back */
export default function PastView({ tab, isNarrow }: { tab: Extract<ScreenTab, { kind: 'past' }>; isNarrow: boolean }) {
  const { history, collections, openHistoryItem, openScreen } = useApp();
  const replay = useReplay();
  // Kept, because the history lets go of its oldest requests
  const [item] = useState(() => history.find(({ id }) => id === tab.item));
  const habit = useMemo(() => item && habitOf(item, history), [item, history]);
  if (!item) return <EmptyState className="h-full" title="This request is no longer in the history" />;

  const { request, response, environment, timestamp } = item;
  const saved = allRequests(collections.find(({ id }) => id === item.collectionId) ?? {}).find(({ id }) => id === item.requestId);
  const changes = saved ? changesSince(request, saved) : [];
  const others = history.filter((other) => other.id !== item.id && isSameRequest(other, item)).slice(0, 12);
  // Oldest first, so the changes read from left to right
  const compare = (other: HistoryItem) => openScreen({ kind: 'compare', items: (other.timestamp < timestamp ? [other.id, item.id] : [item.id, other.id]) });

  const actions = (
    <>
      {!!others.length && (
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size={isNarrow ? 'icon' : 'default'} aria-label="Compare" title="Compare with another time" />}><ArrowLeftRight /> {!isNarrow && 'Compare'}</DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto">
            <DropdownMenuGroup>
              <DropdownMenuLabel>With the response of</DropdownMenuLabel>
              {others.map((other) => (
                <DropdownMenuItem key={other.id} onClick={() => compare(other)}>
                  {momentOf(other.timestamp, true)} <span className="ml-auto flex items-center gap-2 pl-4 text-muted-foreground">{other.environment !== environment && other.environment} <StatusBadge status={other.response.status} statusText="" /></span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      <Button variant="outline" onClick={() => openHistoryItem(item)}><Pencil /> Edit request</Button>
      <Button onClick={() => void replay(item)}><RotateCw /> Replay</Button>
    </>
  );
  const facts = (
    <>
      <StatusBadge {...response} />
      <span className="whitespace-nowrap text-muted-foreground">{formatTime(response.time)}</span>
      <span className="whitespace-nowrap text-muted-foreground">{formatSize(response.size)}</span>
    </>
  );
  const whatWasSent = <WhatWasSent item={item} changes={saved && changes.length ? `${saved.name} ${joinWords(changes)}.` : item.requestId && !saved ? 'The saved request was deleted.' : ''} />;

  return (
    <div className="flex h-full flex-col">
      <header className="grid shrink-0 gap-1 border-b px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className={cn('mr-auto min-w-0 font-semibold break-words', isNarrow ? 'text-base' : 'text-lg')}>{nameOf(item)}, {formatClock(timestamp)}</h1>
          {!isNarrow && actions}
        </div>
        <p className="flex flex-wrap items-center gap-x-5 gap-y-1 text-muted-foreground">
          {environment && <span className="flex items-center gap-2"><span className="size-2 rounded-full bg-success" />{environment}</span>}
          <span>{momentOf(timestamp)}</span>
          {habit && <span>Sent {habit.count} times {dayOf(timestamp) === 'Today' ? 'this' : 'that'} week, {habit.count >= 8 && 'usually '}in {rangeOf(habit.low, habit.high)}</span>}
        </p>
      </header>
      {isNarrow ? (
        <Tabs defaultValue="response" className="min-h-0 flex-1">
          <TabsList className="px-2"><TabsTrigger value="response">Response</TabsTrigger><TabsTrigger value="request">Request sent</TabsTrigger></TabsList>
          <TabsContent value="response" className="flex min-h-0 flex-col"><div className="flex h-10 shrink-0 items-center gap-3 border-b px-4">{facts}</div><ResponseContent response={response} isNarrow /></TabsContent>
          <TabsContent value="request" className="overflow-y-auto">{whatWasSent}</TabsContent>
        </Tabs>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-2">
          <section aria-label="Request sent" className="flex min-h-0 flex-col border-r">
            <h2 className="flex h-10 shrink-0 items-center border-b px-4 font-semibold">Request sent</h2>
            <div className="min-h-0 flex-1 overflow-y-auto">{whatWasSent}</div>
          </section>
          <section aria-label="Response" className="flex min-h-0 min-w-0 flex-col">
            <div className="flex h-10 shrink-0 items-center gap-3 border-b px-4"><h2 className="mr-auto font-semibold">Response</h2>{facts}</div>
            <ResponseContent response={response} />
          </section>
        </div>
      )}
      {isNarrow && <footer className="flex shrink-0 gap-2 border-t bg-card p-3 *:not-first:flex-1 *:only:flex-1">{actions}</footer>}
    </div>
  );
}

const joinWords = (parts: string[]): string => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0]);

function WhatWasSent({ item, changes }: { item: HistoryItem; changes: string }) {
  const { request, sent, timestamp } = item;
  const url = sent?.url ?? request.url;
  const headers = Object.entries(sent?.headers ?? request.headers ?? {});
  const written = request.graphql ? `${request.graphql.query}${request.graphql.variables ? `\n\n${request.graphql.variables}` : ''}` : partRows(request.multipart).filter(({ enabled }) => enabled).map(({ name, type, value }) => `${name}: ${type === 'file' ? `the file ${value}` : value}`).join('\n') || request.body;
  const raw = sent?.body ?? written;
  const body = useMemo(() => {
    try {
      return raw ? formatJson(raw) : '';
    } catch {
      return raw;
    }
  }, [raw]);
  const copy = async (text: string, what: string) => { await navigator.clipboard.writeText(text); toast.success(`${what} copied`); };
  return (
    <div className="grid gap-6 p-4">
      {!sent && <p className="rounded-md bg-muted px-3 py-2 text-muted-foreground">This is the request as it was written. Its variables were filled in when it was sent, but the history has no copy of that.</p>}
      <section className="grid gap-2">
        <h3 className="flex items-center font-semibold">
          <span className="mr-auto">Address</span>
          <Button variant="ghost" size="icon-sm" aria-label="Copy as cURL" title="Copy as cURL" onClick={() => void copy(toCurl(request), 'cURL command')}><Terminal /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Copy the address" title="Copy the address" onClick={() => void copy(url, 'Address')}><Copy /></Button>
        </h3>
        <p className="rounded-md border bg-card px-3 py-2 font-mono text-[13px] break-all"><Method method={request.method} className="text-[13px]" /> {url}</p>
      </section>
      <section className="grid gap-2">
        <h3 className="font-semibold">Headers</h3>
        {headers.length ? (
          <table className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-md border text-left font-mono text-[13px] [&_td]:border-l [&_tr+tr>*]:border-t">
            <tbody>{headers.map(([name, value]) => <tr key={name}><th scope="row" className="w-[38%] px-3 py-1.5 align-top font-normal break-words">{name}</th><td className="px-3 py-1.5 break-words">{value}</td></tr>)}</tbody>
          </table>
        ) : <p className="text-muted-foreground">None, except for the browser's own.</p>}
      </section>
      <section className="grid gap-2">
        <h3 className="font-semibold">Body</h3>
        {body ? <pre className="max-h-96 overflow-auto rounded-md border bg-card p-3 font-mono text-[13px] whitespace-pre-wrap break-words">{body}</pre> : <p className="text-muted-foreground">This request had no body.</p>}
      </section>
      {changes && (
        <section className="grid gap-1">
          <h3 className="font-semibold">Since then</h3>
          <p className="text-muted-foreground">{changes} Replay sends the request as it was at {formatClock(timestamp)}, with the variables of now.</p>
        </section>
      )}
    </div>
  );
}
