import React, { useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { HistoryItem } from '../hooks/useHistory';
import type { ScreenTab } from '../hooks/useTabs';
import { compareLines, hideUnchanged, type Row } from '../utils/compare';
import { shortUrl } from '../utils/draft';
import { formatJson } from '../utils/json';
import { compareHeaders, isSameRequest, jsonChanges, wordsFor } from '../utils/past';
import { Count, EmptyState, Method, Screen, StatusBadge, formatSize, formatTime } from './bits';
import Choice from './Choice';
import { useReplay } from './HistoryList';
import { momentOf } from './PastView';
import { languageOf } from './ResponseView';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

export const linesOf = ({ response }: HistoryItem): string[] =>
  response.isBodyLeftOut ? [`Too large for the history, ${formatSize(response.size)}`]
  : response.base64 && !response.body ? [`Not text, ${formatSize(response.size)}`]
  : (languageOf(response) === 'json' ? formatJson(response.body) : response.body).split('\n');

/** Bodies longer than this are only compared by line, because the words for them would take a moment */
const MOST_FOR_WORDS = 500_000;

/** Two responses next to each other, with what is different in words and by line */
export default function CompareView({ tab, isNarrow }: { tab: Extract<ScreenTab, { kind: 'compare' }>; isNarrow: boolean }) {
  const { history } = useApp();
  const replay = useReplay();
  const [section, setSection] = useState('body');
  const [changesOnly, setChangesOnly] = useState(false);
  // Kept, because the history lets go of its oldest requests
  const [items, setItems] = useState(() => tab.items.map((id) => history.find((item) => item.id === id)));
  const [before, after] = items;
  const rows = useMemo(() => (before && after ? compareLines(linesOf(before), linesOf(after)) : []), [before, after]);
  const shown = useMemo(() => (changesOnly ? hideUnchanged(rows) : rows), [rows, changesOnly]);
  const words = useMemo(() => (before && after ? wordsOf(before, after) : []), [before, after]);
  if (!before || !after) return <EmptyState className="h-full" title="These responses are no longer in the history" />;

  const changed = rows.filter(({ kind }) => kind === 'changed').length;
  const headers = compareHeaders(before.response.headers, after.response.headers);
  const changedHeaders = headers.filter(({ isChanged }) => isChanged).length;
  const isSame = !changed && before.response.base64 === after.response.base64 && !after.response.isBodyLeftOut;
  const difference = after.response.time - before.response.time;
  const isOne = isSameRequest(before, after);

  /** Which response is on a side. Others of the same request can take its place. */
  const picker = (index: number) => {
    const item = items[index]!;
    const others = [item, ...history.filter((other) => other.id !== item.id && isSameRequest(other, item))].sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).slice(0, 30);
    return (
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <Choice
          label={index ? 'The response after' : 'The response before'} value={item.id}
          options={others.map((other) => ({ value: other.id, label: `${momentOf(other.timestamp, true)}${other.environment !== item.environment ? `, ${other.environment}` : ''}` }))}
          onChange={(id) => setItems(items.map((current, i) => (i === index ? history.find((other) => other.id === id) : current)))}
        />
        <StatusBadge {...item.response} />
        <span className="text-muted-foreground">{formatTime(item.response.time)}</span>
        {(!isOne || before.environment !== after.environment) && <span className="min-w-0 truncate text-muted-foreground">{[!isOne && `${item.request.method} ${shortUrl(item.request.url)}`, before.environment !== after.environment && item.environment].filter(Boolean).join(', ')}</span>}
      </span>
    );
  };

  return (
    <Screen title="Compare responses" actions={<Button onClick={() => void replay(after)}><RotateCw /> Replay</Button>}>
      <div className="flex min-h-full flex-col">
        <div className="flex flex-wrap items-center gap-x-4 border-b pr-4">
          <Tabs value={section} onValueChange={(next) => setSection(String(next))}>
            <TabsList className="border-0 px-1"><TabsTrigger value="body">Body {!!changed && <Count>{changed}</Count>}</TabsTrigger><TabsTrigger value="headers">Headers {!!changedHeaders && <Count>{changedHeaders}</Count>}</TabsTrigger></TabsList>
          </Tabs>
          {isOne && !isNarrow && <span className="flex min-w-0 items-center gap-3"><Method method={after.request.method} /><span className="min-w-0 truncate font-mono text-[13px]" title={after.request.url}>{shortUrl(after.request.url)}</span></span>}
          <label className={cn('ml-auto flex items-center gap-2', isNarrow && 'py-2')}><Switch checked={changesOnly} onCheckedChange={setChangesOnly} /> Changes only</label>
        </div>
        <div role="status" className="flex flex-wrap gap-x-6 gap-y-1 px-4 py-3">
          {before.response.status !== after.response.status && <span><strong className="font-semibold">The status</strong> went from {before.response.status} to {after.response.status}</span>}
          {words.slice(0, 4).map(([name, what]) => <span key={name} className="min-w-0 break-words"><strong className="font-mono text-[13px] font-semibold">{name}</strong> {what}</span>)}
          {words.length > 4 && <span className="text-muted-foreground">and {words.length - 4} more differences</span>}
          {isSame && <span className="text-success">Both bodies are the same</span>}
          {Math.abs(difference) >= 1 && <span className="text-muted-foreground">The {before.timestamp <= after.timestamp ? 'newer' : 'older'} one was {formatTime(Math.abs(difference))} {difference < 0 ? 'faster' : 'slower'}</span>}
        </div>
        {isNarrow && <div className="grid gap-2 border-t px-4 py-3">{picker(0)}{picker(1)}</div>}
        {section === 'headers' ? (
          <table className="w-full table-fixed border-t text-left font-mono text-[13px] [&_td]:break-words [&_td]:border-l [&_tr>*]:border-b [&_tr>*]:px-3 [&_tr>*]:py-1.5 [&_tr>*]:align-top">
            {!isNarrow && <thead className="font-sans text-sm"><tr><th className="w-[24%] font-normal text-muted-foreground">Header</th><th className="border-l font-normal">{picker(0)}</th><th className="border-l font-normal">{picker(1)}</th></tr></thead>}
            <tbody>
              {headers.filter(({ isChanged }) => isChanged || !changesOnly).map(({ name, before: old, after: now, isChanged }) => (
                <tr key={name}>
                  <th scope="row" className={cn('font-normal break-words', isNarrow && 'w-[30%]')}>{name}</th>
                  <td className={cn(isChanged && old !== undefined && 'bg-destructive-muted')}>{old ?? <span className="font-sans text-muted-foreground">Not there</span>}</td>
                  <td className={cn(isChanged && now !== undefined && 'bg-success-muted')}>{now ?? <span className="font-sans text-muted-foreground">Not there</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full flex-1 table-fixed border-t font-mono text-[13px] leading-6">
            {!isNarrow && <thead className="font-sans text-sm"><tr>{[0, 1].map((index) => <th key={index} scope="col" className={cn('border-b px-3 py-2 text-left font-normal', index && 'border-l')}><span className="sr-only">{index ? 'After' : 'Before'}</span>{picker(index)}</th>)}</tr></thead>}
            <tbody>
              {shown.map((row, index) => row.kind === 'hidden' ? (
                <tr key={index}><td colSpan={2} className="border-y bg-muted py-0.5 text-center font-sans text-xs text-muted-foreground">{row.count} {row.count === 1 ? 'line' : 'lines'} the same</td></tr>
              ) : isNarrow ? (
                // Below each other, because two halves of a narrow window are too narrow to read
                <React.Fragment key={index}>
                  {(row.kind === 'same' || row.before) && <tr><Line side="before" row={row} isWide /></tr>}
                  {row.kind === 'changed' && row.after && <tr><Line side="after" row={row} isWide /></tr>}
                </React.Fragment>
              ) : (
                <tr key={index} className="align-top">
                  <Line side="before" row={row} />
                  <Line side="after" row={row} />
                </tr>
              ))}
              {/* Fills what is left, so the line between the two goes all the way down */}
              {!isNarrow && <tr aria-hidden><td className="h-full" /><td className="border-l" /></tr>}
            </tbody>
          </table>
        )}
      </div>
    </Screen>
  );
}

function wordsOf(before: HistoryItem, after: HistoryItem): [string, string][] {
  const isShort = before.response.body.length + after.response.body.length < MOST_FOR_WORDS;
  if (!isShort || !before.response.body || !after.response.body || [before, after].some(({ response }) => languageOf(response) !== 'json')) return [];
  return jsonChanges(JSON.parse(before.response.body), JSON.parse(after.response.body)).map(wordsFor);
}

function Line({ side, row, isWide }: { side: 'before' | 'after'; row: Exclude<Row, { kind: 'hidden' }>; isWide?: boolean }) {
  const line = row[side];
  const isChanged = row.kind === 'changed' && line;
  return (
    <td colSpan={isWide ? 2 : 1} className={cn('p-0', side === 'after' && !isWide && 'border-l', isChanged && (side === 'before' ? 'bg-destructive-muted' : 'bg-success-muted'))}>
      {line && (
        <span className="flex">
          <span className="w-12 shrink-0 pr-2 text-right text-muted-foreground select-none">{line.number}</span>
          <span aria-label={isChanged ? (side === 'before' ? 'Removed' : 'Added') : undefined} className={cn('w-4 shrink-0 font-bold select-none', side === 'before' ? 'text-destructive' : 'text-success')}>{isChanged ? (side === 'before' ? '−' : '+') : ''}</span>
          <span className="min-w-0 pr-2 break-words whitespace-pre-wrap">{line.text}</span>
        </span>
      )}
    </td>
  );
}
