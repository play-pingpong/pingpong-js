import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronRight, Circle, Download, Loader2, MinusCircle, Pause, Play, RotateCw, Square, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Collection, ProjectSuite } from '@pingpong-js/core';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { ScreenTab } from '../hooks/useTabs';
import { CollectionRunner, type Run, type RunItem, type RunOptions, type RunResult } from '../utils/collectionRunner';
import { allRequests, foldersIn, requestsIn, slug } from '../utils/project';
import { toResponse } from '../utils/send';
import { EmptyState, Method, Screen, StatusBadge, download, formatTime, messageOf } from './bits';
import Choice from './Choice';
import { FormRow } from './RequestEditor';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';

/** What stays of a run when PingPong closes: no responses and filled-in urls, which can be large and hold secret values */
const toKeep = (run: Run): Run => ({
  ...run,
  items: run.items.map(({ request: { id, name, method, url }, state, result }) => ({
    request: { id, name, method, url }, state, ...(result && { result: { ...result, url, headers: undefined, body: undefined, base64: undefined, extractedVariables: undefined } }),
  })),
});
/** A run that PingPong closed in the middle of ends there */
const stopped = (run: Run): Run => ({ ...run, status: 'cancelled', items: run.items.map((item) => (item.state === 'done' ? item : { ...item, state: 'not run' })) });

export default function RunnerView({ tab }: { tab: Extract<ScreenTab, { kind: 'runner' }> }) {
  const { collections, environments, activeEnvironment, openSaved, keepRun, keepInEnvironment } = useApp();
  const collection = collections.find(({ id }) => id === tab.collectionId);
  const suites = useMemo(() => (collection ? readSuites(collection) : new Map<string, ProjectSuite>()), [collection]);
  const [suite, setSuite] = useState(tab.run?.suite ?? '');
  const [leftOut, setLeftOut] = useState<Set<string>>(new Set());
  const [stopOnError, setStopOnError] = useState(false);
  const [delay, setDelay] = useState(0);
  const [concurrent, setConcurrent] = useState(1);
  const [run, setRun] = useState<Run | null>(() => (!tab.run || tab.run.status === 'done' ? tab.run ?? null : stopped(tab.run)));
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const runner = useRef<CollectionRunner | null>(null);
  const control = useRef<NonNullable<RunOptions['control']>>({});
  // Closing the tab ends the run
  useEffect(() => () => { control.current.isCancelled = true; }, []);
  useEffect(() => {
    if (!run) return;
    const timer = setTimeout(() => keepRun(tab.id, toKeep(run)), 300);
    return () => clearTimeout(timer);
  }, [run]);
  if (!collection) return null;

  /** Runs some of the listed requests, and shows each result as it arrives */
  const runItems = async (items: RunItem[], positions: number[]) => {
    const current: NonNullable<RunOptions['control']> = {};
    control.current = current;
    const start = Date.now();
    const update = (index: number, changes: Partial<RunItem>) =>
      setRun((previous) => previous && { ...previous, items: previous.items.map((item, i) => (i === positions[index] ? { ...item, ...changes } : item)) });
    setRun({ status: 'running', suite, time: 0, items: items.map((item, i) => (positions.includes(i) ? { request: item.request, state: 'waiting' } : item)) });

    const results = await runner.current!.runAll(positions.map((position) => items[position].request), {
      // A suite says itself whether it goes on after a failure
      stopOnError: suite ? suites.get(suite)?.onFailure !== 'continue' : stopOnError,
      delay,
      concurrent: suite ? 1 : concurrent,
      control: current,
      onStart: (index) => update(index, { state: 'running' }),
      onResult: (result, index) => {
        update(index, { state: 'done', result });
        const kept = Object.entries(result.extractedVariables ?? {}).filter(([name]) => result.forEnvironment?.includes(name));
        void keepInEnvironment(collection.id, Object.fromEntries(kept), { isSecret: true }).catch((error) => toast.error(`A value could not be kept in the environment: ${messageOf(error)}`));
      },
    });
    if (current.isCancelled) return;
    setRun((previous) => previous && {
      ...previous, status: 'done', time: Date.now() - start,
      items: previous.items.map((item) => (item.state === 'waiting' ? { ...item, state: 'not run' } : item)),
    });
    const passed = results.filter((result) => result?.passed).length;
    (passed === positions.length ? toast.success : toast.error)(`${passed} of ${positions.length} requests passed`);
  };

  const prepare = (): CollectionRunner | null => {
    try {
      return new CollectionRunner(collection, { environments, activeEnvironment, suite: suite || undefined });
    } catch (error) {
      toast.error(`This collection can't run: ${messageOf(error)}`);
      return null;
    }
  };
  const start = async () => {
    runner.current = prepare();
    if (!runner.current) return;
    const requests: any[] = suite ? runner.current.suiteRequests() : allRequests(collection).filter(({ id }) => !leftOut.has(id));
    setExpanded(new Set());
    await runItems(requests.map((request) => ({ request, state: 'waiting' })), requests.map((_, index) => index));
  };
  // The same runner, so requests still have the values that earlier ones extracted. A run from last time has none.
  const retry = async () => {
    let { items } = run!;
    if (!runner.current) {
      runner.current = prepare();
      if (!runner.current) return;
      const requests = allRequests(collection);
      items = items.map((item) => ({ ...item, request: requests.find(({ id }) => id === item.request.id) ?? item.request }));
    }
    await runItems(items, items.flatMap(({ state, result }, index) => (state === 'not run' || (result && !result.passed) ? [index] : [])));
  };
  const cancel = () => {
    control.current.isCancelled = true;
    setRun((previous) => previous && stopped(previous));
  };
  const pause = (isPaused: boolean) => {
    control.current.isPaused = isPaused;
    setRun((previous) => previous && { ...previous, status: isPaused ? 'paused' : 'running' });
  };
  const exportResults = () => {
    const results = run!.items.map(({ request, state, result }) => ({
      // The url as it was saved, because the one that was sent can hold secret values
      name: request.name, method: request.method, url: request.url, state,
      ...(result && {
        passed: result.passed, status: result.status, statusText: result.statusText, time: result.time, size: result.size, error: result.error,
        assertions: result.assertions.map(({ passed, message }) => ({ passed, message })),
      }),
    }));
    download(`${slug(collection.name)}-results.json`, JSON.stringify({ collection: collection.name, suite: suite || undefined, environment: collection.environment || activeEnvironment, results }, null, 2), 'application/json');
  };

  const isActive = run?.status === 'running' || run?.status === 'paused';
  const selected = suite ? suites.get(suite)?.steps.length ?? 0 : allRequests(collection).filter(({ id }) => !leftOut.has(id)).length;
  const passed = run?.items.filter(({ result }) => result?.passed).length ?? 0;
  const failed = run?.items.filter(({ result }) => result && !result.passed).length ?? 0;
  const notRun = run?.items.filter(({ state }) => state === 'not run').length ?? 0;

  return (
    <Screen
      title={`Run ${collection.name}`}
      actions={!run ? (
        <Button disabled={!selected} onClick={start}><Play /> Run {selected} {selected === 1 ? 'request' : 'requests'}</Button>
      ) : isActive ? (
        <>
          <Button variant="outline" onClick={() => pause(run.status === 'running')}>{run.status === 'running' ? <><Pause /> Pause</> : <><Play /> Resume</>}</Button>
          <Button variant="outline" onClick={cancel}><Square /> Cancel</Button>
        </>
      ) : (
        <>
          <Button variant="ghost" onClick={exportResults}><Download /> Export results</Button>
          <Button variant="outline" onClick={() => setRun(null)}>Change run</Button>
          {!!(failed + notRun) && <Button variant="outline" onClick={retry}><RotateCw /> Retry {failed + notRun}</Button>}
          <Button onClick={start}><Play /> Run again</Button>
        </>
      )}
    >
      {!run ? (
        <div className="flex flex-wrap gap-8 p-4">
          <section className="grid w-64 content-start gap-4">
            {!!suites.size && (
              <div className="grid gap-1.5">
                <span className="text-muted-foreground">What to run</span>
                <Choice label="What to run" value={suite} options={[{ value: '', label: 'Requests I choose' }, ...[...suites].map(([path, item]) => ({ value: path, label: item.info.name }))]} onChange={setSuite} />
              </div>
            )}
            <FormRow label="Wait between requests, in milliseconds">
              <Input type="number" min={0} step={100} value={delay} onChange={(event) => setDelay(Math.max(0, event.target.valueAsNumber || 0))} />
            </FormRow>
            {!suite && (
              <>
                <FormRow label="Requests at the same time">
                  <Input type="number" min={1} max={20} value={concurrent} onChange={(event) => setConcurrent(Math.min(20, Math.max(1, Math.round(event.target.valueAsNumber) || 1)))} />
                </FormRow>
                {concurrent > 1 && <p className="text-warning">A request can't rely on what another one extracts when they run at the same time.</p>}
                <label className="flex items-center gap-2"><Checkbox checked={stopOnError} onCheckedChange={setStopOnError} /> Stop when a request fails</label>
              </>
            )}
            <p className="text-muted-foreground">Uses the environment {collection.environment || activeEnvironment}.</p>
          </section>
          {!suite && (
            <section aria-label="Requests to run" className="min-w-64 flex-1">
              {allRequests(collection).length ? <Picker node={collection} leftOut={leftOut} onChange={setLeftOut} depth={0} /> : <EmptyState title="This collection has no requests yet" />}
            </section>
          )}
        </div>
      ) : (
        <div>
          <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
            <span className="text-success">{passed} passed</span>
            {!!failed && <span className="text-destructive">{failed} failed</span>}
            {!!notRun && <span className="text-muted-foreground">{notRun} not run</span>}
            <span className="ml-auto text-muted-foreground">{run.status === 'done' ? `Took ${formatTime(run.time)}` : { running: 'Running', paused: 'Paused', cancelled: 'Cancelled' }[run.status]}</span>
          </div>
          <div className="flex h-1 bg-secondary" aria-hidden>
            <span className="bg-success transition-[width]" style={{ width: `${(passed / run.items.length) * 100}%` }} />
            <span className="bg-destructive transition-[width]" style={{ width: `${(failed / run.items.length) * 100}%` }} />
          </div>
          <ul>
            {run.items.map(({ request, state, result }, index) => {
              const isOpen = expanded.has(index);
              return (
                <li key={index} className="border-b">
                  <button type="button" disabled={!result} aria-expanded={isOpen} className="flex min-h-10 w-full items-center gap-3 px-4 py-1 text-left outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:hover:bg-transparent" onClick={() => setExpanded(new Set(isOpen ? [...expanded].filter((item) => item !== index) : [...expanded, index]))}>
                    <StateIcon state={state} passed={result?.passed} />
                    <Method method={request.method} className="w-9 shrink-0" />
                    <span className={cn('min-w-0 flex-1 truncate', !result && 'text-muted-foreground')}>{request.name}</span>
                    {result && <StatusBadge status={result.status} statusText="" error={result.status ? undefined : { title: result.statusText, message: '' }} />}
                    {result && <span className="w-16 text-right text-muted-foreground">{formatTime(result.time)}</span>}
                    <ChevronRight className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-90', !result && 'invisible')} />
                  </button>
                  {isOpen && result && (
                    <div className="grid gap-2 px-4 pb-3 pl-11">
                      <p className="font-mono text-[13px] break-all text-muted-foreground">{result.url}</p>
                      {result.error && <p className="text-destructive">{result.error}</p>}
                      <ul className="grid gap-1 font-mono text-[13px]">
                        {result.assertions.map((assertion, i) => <li key={i} className="flex gap-2"><StateIcon state="done" passed={assertion.passed} /><span className="min-w-0 break-words">{assertion.message.replace(/ ✓$/, '')}</span></li>)}
                      </ul>
                      {allRequests(collection).some(({ id }) => id === request.id) && (
                        <Button size="sm" variant="outline" className="justify-self-start" onClick={() => openSaved(collection, allRequests(collection).find(({ id }) => id === request.id), result.headers ? toResponse(result as RunResult) : null)}>{result.headers ? 'Open request and response' : 'Open request'}</Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Screen>
  );
}

function readSuites(collection: Collection): Map<string, ProjectSuite> {
  try {
    return CollectionRunner.suitesOf(collection);
  } catch (error) {
    console.error('Failed to read the suites:', error);
    return new Map();
  }
}

function StateIcon({ state, passed }: { state: RunItem['state']; passed?: boolean }) {
  const className = 'mt-0.5 size-4 shrink-0';
  if (state === 'running') return <Loader2 aria-label="Running" className={cn(className, 'animate-spin text-brand')} />;
  if (state === 'waiting') return <Circle aria-label="Waiting" className={cn(className, 'text-muted-foreground')} />;
  if (state === 'not run') return <MinusCircle aria-label="Not run" className={cn(className, 'text-muted-foreground')} />;
  return passed ? <CheckCircle2 aria-label="Passed" className={cn(className, 'text-success')} /> : <XCircle aria-label="Failed" className={cn(className, 'text-destructive')} />;
}

/** Requests and folders with checkboxes. A folder's checkbox is for everything in it. */
function Picker({ node, leftOut, onChange, depth }: { node: any; leftOut: Set<string>; onChange: (leftOut: Set<string>) => void; depth: number }) {
  const box = (item: any, ids: string[], label: React.ReactNode) => {
    const on = ids.filter((id) => !leftOut.has(id)).length;
    return (
      <label className="flex h-8 items-center gap-2 rounded-md px-2 hover:bg-accent/60" style={{ paddingLeft: 8 + depth * 20 }}>
        <Checkbox checked={!!ids.length && on === ids.length} indeterminate={on > 0 && on < ids.length} disabled={!ids.length} aria-label={`Run ${item.name}`} onCheckedChange={(checked) => onChange(new Set(checked ? [...leftOut].filter((id) => !ids.includes(id)) : [...leftOut, ...ids]))} />
        {label}
      </label>
    );
  };
  return (
    <ul>
      {!depth && <li>{box(node, allRequests(node).map(({ id }) => id), <span className="font-medium">All requests</span>)}</li>}
      {requestsIn(node).map((request) => <li key={request.id}>{box(request, [request.id], <><Method method={request.method} className="w-9" /><span className="truncate">{request.name}</span></>)}</li>)}
      {foldersIn(node).map((folder) => (
        <li key={folder.id}>
          {box(folder, allRequests(folder).map(({ id }) => id), <span className="truncate font-medium">{folder.name}</span>)}
          <Picker node={folder} leftOut={leftOut} onChange={onChange} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}
