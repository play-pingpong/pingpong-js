import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Download, Pause, Play, RotateCw, Square } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Collection } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { useStored } from '../hooks/useStored';
import type { ScreenTab } from '../hooks/useTabs';
import { CollectionRunner, type RunOptions, type RunResult } from '../utils/collectionRunner';
import { allRequests, slug } from '../utils/project';
import { RUNS, contextOf, rowsOf, rowsOfPast, runsBefore, toPast, trimRuns, type Context, type PastRun, type Row, type Run, type RunItem } from '../utils/runs';
import { toResponse } from '../utils/send';
import { environmentsFor, suiteNameOf, suitesOf, type Suite } from '../utils/suites';
import { updateStored } from '../utils/stored';
import { withValues } from '../utils/variables';
import { Count, download, messageOf } from './bits';
import EarlierRuns, { RunCompare } from './EarlierRuns';
import RunResults, { whenOf } from './RunResults';
import RunSetup, { FIRST_SETUP, type DataFile, type Setup } from './RunSetup';
import { Button } from './ui/button';
import { Tabs, TabsList, TabsTrigger } from './ui/tabs';

/** What stays of a run when PingPong closes: no responses and nothing that was filled in, which can be large and hold secret values */
const toKeep = (run: Run): Run => ({
  ...run,
  items: run.items.map(({ request: { id, name, method, url }, result, ...item }) => ({
    ...item, request: { id, name, method, url }, ...(result && { result: { ...result, url, headers: undefined, body: undefined, base64: undefined, extractedVariables: undefined, sent: undefined } }),
  })),
});
/** Longer runs would take a moment to store again and again. How they went is under Earlier runs. */
const MOST_TO_KEEP = 1000;
/** A run that was stopped, or that PingPong closed in the middle of */
const stopped = (run: Run, why = 'The run was stopped before it'): Run => ({ ...run, status: 'cancelled', items: run.items.map((item) => (item.state === 'done' ? item : { ...item, state: 'not run', why: item.why ?? why })) });

/** How the run on screen was started */
interface Plan { collection: Collection; environment: string; setup: Setup; rows?: Record<string, unknown>[] }

export default function RunnerView({ tab, isNarrow }: { tab: Extract<ScreenTab, { kind: 'runner' }>; isNarrow: boolean }) {
  const { collections } = useApp();
  const collection = collections.find(({ id }) => id === tab.collectionId);
  // The run goes on while another workspace is open, where this collection isn't
  const last = useRef(collection);
  if (collection) last.current = collection;
  return last.current ? <Runner tab={tab} collection={last.current} isNarrow={isNarrow} /> : null;
}

function Runner({ tab, collection, isNarrow }: { tab: Extract<ScreenTab, { kind: 'runner' }>; collection: Collection; isNarrow: boolean }) {
  const { environments, activeEnvironment, openSaved, keepRun, updateEnvironment } = useApp();
  const suites = useMemo(() => readSuites(collection), [collection]);
  const context = useMemo((): Context => contextOf(collection), [collection]);

  const setups = useStored<Record<string, Setup>>('runSetup', {});
  const setup = { ...FIRST_SETUP, ...setups.value[collection.id] };
  const changeSetup = (changes: Partial<Setup>) => void setups.update((all) => ({ ...all, [collection.id]: { ...FIRST_SETUP, ...all[collection.id], ...changes } }));
  const [chosenEnvironment, setEnvironment] = useState<string | null>(null);
  const [file, setFile] = useState<DataFile | null>(null);
  const suite = suites.has(setup.suite) ? setup.suite : '';
  const steps = suites.get(suite)?.requests ?? [];
  const ofSuite = environmentsFor(collection, environments).find((item) => suiteNameOf(item) === suites.get(suite)?.info.environment);
  const environment = environments.find(({ name }) => name === chosenEnvironment)?.name ?? ofSuite?.name ?? (collection.environment || activeEnvironment);
  const chosen = suite ? steps : allRequests(collection).filter(({ id }) => !setup.leftOut.includes(id));

  const stored = useStored<PastRun[]>(RUNS, []);
  const past = useMemo(() => stored.value.filter(({ collectionId }) => collectionId === collection.id), [stored.value, collection.id]);

  // One from before there were rounds can't be shown any more
  const [run, setRun] = useState<Run | null>(() => (!tab.run?.id ? null : tab.run.status === 'done' ? tab.run : stopped(tab.run, 'PingPong was closed before it')));
  const [section, setSection] = useState(run ? 'results' : 'setup');
  /** An earlier run that is shown in place of the latest one */
  const [opened, setOpened] = useState<PastRun | null>(null);
  const [compared, setCompared] = useState<[PastRun, PastRun] | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const screenRef = useRef<HTMLDivElement>(null);
  // What is shown lags behind while many results arrive, so changes are made to this
  const live = useRef(run);
  const show = (next: Run) => { live.current = next; setRun(next); };
  const plan = useRef<Plan | null>(null);
  const began = useRef(0);
  const runners = useRef(new Map<number, CollectionRunner>());
  const control = useRef<NonNullable<RunOptions['control']>>({});
  // Closing the tab ends the run
  useEffect(() => () => { control.current.isCancelled = true; }, []);

  // What another screen asked to see
  useEffect(() => {
    const { suite: path, past: id } = tab.show ?? {};
    if (path !== undefined) {
      changeSetup({ suite: path });
      setSection('setup');
    }
    if (!id || stored.isLoading) return;
    const item = stored.value.find((other) => other.id === id);
    setOpened(!item || id === run?.id ? null : item);
    if (item) setSection('results');
  }, [tab.show, stored.isLoading]);

  const isActive = run?.status === 'running' || run?.status === 'paused';
  const rows = useMemo(() => (run ? rowsOf(run, context) : []), [run, context]);
  useEffect(() => {
    if (!run) return;
    const timer = setTimeout(() => run.items.length <= MOST_TO_KEEP && keepRun(tab.id, toKeep(run)), 300);
    return () => clearTimeout(timer);
  }, [run]);
  useEffect(() => {
    if (!run || isActive || !run.items.some(({ state }) => state === 'done')) return;
    const summary = toPast(run, collection.id, rows);
    updateStored<PastRun[]>(RUNS, [], (all) => trimRuns([...all.filter(({ id }) => id !== run.id), summary]))
      .catch((error) => toast.error(`This run could not be kept: ${messageOf(error)}`));
  }, [run, isActive]);

  const planNow = (): Plan => ({
    // The environment is chosen here, whatever the collection is bound to
    collection: { ...collection, environment: undefined } as Collection, environment, setup: { ...setup, suite },
    rows: file?.rows,
  });
  const runnerOf = (round: number): CollectionRunner => {
    const { collection: own, environment: activeEnvironment, setup: { suite: path }, rows: data } = plan.current!;
    const existing = runners.current.get(round);
    // Requests of a round share their values and cookies, and the next round starts without them
    const runner = existing ?? new CollectionRunner(own, { environments, activeEnvironment, suite: path || undefined, saved: data?.[round] });
    runners.current.set(round, runner);
    return runner;
  };

  /** Runs some of the listed requests, and shows each result as it arrives */
  const play = async (base: Run, positions: number[]) => {
    const current: NonNullable<RunOptions['control']> = {};
    control.current = current;
    const { setup: options, environment: into } = plan.current!;
    const isChosen = new Set(positions);
    const start = Date.now();
    began.current = start;
    show({ ...base, status: 'running', items: base.items.map((item, i) => (isChosen.has(i) ? { request: item.request, round: item.round, state: 'waiting' } : item)) });
    setSection('results');
    setOpened(null);
    setIsDetailOpen(false);
    const change = (position: number, changes: Partial<RunItem>) => show({ ...live.current!, items: live.current!.items.map((item, i) => (i === position ? { ...item, ...changes } : item)) });
    // A suite says itself whether it goes on after a failure
    const stopOnError = options.suite ? suites.get(options.suite)?.info.onFailure !== 'continue' : options.stopOnError;
    let failed = '';
    try {
      for (const [index, round] of [...new Set(positions.map((position) => base.items[position].round))].entries()) {
        if (current.isCancelled || (failed && stopOnError)) break;
        if (index && options.delay) await new Promise((resolve) => setTimeout(resolve, options.delay));
        const own = positions.filter((position) => base.items[position].round === round);
        await runnerOf(round).runAll(own.map((position) => base.items[position].request), {
          stopOnError, delay: options.delay, concurrent: options.suite ? 1 : options.concurrent, control: current,
          onStart: (i) => change(own[i], { state: 'running' }),
          onResult: (result, i) => {
            if (!result.passed) failed ||= result.requestName;
            const { body: _body, headers: _headers, base64: _base64, ...summary } = result;
            // Responses stay in memory, so of many rounds only those that explain something
            change(own[i], { state: 'done', result: round && result.passed ? summary : result });
            const kept = Object.entries(result.extractedVariables ?? {}).filter(([name]) => result.forEnvironment?.includes(name));
            // This is of the workspace that the run began in, also when another one is open by now
            if (kept.length) void updateEnvironment(into, (item) => withValues(item, Object.fromEntries(kept), true)).catch((error) => toast.error(`A value could not be kept in the environment: ${messageOf(error)}`));
          },
        });
      }
    } catch (error) {
      toast.error(`This collection can't run: ${messageOf(error)}`);
      return show(stopped(live.current!, messageOf(error)));
    }
    if (current.isCancelled) return;
    const end: Run = {
      ...live.current!, status: 'done', time: base.time + Date.now() - start,
      items: live.current!.items.map((item) => (item.state === 'waiting' ? { ...item, state: 'not run', why: `The run stopped after ${failed} failed` } : item)),
    };
    show(end);
    // Someone who is looking at it sees how it went
    if (screenRef.current?.offsetParent && !document.hidden) return;
    const outcomes = rowsOf(end, context).map(({ outcome }) => outcome);
    const passed = outcomes.filter((outcome) => outcome === 'passed').length;
    (passed === outcomes.length ? toast.success : toast.error)(passed === outcomes.length ? `${collection.name}: all ${passed} requests passed` : `${collection.name}: ${passed} of ${outcomes.length} requests passed`);
  };

  const start = async () => {
    plan.current = planNow();
    runners.current.clear();
    const rounds = file ? file.rows.map((row) => Object.entries(row).slice(0, 2).map(([name, value]) => `${name} ${typeof value === 'string' ? value : JSON.stringify(value)}`).join(', ').slice(0, 60)) : setup.repeat > 1 ? Array.from({ length: setup.repeat }, () => '') : undefined;
    const items = (rounds ?? ['']).flatMap((_, round) => chosen.map((request): RunItem => ({ request, round, state: 'waiting' })));
    await play({ id: uuidv4(), at: Date.now(), environment, suite, status: 'running', time: 0, ...(rounds && { rounds }), items }, items.map((_, index) => index));
  };
  /** Sends some of the requests of this run again. They still have the values that earlier ones saved, unless PingPong was closed since. */
  const again = async (positions: number[]) => {
    const base = live.current!;
    plan.current ??= { ...planNow(), environment: base.environment, setup: { ...setup, suite: base.suite } };
    const requests = new Map(allRequests(collection).map((request) => [request.id, request]));
    await play({ ...base, retries: (base.retries ?? 0) + 1, items: base.items.map((item) => ({ ...item, request: requests.get(item.request.id) ?? item.request })) }, positions);
  };
  const stop = () => {
    control.current.isCancelled = true;
    if (live.current) show({ ...stopped(live.current), time: live.current.time + Date.now() - began.current });
  };
  const pause = (isPaused: boolean) => {
    control.current.isPaused = isPaused;
    show({ ...live.current!, status: isPaused ? 'paused' : 'running' });
  };
  const exportResults = () => {
    const results = rows.map(({ name, method, outcome, why, round, item }) => ({
      // The url as it was saved, because the one that was sent can hold secret values
      name, method, url: item!.request.url, outcome, ...(run!.rounds && { round: round + 1 }), ...(why && { reason: why }),
      ...(item!.result && {
        status: item!.result.status, time: item!.result.time, size: item!.result.size,
        checks: item!.result.assertions.map(({ passed, message }) => ({ passed, message })),
      }),
    }));
    download(`${slug(collection.name)}-results.json`, JSON.stringify({ collection: collection.name, suite: run!.suite || undefined, environment: run!.environment, startedAt: new Date(run!.at).toISOString(), results }, null, 2), 'application/json');
  };

  const openerOf = (row: Row) => {
    const request = allRequests(collection).find(({ id }) => id === row.id);
    const result = row.item?.result;
    return request && (() => openSaved(collection, request, result?.headers ? toResponse(result as RunResult) : null));
  };
  const total = chosen.length * (file ? file.rows.length : setup.repeat);
  const left = rows.flatMap(({ outcome }, index) => (outcome === 'failed' || outcome === 'not sent' ? [index] : []));
  const status = { running: `Started ${run ? new Date(run.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''}`, paused: 'Paused', done: 'Done', cancelled: 'Stopped' };

  const main = isActive ? (
    <>
      <Button variant="outline" onClick={() => pause(run.status === 'running')}>{run.status === 'running' ? <><Pause /> Pause</> : <><Play /> Resume</>}</Button>
      <Button variant="outline" onClick={stop}><Square /> Stop</Button>
    </>
  ) : section === 'results' && run && !opened ? (
    <>
      {!!left.length && <Button variant="outline" onClick={() => void again(left)}><RotateCw /> Retry {left.length}</Button>}
      <Button disabled={!total} onClick={() => void start()}><Play /> Run again</Button>
    </>
  ) : <Button disabled={!total} onClick={() => void start()}><Play /> Run {total} {total === 1 ? 'request' : 'requests'}</Button>;
  const canExport = section === 'results' && run && !isActive && !opened;

  return (
    <div ref={screenRef} className="flex h-full flex-col">
      <header className="flex min-h-13 shrink-0 flex-wrap items-center gap-2 px-4 pt-2">
        <h1 className={cn('mr-auto min-w-0 truncate font-semibold', isNarrow ? 'text-base' : 'text-lg')}>Run {collection.name}</h1>
        {canExport && <Button variant="ghost" size={isNarrow ? 'icon' : 'default'} title="Export the results" aria-label="Export the results" onClick={exportResults}><Download /> {!isNarrow && 'Export'}</Button>}
        {!isNarrow && main}
      </header>
      <Tabs value={section} onValueChange={(next) => { setSection(String(next)); setCompared(null); setIsDetailOpen(false); }} className="shrink-0">
        <TabsList className="px-1">
          <TabsTrigger value="setup">Set up</TabsTrigger>
          <TabsTrigger value="results" disabled={!run && !opened}>Results</TabsTrigger>
          <TabsTrigger value="earlier">Earlier runs {!!past.length && <Count>{past.length}</Count>}</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {section === 'setup' && (
          <RunSetup
            collection={collection} context={context} suites={suites} steps={steps} environments={environments} environment={environment} onEnvironment={setEnvironment}
            setup={{ ...setup, suite }} onChange={changeSetup} file={file} onFile={setFile} isNarrow={isNarrow}
          />
        )}
        {section === 'results' && (opened ? (
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 flex-wrap items-center gap-2 border-b bg-card px-2 py-1.5"><Button variant="ghost" size="sm" onClick={() => { setOpened(null); setSection('earlier'); }}><ArrowLeft /> Earlier runs</Button><span className="text-muted-foreground">The run of {whenOf(opened.at)}</span></div>
            <div className="min-h-0 flex-1"><RunResults key={opened.id} rows={rowsOfPast(opened)} at={opened.at} environment={opened.environment} took={opened.took} status={opened.isStopped ? 'Stopped' : 'Done'} before={runsBefore(past, opened)} context={context} isNarrow={isNarrow} isDetailOpen={isDetailOpen} onDetail={setIsDetailOpen} onOpen={openerOf} onCompare={(before) => { setCompared([before, opened]); setSection('earlier'); }} /></div>
          </div>
        ) : run && (
          <RunResults
            key={run.id} rows={rows} at={run.at} environment={run.environment} took={isActive ? undefined : run.time} status={status[run.status]} rounds={run.rounds} before={runsBefore(past, run)} context={context} isNarrow={isNarrow} isDetailOpen={isDetailOpen} onDetail={setIsDetailOpen}
            onOpen={openerOf} onSendAgain={(row) => void again([Number(row.key)])}
            onCompare={(before) => { const now = past.find(({ id }) => id === run.id); if (now) { setCompared([before, now]); setSection('earlier'); } }}
          />
        ))}
        {section === 'earlier' && (compared
          ? <RunCompare before={compared[0]} after={compared[1]} onBack={() => setCompared(null)} />
          : <EarlierRuns runs={past} suiteName={(path) => suites.get(path)?.info.info.name ?? path} isNarrow={isNarrow} onOpen={(item) => { setOpened(item.id === run?.id ? null : item); setSection('results'); }} onCompare={(before, after) => setCompared([before, after])} />)}
      </div>
      {isNarrow && !(section === 'results' && isDetailOpen) && <footer className="flex shrink-0 gap-2 border-t bg-card p-3 *:flex-1">{main}</footer>}
    </div>
  );
}

function readSuites(collection: Collection): Map<string, Suite> {
  try {
    return suitesOf(collection);
  } catch (error) {
    console.error('Failed to read the suites:', error);
    return new Map();
  }
}
