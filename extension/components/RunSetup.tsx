import React, { useMemo } from 'react';
import { ChevronRight, FileUp, TriangleAlert, X } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Collection, ProjectSuite } from '@pingpong-js/core';
import { cn } from 'cn';
import type { Environment } from '../hooks/useEnvironments';
import { MOST_ROUNDS, readRows, type DataRow } from '../utils/dataFile';
import { allRequests, authSources, foldersIn, requestsIn } from '../utils/project';
import type { Context } from '../utils/runs';
import { namesIn } from '../utils/variables';
import { EmptyState, Method, messageOf, pickFile } from './bits';
import Choice from './Choice';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Input } from './ui/input';

/** How a collection runs. It is remembered for each collection. */
export interface Setup { leftOut: string[]; suite: string; repeat: number; delay: number; concurrent: number; stopOnError: boolean }
export const FIRST_SETUP: Setup = { leftOut: [], suite: '', repeat: 1, delay: 0, concurrent: 1, stopOnError: false };
export interface DataFile { name: string; rows: DataRow[] }

interface RunSetupProps {
  collection: Collection;
  context: Context;
  suites: Map<string, ProjectSuite>;
  /** The requests of the suite that is chosen */
  steps: any[];
  environments: Environment[];
  environment: string;
  onEnvironment: (name: string) => void;
  setup: Setup;
  onChange: (changes: Partial<Setup>) => void;
  file: DataFile | null;
  onFile: (file: DataFile | null) => void;
  isNarrow: boolean;
}

export default function RunSetup(props: RunSetupProps) {
  const { collection, suites, steps, setup, onChange, isNarrow } = props;
  const all = allRequests(collection);
  const count = all.filter(({ id }) => !setup.leftOut.includes(id)).length;
  const suite = suites.get(setup.suite);
  const list = (
    <section aria-label="Requests to run" className="grid content-start gap-3 p-4">
      {!!suites.size && (
        <Row label="What to run">
          <Choice label="What to run" value={suite ? setup.suite : ''} options={[{ value: '', label: 'Requests I choose' }, ...[...suites].map(([path, item]) => ({ value: path, label: item.info.name }))]} onChange={(next) => onChange({ suite: next })} />
        </Row>
      )}
      <h2 className="flex items-baseline justify-between gap-3 font-semibold">
        Requests, in the order they are sent <span className="shrink-0 font-normal text-muted-foreground">{suite ? steps.length : `${count} of ${all.length}`}</span>
      </h2>
      {suite ? (
        <ol className="grid">
          {steps.map((request, index) => <li key={index} className="flex h-8 items-center gap-2"><span className="w-6 text-right text-muted-foreground">{index + 1}</span><Method method={request.method} className="w-9" /><span className="min-w-0 truncate">{request.name}</span><Flow id={request.id} context={props.context} /></li>)}
        </ol>
      ) : all.length ? (
        <>
          <Missing {...props} />
          <Picker node={collection} context={props.context} leftOut={setup.leftOut} onChange={(leftOut) => onChange({ leftOut })} />
        </>
      ) : <EmptyState title="This collection has no requests yet" />}
    </section>
  );
  if (isNarrow) return <div><Options {...props} suite={suite} />{list}</div>;
  return (
    <div className="grid min-h-full grid-cols-[minmax(0,3fr)_minmax(17rem,2fr)]">
      {list}
      <aside aria-label="How to run them" className="border-l"><Options {...props} suite={suite} /></aside>
    </div>
  );
}

const Row = ({ label, note, children }: { label: string; note?: React.ReactNode; children: React.ReactNode }) => (
  <div className="grid min-w-0 content-start gap-1.5"><span className="font-medium">{label}</span>{children}{note && <span className="text-xs text-muted-foreground">{note}</span>}</div>
);
const Amount = ({ label, value, unit, min, max, isOff, onChange }: { label: string; value: number; unit?: string; min: number; max: number; isOff?: boolean; onChange: (value: number) => void }) => (
  <span className="relative block">
    <Input
      type="number" aria-label={label} min={min} max={max} disabled={isOff} key={value} defaultValue={value} className={cn('[appearance:textfield]', unit && 'pr-14')}
      onBlur={(event) => onChange(Math.min(max, Math.max(min, Math.round(event.target.valueAsNumber) || min)))} onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
    />
    {unit && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">{unit}</span>}
  </span>
);

function Options({ collection, environments, environment, onEnvironment, setup, onChange, file, onFile, suite, isNarrow }: RunSetupProps & { suite?: ProjectSuite }) {
  const choose = () => pickFile('.csv,.json,.tsv,.txt', async (chosen) => {
    try {
      const rows = readRows(chosen.name, await chosen.text());
      onFile({ name: chosen.name, rows: rows.slice(0, MOST_ROUNDS) });
      if (rows.length > MOST_ROUNDS) toast(`${chosen.name} has ${rows.length} rows. A run uses the first ${MOST_ROUNDS}.`);
    } catch (error) {
      toast.error(`${chosen.name} can't be used: ${messageOf(error)}`);
    }
  });
  const more = (
    <>
      <Row label="Run with a data file" note={file ? `Runs once for each row, with the variables ${[...new Set(file.rows.flatMap(Object.keys))].join(', ')}.` : 'Runs once for each row. Each column is a variable.'}>
        {file ? (
          <span className="flex h-8 items-center gap-2 rounded-lg border border-input pr-1 pl-3"><span className="min-w-0 truncate">{file.name}</span><span className="ml-auto shrink-0 text-muted-foreground">{file.rows.length} {file.rows.length === 1 ? 'row' : 'rows'}</span><Button variant="ghost" size="icon-xs" aria-label={`Run without ${file.name}`} title="Remove" onClick={() => onFile(null)}><X /></Button></span>
        ) : <Button variant="outline" className="font-normal" onClick={choose}><FileUp /> Choose a CSV or JSON file</Button>}
      </Row>
      <div className="grid grid-cols-2 gap-3">
        <Row label="Wait between"><Amount label="Wait between requests" unit="ms" value={setup.delay} min={0} max={600_000} onChange={(delay) => onChange({ delay })} /></Row>
        <Row label="At the same time"><Amount label="Requests at the same time" value={suite ? 1 : setup.concurrent} min={1} max={20} isOff={!!suite} onChange={(concurrent) => onChange({ concurrent })} /></Row>
      </div>
      {!suite && setup.concurrent > 1 && <p className="text-warning">A request can't rely on what another one saves when they run at the same time.</p>}
      {suite ? <p className="text-muted-foreground">{suite.info.name} {suite.onFailure === 'continue' ? 'goes on after a failure.' : 'stops when a request fails.'}</p>
        : <label className="flex items-center justify-between gap-3 font-medium">Stop when a request fails <Checkbox checked={setup.stopOnError} onCheckedChange={(stopOnError) => onChange({ stopOnError })} /></label>}
      <p className="text-xs text-muted-foreground">PingPong remembers these for {collection.name}, but not the data file.</p>
    </>
  );
  const summary = [file ? file.name : '', setup.delay ? `${setup.delay} ms between` : 'No wait', suite || setup.concurrent === 1 ? 'one at a time' : `${setup.concurrent} at a time`].filter(Boolean).join(', ');
  return (
    <div className={cn('grid content-start p-4', isNarrow ? 'gap-3 border-b' : 'gap-5')}>
      <div className={cn('grid gap-3', isNarrow ? 'grid-cols-2' : 'gap-5')}>
        <Row label="Environment" note={isNarrow ? undefined : 'Used for this run only.'}>
          <Choice label="Environment" className="w-full" value={environment} options={environments.map(({ name }) => ({ value: name, label: name }))} onChange={onEnvironment} />
        </Row>
        <Row label="Repeat"><Amount label="Repeat" unit={file ? 'rows' : 'times'} value={file ? file.rows.length : setup.repeat} min={1} max={MOST_ROUNDS} isOff={!!file} onChange={(repeat) => onChange({ repeat })} /></Row>
      </div>
      {isNarrow ? (
        <details className="group">
          <summary className="flex h-8 cursor-pointer list-none items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"><ChevronRight className="size-4 text-muted-foreground transition-transform group-open:rotate-90" /> More options <span className="ml-auto truncate text-xs text-muted-foreground">{summary}</span></summary>
          <div className="grid gap-4 pt-3">{more}</div>
        </details>
      ) : more}
    </div>
  );
}

/** Warns when a request needs a value that only a request outside the run saves */
function Missing({ collection, context, environments, environment, setup, onChange, file }: RunSetupProps) {
  const inherited = useMemo(() => new Map(allRequests(collection).filter(({ auth }) => auth?.type === 'inherit').map(({ id }) => [id, namesIn(JSON.stringify(authSources(collection, id).find((source) => source.auth)?.auth ?? ''))])), [collection]);
  const isLeftOut = new Set(setup.leftOut);
  const known = new Set([
    ...((collection as any).variables ?? []), ...environments.filter(({ name }) => name === environment).flatMap(({ variables }) => variables),
  ].filter(({ enabled, value }) => enabled !== false && value).map(({ key }) => key).concat(file ? Object.keys(file.rows[0]) : []));
  const problems = allRequests(collection).filter(({ id }) => !isLeftOut.has(id)).flatMap((request) =>
    [...new Set([...context.uses.get(request.id) ?? [], ...inherited.get(request.id) ?? []])]
      .map((name) => context.savers.get(name) && !known.has(name) ? { name, saver: context.savers.get(name) } : null)
      .flatMap((need) => (need && isLeftOut.has(need.saver.id) ? [{ request, ...need }] : [])));
  if (!problems.length) return null;
  const savers = [...new Map(problems.map(({ saver }) => [saver.id, saver])).values()];
  const users = [...new Set(problems.map(({ request }) => request.name as string))];
  const listOf = (names: string[]) => (names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more requests` : names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]);
  return (
    <div role="status" className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-warning-muted px-3 py-2.5 text-warning">
      <TriangleAlert className="size-4 shrink-0" />
      <span className="min-w-48 flex-1">{listOf(users)} {users.length > 1 ? 'use' : 'uses'} a value that {listOf(savers.map(({ name }) => name))} {savers.length > 1 ? 'save, and they are off.' : `saves, and ${savers[0].name} is off.`}</span>
      <Button variant="outline" size="sm" className="border-warning bg-transparent text-warning hover:text-warning dark:border-warning dark:bg-transparent" onClick={() => onChange({ leftOut: setup.leftOut.filter((id) => !savers.some((saver) => saver.id === id)) })}>Turn {savers.length > 1 ? 'them' : 'it'} on</Button>
    </div>
  );
}

/** What a request saves for others, or needs from them */
function Flow({ id, context }: { id: string; context: Context }) {
  const saves = context.saves.get(id) ?? [];
  const names = saves.length ? saves : context.uses.get(id) ?? [];
  if (!names.length) return null;
  return <span className="ml-auto truncate pl-2 text-xs text-muted-foreground">{saves.length ? 'saves' : 'uses'} <span className="font-mono text-code-variable">{names.join(', ')}</span></span>;
}

/** Requests and folders with checkboxes. A folder's checkbox is for everything in it. */
function Picker({ node, context, leftOut, onChange, depth = 0 }: { node: any; context: Context; leftOut: string[]; onChange: (leftOut: string[]) => void; depth?: number }) {
  const box = (item: any, ids: string[], label: React.ReactNode) => {
    const on = ids.filter((id) => !leftOut.includes(id)).length;
    return (
      <label className={cn('flex h-8 items-center gap-2.5 rounded-md hover:bg-accent/60', !on && 'text-muted-foreground')} style={{ paddingLeft: depth * 24 }}>
        <Checkbox checked={!!ids.length && on === ids.length} indeterminate={on > 0 && on < ids.length} disabled={!ids.length} aria-label={`Run ${item.name}`} onCheckedChange={(checked) => onChange(checked ? leftOut.filter((id) => !ids.includes(id)) : [...new Set([...leftOut, ...ids])])} />
        {label}
      </label>
    );
  };
  return (
    <ul>
      {!depth && <li>{box({ name: 'all requests' }, allRequests(node).map(({ id }) => id), <span className="font-medium">All requests</span>)}</li>}
      {requestsIn(node).map((request) => <li key={request.id}>{box(request, [request.id], <><Method method={request.method} className="w-9 shrink-0" /><span className="min-w-0 truncate">{request.name}</span><Flow id={request.id} context={context} /></>)}</li>)}
      {foldersIn(node).map((folder) => (
        <li key={folder.id}>
          {box(folder, allRequests(folder).map(({ id }) => id), <span className="truncate font-medium">{folder.name}</span>)}
          <Picker node={folder} context={context} leftOut={leftOut} onChange={onChange} depth={depth + 1} />
        </li>
      ))}
    </ul>
  );
}
