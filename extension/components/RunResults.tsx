import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, CheckCircle2, ChevronDown, ChevronRight, ChevronUp, Circle, Loader2, MinusCircle, Pencil, RotateCw, X, XCircle } from 'lucide-react';
import { cn } from 'cn';
import { isCredentialHeader } from '../utils/backup';
import { gotOf, titleOf } from '../utils/checks';
import { formatJson } from '../utils/json';
import { missingValue, newsOf, type Context, type PastRun, type Row } from '../utils/runs';
import { toResponse } from '../utils/send';
import { EmptyState, Method, StatusBadge, dayOf, formatClock, formatSize, formatTime } from './bits';
import Choice from './Choice';
import CodeEditor from './CodeEditor';
import { languageOf } from './ResponseView';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

export const clockOf = (at: number): string => formatClock(new Date(at).toISOString());
export const whenOf = (at: number): string => `${dayOf(new Date(at).toISOString())}, ${clockOf(at)}`;
/** Names for runs in a list, with seconds for the ones that began in the same minute */
export function namesOf(runs: PastRun[]): Map<string, string> {
  const names = runs.map(({ at }) => whenOf(at));
  return new Map(runs.map(({ id, at }, index) => [id, names.filter((name) => name === names[index]).length < 2 ? names[index]
    : `${dayOf(new Date(at).toISOString())}, ${new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}`]));
}
const count = (rows: Row[], outcome: Row['outcome']): number => rows.filter((row) => row.outcome === outcome).length;

interface RunResultsProps {
  rows: Row[];
  at: number;
  environment: string;
  /** Milliseconds, or nothing while it runs */
  took?: number;
  status: string;
  rounds?: string[];
  /** Runs that this one can be compared with, newest first */
  before: PastRun[];
  context: Context;
  isNarrow: boolean;
  /** In a narrow window, the details take the place of the list */
  isDetailOpen: boolean;
  onDetail: (isOpen: boolean) => void;
  onCompare?: (before: PastRun) => void;
  /** Nothing for requests that aren't in the collection any more */
  onOpen: (row: Row) => (() => void) | undefined;
  onSendAgain?: (row: Row) => void;
}

/** What a run gave: how it went as a whole, every request, and the details of one */
export default function RunResults({ rows: all, at, environment, took, status, rounds, before, context, isNarrow, isDetailOpen, onDetail, onCompare, onOpen, onSendAgain }: RunResultsProps) {
  const [show, setShow] = useState<'all' | 'failed' | 'not sent' | 'changed'>('all');
  const [chosenRound, setRound] = useState<number | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [folds, setFolds] = useState<Record<string, boolean>>({});

  const news = useMemo(() => new Map(all.map((row) => [row.key, newsOf(row, before)])), [all, before]);
  const round = chosenRound ?? all.find(({ outcome }) => outcome === 'failed')?.round ?? 0;
  const rows = rounds ? all.filter((row) => row.round === round) : all;
  const isChanged = (row: Row) => news.get(row.key)!.isChanged;
  const shown = rows.filter((row) => show === 'all' || (show === 'changed' ? isChanged(row) : row.outcome === show));
  const current = rows.find(({ key }) => key === selected) ?? rows.find(({ outcome }) => outcome === 'failed') ?? rows[0];
  const failures = rows.filter(({ outcome }) => outcome === 'failed');
  const select = (row: Row) => { setSelected(row.key); onDetail(true); };

  const [passed, failed, notSent] = (['passed', 'failed', 'not sent'] as const).map((outcome) => count(all, outcome));
  const isLive = took === undefined;
  const times = all.flatMap(({ time }) => time ?? []);
  const checks = all.flatMap(({ item }) => item?.result?.assertions ?? []);
  const fresh = [...news.values()].filter(({ tag }) => tag === 'new failure').length;
  const fixed = [...news.values()].filter(({ tag }) => tag === 'fixed').length;
  const [last] = before;

  const detail = current && (
    <Detail
      key={current.key} row={current} context={context} rows={rows} isNarrow={isNarrow}
      onOpen={onOpen(current)} onSendAgain={onSendAgain && !isLive ? () => onSendAgain(current) : undefined}
    />
  );
  if (isNarrow && isDetailOpen && current) {
    const place = failures.indexOf(current);
    const go = (to: number) => setSelected(failures[to].key);
    return (
      <div className="flex h-full flex-col">
        <div className="flex h-11 shrink-0 items-center border-b px-1">
          <Button variant="ghost" onClick={() => onDetail(false)}><ArrowLeft /> Results</Button>
          {place >= 0 && failures.length > 1 && (
            <span className="ml-auto flex items-center text-xs text-muted-foreground">
              Failure {place + 1} of {failures.length}
              <Button variant="ghost" size="icon" aria-label="Previous failure" disabled={!place} onClick={() => go(place - 1)}><ChevronUp /></Button>
              <Button variant="ghost" size="icon" aria-label="Next failure" disabled={place === failures.length - 1} onClick={() => go(place + 1)}><ChevronDown /></Button>
            </span>
          )}
        </div>
        <div className="min-h-0 flex-1">{detail}</div>
      </div>
    );
  }

  const groups = shown.reduce<{ folder: string; rows: Row[] }[]>((found, row) => {
    const [group] = found.slice(-1);
    if (group?.folder === row.folder) group.rows.push(row);
    else found.push({ folder: row.folder, rows: [row] });
    return found;
  }, []);
  const hasFolders = groups.some(({ folder }) => folder);
  // Folders where everything went well are closed, unless there is little to see
  const isOpen = (group: { folder: string; rows: Row[] }) =>
    folds[group.folder] ?? (show !== 'all' || rows.length <= 12 || group.rows.some(({ outcome }) => outcome === 'failed' || outcome === 'not sent' || outcome === 'running'));
  const filters = [
    ['all', 'All', rows.length], ['failed', 'Failed', count(rows, 'failed')], ['not sent', 'Not sent', count(rows, 'not sent')], ['changed', 'Changed', rows.filter(isChanged).length],
  ] as const;

  return (
    <div className={cn(!isNarrow && 'flex h-full flex-col')}>
      <section aria-label="Summary" className="grid shrink-0 gap-2 border-b p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p role="status" className="flex flex-wrap gap-x-4 text-base font-semibold">
            <span className="text-success">{passed} passed</span>
            {!!failed && <span className="text-destructive">{failed} failed</span>}
            {!!notSent && <span className="text-muted-foreground">{notSent} not sent</span>}
            {isLive && <span className="font-normal">{passed + failed + notSent} of {all.length} done</span>}
          </p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
            <span>{environment}</span>
            {isLive ? <><span>{status}</span><Elapsed since={at} isStill={status === 'Paused'} /></> : (
              <>
                <span>{whenOf(at)}</span>
                {/* Nobody knows how long a run took that ended because PingPong was closed */}
                {!!took && <span>{status === 'Stopped' ? 'Stopped after' : 'Took'} {formatTime(took)}</span>}
                {!!times.length && !isNarrow && <span>Average {formatTime(times.reduce((sum, time) => sum + time, 0) / times.length)}</span>}
                {!!checks.length && <span>{checks.filter((check) => check.passed).length} of {checks.length} checks passed</span>}
              </>
            )}
          </p>
        </div>
        {!isLive && last && (
          <p>
            Since the last run: {fresh || fixed ? [fresh && `${fresh} new ${fresh === 1 ? 'failure' : 'failures'}`, fixed && `${fixed} fixed`].filter(Boolean).join(', ') : 'nothing new'}.{' '}
            {onCompare && <button type="button" className="rounded-sm text-brand underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onCompare(last)}>Compare with {dayOf(new Date(last.at).toISOString()) === 'Today' ? clockOf(last.at) : whenOf(last.at)}</button>}
          </p>
        )}
        <Strip rows={rows} last={last} selected={current?.key} isNarrow={isNarrow} onSelect={select} />
      </section>
      <div className={cn(!isNarrow && 'grid min-h-0 flex-1 grid-cols-[minmax(0,3fr)_minmax(18rem,2fr)]')}>
        <section aria-label="Requests" className={cn(!isNarrow && 'overflow-y-auto')}>
          <div className="flex flex-wrap items-center gap-1 border-b px-3 py-2">
            {filters.filter(([value, , number]) => value === 'all' || number || value === show).map(([value, label, number]) => (
              <Button key={value} variant={show === value ? 'secondary' : 'ghost'} size="sm" aria-pressed={show === value} className={cn(show !== value && 'font-normal text-muted-foreground')} onClick={() => setShow(value)}>{label} <span className="text-xs">{number}</span></Button>
            ))}
            {rounds && <span className="ml-auto"><Choice label="Round" value={String(round)} options={rounds.map((name, index) => ({ value: String(index), label: `${name ? `${index + 1}: ${name}` : `Round ${index + 1}`}${all.some((row) => row.round === index && row.outcome === 'failed') ? ', failed' : ''}` }))} onChange={(next) => { setRound(Number(next)); setSelected(null); }} /></span>}
          </div>
          {groups.map((group, index) => {
            const list = (
              <ul>{group.rows.map((row) => <Line key={row.key} row={row} news={news.get(row.key)!} isSelected={!isNarrow && row === current} isIndented={hasFolders && !isNarrow} onSelect={() => select(row)} />)}</ul>
            );
            if (!group.folder) return <React.Fragment key={index}>{list}</React.Fragment>;
            const open = isOpen(group);
            const parts = ([['passed', 'text-success'], ['failed', 'text-destructive'], ['not sent', ''], ['waiting', '']] as const).map(([outcome, tone]) => [outcome, tone, count(group.rows, outcome) + (outcome === 'waiting' ? count(group.rows, 'running') : 0)] as const);
            return (
              <section key={index}>
                <h3 className="border-b bg-card">
                  <button type="button" aria-expanded={open} className="flex min-h-9 w-full items-center gap-2 px-4 text-left font-medium outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={() => setFolds({ ...folds, [group.folder]: !open })}>
                    <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-90')} /> <span className="min-w-0 truncate">{group.folder}</span>
                    <span className="ml-auto flex shrink-0 gap-3 text-xs font-normal text-muted-foreground">{parts.map(([outcome, tone, number]) => !!number && <span key={outcome} className={tone}>{number} {outcome}</span>)}</span>
                  </button>
                </h3>
                {open && list}
              </section>
            );
          })}
          {!shown.length && <EmptyState title="Nothing here" />}
        </section>
        {!isNarrow && <aside aria-label="Details" className="min-h-0 border-l">{detail}</aside>}
      </div>
    </div>
  );
}

function Elapsed({ since, isStill }: { since: number; isStill: boolean }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (isStill) return;
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, [isStill]);
  return <span className="tabular-nums">{(Math.max(0, now - since) / 1000).toFixed(1)} s so far</span>;
}

/** One bar for each request, in the order sent. Everything in it is in the list below too. */
function Strip({ rows, last, selected, isNarrow, onSelect }: { rows: Row[]; last?: PastRun; selected?: string; isNarrow: boolean; onSelect: (row: Row) => void }) {
  const height = isNarrow ? 40 : 56;
  const lastTimes = new Map(last?.items.map(({ id, time }) => [id, time]));
  const most = Math.max(1, ...rows.map(({ time }) => time ?? 0), ...rows.map(({ id }) => lastTimes.get(id) ?? 0));
  const groups = rows.reduce<Row[][]>((found, row) => {
    const [group] = found.slice(-1);
    if (group?.[0].folder === row.folder) group.push(row);
    else found.push([row]);
    return found;
  }, []);
  const size = (time: number) => Math.max(4, Math.round((time / most) * height));
  return (
    <div aria-hidden="true">
      <div className={cn('flex', rows.length > 40 ? 'gap-1' : isNarrow ? 'gap-2' : 'gap-4')}>
        {groups.map((group, index) => (
          <div key={index} className="min-w-0" style={{ flex: `${group.length} 1 0` }}>
            <div className={cn('flex border-b', rows.length > 40 ? 'gap-px' : 'gap-1')}>
              {group.map((row) => {
                const before = lastTimes.get(row.id);
                const isSent = row.time !== undefined;
                return (
                  <button key={row.key} type="button" tabIndex={-1} title={`${row.name}${isSent ? `, ${formatTime(row.time!)}` : ''}`} onClick={() => onSelect(row)} className={cn('relative flex max-w-20 min-w-0 flex-1 flex-col items-center justify-end gap-0.5 rounded-t-sm pt-1 pb-1 hover:bg-accent/60', row.key === selected && 'bg-accent')} style={{ height: height + 22 }}>
                    {row.outcome === 'failed' && rows.length <= 40 && <X className="size-3.5 text-destructive" />}
                    <span
                      className={cn('w-full max-w-7 rounded-xs', !isSent && 'h-2.5 border', row.outcome === 'running' ? 'animate-pulse border-brand bg-brand' : row.outcome === 'not sent' ? 'border-dashed border-muted-foreground' : row.outcome === 'failed' ? 'border-destructive bg-destructive' : isSent && 'bg-success')}
                      style={isSent ? { height: size(row.time!) } : undefined}
                    />
                    {before !== undefined && <span className="absolute inset-x-0 mx-auto h-0.5 max-w-9 bg-muted-foreground outline outline-background" style={{ bottom: size(before) + 4 }} />}
                  </button>
                );
              })}
            </div>
            {!isNarrow && <span className="block truncate pt-1 text-xs text-muted-foreground">{group[0].folder}</span>}
          </div>
        ))}
      </div>
      {!isNarrow && <p className="pt-1 text-xs text-muted-foreground">Bars show the response time, in the order sent.{last && ' The line on each bar is the last run.'}</p>}
    </div>
  );
}

export function OutcomeIcon({ outcome }: { outcome: Row['outcome'] }) {
  const className = 'size-4 shrink-0';
  if (outcome === 'running') return <Loader2 aria-label="Sending" className={cn(className, 'animate-spin text-brand')} />;
  if (outcome === 'waiting') return <Circle aria-label="Waiting" className={cn(className, 'text-input')} />;
  if (outcome === 'not sent') return <MinusCircle aria-label="Not sent" className={cn(className, 'text-muted-foreground')} />;
  return outcome === 'passed' ? <CheckCircle2 aria-label="Passed" className={cn(className, 'text-success')} /> : <XCircle aria-label="Failed" className={cn(className, 'text-destructive')} />;
}

function Line({ row, news, isSelected, isIndented, onSelect }: { row: Row; news: ReturnType<typeof newsOf>; isSelected: boolean; isIndented: boolean; onSelect: () => void }) {
  const { outcome, method, name, status, time, why } = row;
  const tag = news.tag && {
    'new failure': ['New failure', 'bg-destructive-muted text-destructive'], fixed: ['Fixed', 'bg-success-muted text-success'], again: [`Failed ${news.times} times in a row`, 'bg-warning-muted text-warning'],
  }[news.tag];
  return (
    <li className="border-b">
      <button type="button" aria-current={isSelected || undefined} className={cn('flex min-h-10 w-full items-start gap-2.5 py-2 pr-4 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset', isIndented ? 'pl-10' : 'pl-4', isSelected && 'bg-accent hover:bg-accent')} onClick={onSelect}>
        <span className="flex h-6 items-center"><OutcomeIcon outcome={outcome} /></span>
        <span className="flex h-6 w-9 shrink-0 items-center"><Method method={method} /></span>
        <span className="min-w-0 flex-1">
          <span className="flex min-h-6 flex-wrap items-center gap-x-2.5"><span className={cn('min-w-0 break-words', outcome === 'waiting' && 'text-muted-foreground')}>{name}</span>{tag && <span className={cn('rounded-sm px-2 text-xs leading-5 whitespace-nowrap', tag[1])}>{tag[0]}</span>}</span>
          {why && <span className={cn('block text-[13px] break-words', outcome === 'failed' ? 'text-destructive' : 'text-muted-foreground')}>{outcome === 'not sent' && 'Not sent: '}{why}</span>}
        </span>
        <span className="flex h-6 shrink-0 items-center gap-1 text-muted-foreground">
          {outcome === 'waiting' ? 'Waiting' : outcome === 'running' ? <span className="text-brand">Sending</span> : (
            <>{!!status && <StatusBadge status={status} statusText="" />}{time !== undefined && <span className="w-16 text-right">{formatTime(time)}</span>}</>
          )}
        </span>
      </button>
    </li>
  );
}

/** Everything about one request of a run */
function Detail({ row, rows, context, isNarrow, onOpen, onSendAgain }: { row: Row; rows: Row[]; context: Context; isNarrow: boolean; onOpen?: () => void; onSendAgain?: () => void }) {
  const [section, setSection] = useState('overview');
  const { item, method, name, status, time, why, outcome } = row;
  const result = item?.result;
  const hasResponse = !!result?.headers;
  const response = hasResponse ? toResponse(result as Parameters<typeof toResponse>[0]) : null;
  const body = useMemo(() => (response && languageOf(response) === 'json' ? formatJson(response.body) : response?.body ?? ''), [result]);
  const language = response ? languageOf(response) : 'text';
  const missing = item && missingValue(item);
  const saved = Object.entries(outcome === 'passed' || outcome === 'failed' ? result?.extractedVariables ?? {} : {});
  const users = (names: string[]) => rows.filter(({ id }) => context.uses.get(id)?.some((used) => names.includes(used))).map((other) => other.name);
  const waiting = missing ? users(context.saves.get(row.id) ?? []) : [];
  const isActive = outcome === 'waiting' || outcome === 'running';

  return (
    <div className="flex h-full flex-col">
      <header className="grid shrink-0 gap-2.5 px-4 py-3">
        <div className="flex items-center gap-2">
          <Method method={method} className="shrink-0" />
          <h2 className="mr-auto min-w-0 text-base font-semibold break-words">{name}</h2>
          {!!status && <StatusBadge status={status} statusText="" />}
          {time !== undefined && <span className="shrink-0 text-muted-foreground">{formatTime(time)}</span>}
        </div>
        {item?.request.url && <p className="font-mono text-[13px] break-all text-muted-foreground">{item.request.url}</p>}
        {!isNarrow && (onOpen || onSendAgain) && <div className="flex flex-wrap gap-2">{onOpen && <Button variant="outline" onClick={onOpen}><Pencil /> Open request</Button>}{onSendAgain && <Button variant="outline" onClick={onSendAgain}><RotateCw /> Send again</Button>}</div>}
      </header>
      <Tabs value={section} onValueChange={(next) => setSection(String(next))} className="min-h-0 flex-1">
        <TabsList className="px-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="response" disabled={!hasResponse}>Response</TabsTrigger>
          <TabsTrigger value="request" disabled={!result?.sent}>Request sent</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="grid content-start gap-5 overflow-y-auto p-4">
          {isActive && <p className="text-muted-foreground">{outcome === 'running' ? 'On its way.' : 'Waiting for the requests before it.'}</p>}
          {why && (outcome === 'not sent' || !result?.assertions.length) && <p className={outcome === 'failed' ? 'text-destructive' : ''}>{outcome === 'not sent' && 'Not sent: '}{why}.</p>}
          {!item && <p className="text-muted-foreground">PingPong keeps how earlier runs went, not their responses.</p>}
          {!!result?.assertions.length && (
            <section>
              <h3 className="font-semibold">Checks</h3>
              <ul>
                {result.assertions.map((check, index) => (
                  <li key={index} className="flex gap-2.5 border-b py-2">
                    {check.passed ? <Check aria-label="Passed" className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label="Failed" className="mt-0.5 size-4 shrink-0 text-destructive" />}
                    <span className="min-w-0 break-words">{titleOf(check)}<span className={cn('block text-[13px]', check.passed ? 'text-muted-foreground' : 'text-destructive')}>{gotOf(check)}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {outcome === 'passed' && !result?.assertions.length && item && <p className="text-muted-foreground">This request has no checks, so any response with a 2xx status passes.</p>}
          {hasResponse && !!body && (
            <section className="grid gap-2">
              <h3 className="flex items-baseline justify-between font-semibold">Response <span className="font-normal text-muted-foreground">{formatSize(result!.size)}</span></h3>
              {/* The first lines. The whole body is under Response. */}
              <div className="h-40 overflow-hidden rounded-md border bg-card"><CodeEditor label="Start of the response" className="h-full" language={language} value={body.split('\n').slice(0, 200).join('\n')} /></div>
            </section>
          )}
          {item && !!result && !hasResponse && !!result.status && <p className="text-muted-foreground">{item.round ? 'Of the rounds after the first, only the responses of failed requests are kept.' : 'The response isn\'t kept after PingPong closes. Send it again to see it.'}</p>}
          {(missing || !!saved.length) && (
            <section className="grid gap-1.5">
              <h3 className="font-semibold">Variables</h3>
              {missing && <p className="text-muted-foreground">{missing}.{!!waiting.length && ` ${waiting.slice(0, 3).join(', ')}${waiting.length > 3 ? ` and ${waiting.length - 3} more` : ''} ${waiting.length > 1 ? 'need' : 'needs'} it.`}</p>}
              {saved.map(([variable, value]) => <p key={variable} className="break-words text-muted-foreground"><span className="font-mono text-[13px] text-code-variable">{variable}</span> was saved: <span className="font-mono text-[13px] text-foreground">{String(typeof value === 'object' ? JSON.stringify(value) : value).slice(0, 80)}</span></p>)}
            </section>
          )}
        </TabsContent>
        <TabsContent value="response" className="min-h-0">
          {body ? <CodeEditor label="Response body" className="h-full" language={language} value={body} wrap={isNarrow} /> : <EmptyState className="h-full" title={response?.base64 ? 'This response isn\'t text' : 'The response has no body'}>{response?.base64 && onOpen && <Button variant="outline" onClick={onOpen}><Pencil /> Open request to see it</Button>}</EmptyState>}
        </TabsContent>
        <TabsContent value="request" className="grid content-start gap-4 overflow-y-auto p-4">
          {result?.sent && (
            <>
              <p className="rounded-md border bg-card px-3 py-2 font-mono text-[13px] break-all"><Method method={method} className="text-[13px]" /> {result.url}</p>
              <section>
                <h3 className="font-semibold">Headers</h3>
                <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] font-mono text-[13px]">
                  {Object.entries(result.sent.headers).map(([header, value]) => <React.Fragment key={header}><dt className="border-b py-1.5 pr-3 break-words text-muted-foreground">{header}</dt><dd className="border-b py-1.5 break-words">{isCredentialHeader(header) ? '\u2022'.repeat(8) : value}</dd></React.Fragment>)}
                </dl>
                {!Object.keys(result.sent.headers).length && <p className="text-muted-foreground">None of its own.</p>}
              </section>
              {result.sent.body && <section className="grid gap-2"><h3 className="font-semibold">Body</h3><pre className="overflow-x-auto rounded-md border bg-card p-3 font-mono text-[13px] whitespace-pre-wrap">{result.sent.body}</pre></section>}
            </>
          )}
        </TabsContent>
      </Tabs>
      {isNarrow && (onOpen || onSendAgain) && <footer className="flex shrink-0 gap-2 border-t bg-card p-3 *:flex-1">{onOpen && <Button variant="outline" onClick={onOpen}><Pencil /> Open request</Button>}{onSendAgain && <Button onClick={onSendAgain}><RotateCw /> Send again</Button>}</footer>}
    </div>
  );
}
