import React, { useState } from 'react';
import { ArrowLeft, ArrowLeftRight, X } from 'lucide-react';
import { cn } from 'cn';
import { compareRuns, oftenFailing, type PastItem, type PastRun } from '../utils/runs';
import { EmptyState, Method, StatusBadge, formatTime } from './bits';
import Choice from './Choice';
import { OutcomeIcon, namesOf } from './RunResults';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';

const countOf = (run: PastRun, outcome: PastItem['outcome']): number => run.items.filter((item) => item.outcome === outcome).length;

const Result = ({ run }: { run: PastRun }) => {
  const failed = countOf(run, 'failed');
  const notSent = countOf(run, 'not sent');
  return (
    <>
      <span className={failed ? 'text-destructive' : 'text-success'}>{failed ? `${failed} failed` : notSent ? `${countOf(run, 'passed')} passed` : 'All passed'}</span>
      {!!notSent && <span className="text-muted-foreground">, {notSent} not sent</span>}
    </>
  );
};

/** The latest runs of a collection, with a cell for each request, so a pattern shows at a glance */
export default function EarlierRuns({ runs, suiteName, isNarrow, onOpen, onCompare }: { runs: PastRun[]; suiteName: (path: string) => string; isNarrow: boolean; onOpen: (run: PastRun) => void; onCompare: (before: PastRun, after: PastRun) => void }) {
  const [environment, setEnvironment] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const shown = runs.filter((run) => !environment || run.environment === environment);
  const pair = shown.filter(({ id }) => chosen.includes(id));
  const names = namesOf(runs);
  if (!runs.length) return <EmptyState className="h-full" title="No runs yet"><p>The last 20 runs of a collection are kept here, without their responses.</p></EmptyState>;

  // The newest run says which requests there are, and the others follow it
  const columns = [...new Map(shown.flatMap(({ items }) => items).map((item) => [item.id, item])).values()];
  const folders = columns.reduce<{ name: string; items: PastItem[] }[]>((found, item) => {
    const own = found.find(({ name }) => name === item.folder);
    if (own) own.items.push(item);
    else found.push({ name: item.folder, items: [item] });
    return found;
  }, []);
  const often = oftenFailing(shown);
  const toggle = (id: string, isOn: boolean) => setChosen(isOn ? [...chosen.filter((other) => shown.some((run) => run.id === other)).slice(-1), id] : chosen.filter((other) => other !== id));

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-4 py-3">
        <Choice label="Environment" value={environment} options={[{ value: '', label: 'All environments' }, ...[...new Set(runs.map((run) => run.environment))].map((name) => ({ value: name, label: name }))]} onChange={setEnvironment} />
        <span className="ml-auto text-muted-foreground">{pair.length === 2 ? '2 chosen' : 'Choose 2 to compare'}</span>
        <Button variant="outline" disabled={pair.length !== 2} onClick={() => onCompare(pair[1], pair[0])}><ArrowLeftRight /> Compare</Button>
      </div>
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead>
          <tr className="text-muted-foreground [&>th]:border-y [&>th]:px-2 [&>th]:py-2 [&>th]:font-normal">
            <th className="w-10"><span className="sr-only">Compare</span></th>
            <th>When</th>
            {!isNarrow && <th>Environment</th>}
            {!isNarrow && <th className="w-[48%]"><span className="flex gap-3 text-xs">{folders.map(({ name, items }) => <span key={name} className="min-w-0 truncate" style={{ flex: `${items.length} 1 0` }}>{name || 'Requests'}</span>)}</span></th>}
            <th>Result</th>
            <th className="pr-4">Took</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((run) => {
            const isChosen = chosen.includes(run.id);
            const when = names.get(run.id)!;
            return (
              <tr key={run.id} className={cn('[&>*]:border-b [&>*]:px-2 [&>*]:py-2', isChosen && 'bg-card')}>
                <td><Checkbox className="mx-auto" aria-label={`Compare ${when}`} checked={isChosen} onCheckedChange={(isOn) => toggle(run.id, isOn)} /></td>
                <th scope="row" className="font-medium">
                  <button type="button" className="rounded-sm text-left outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={() => onOpen(run)}>{when}</button>
                  {(run.suite || run.rounds > 1 || run.retries || run.isStopped || isNarrow) && <span className="block text-xs font-normal text-muted-foreground">{[isNarrow && run.environment, run.suite && suiteName(run.suite), run.rounds > 1 && `${run.rounds} rounds`, run.retries && 'after a retry', run.isStopped && 'stopped'].filter(Boolean).join(', ')}</span>}
                </th>
                {!isNarrow && <td>{run.environment}</td>}
                {!isNarrow && (
                  <td>
                    <span className="flex gap-3">
                      {folders.map(({ name, items }) => (
                        <span key={name} className="flex min-w-0 gap-1" style={{ flex: `${items.length} 1 0` }}>
                          {items.map(({ id, name: request }) => {
                            const item = run.items.find((other) => other.id === id);
                            return <span key={id} title={`${request}${item ? `, ${item.outcome}${item.why ? `: ${item.why}` : ''}` : ', not in this run'}`} className={cn('flex h-5 min-w-0 flex-1 items-center justify-center overflow-hidden rounded-xs', item?.outcome === 'passed' && 'bg-success-muted', item?.outcome === 'failed' && 'bg-destructive text-background', item?.outcome === 'not sent' && 'border border-dashed border-muted-foreground')}>{item?.outcome === 'failed' && columns.length <= 40 && <X className="size-3" />}</span>;
                          })}
                        </span>
                      ))}
                    </span>
                  </td>
                )}
                <td><Result run={run} /></td>
                <td className="pr-4 whitespace-nowrap text-muted-foreground">{!!run.took && formatTime(run.took)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!!often.length && (
        <section className="grid gap-1 p-4">
          <h2 className="font-semibold">Fails often</h2>
          <ul>
            {often.map(({ id, name, method, failed, of, notes }) => (
              <li key={id} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 border-b py-2.5">
                <Method method={method} className="w-9" /><span className="min-w-32 font-medium">{name}</span><span className="text-destructive">{failed} of {of} runs</span>
                {!!notes.length && <span className="text-muted-foreground">{notes.join('. ')}.</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** Two runs next to each other */
export function RunCompare({ before, after, onBack }: { before: PastRun; after: PastRun; onBack: () => void }) {
  const [changesOnly, setChangesOnly] = useState(true);
  const all = compareRuns(before, after);
  const changed = all.filter(({ isChanged }) => isChanged);
  const names = namesOf([before, after]);
  const shown = changesOnly ? changed : all;
  const side = (item: PastItem | undefined) => item ? (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1"><OutcomeIcon outcome={item.outcome} />{!!item.status && <StatusBadge status={item.status} statusText="" />}{item.time !== undefined && <span className="text-muted-foreground">{formatTime(item.time)}</span>}{item.why && <span className="basis-full text-xs text-muted-foreground">{item.why}</span>}</span>
  ) : <span className="text-muted-foreground">Not in this run</span>;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 px-2 py-2">
        <Button variant="ghost" onClick={onBack}><ArrowLeft /> Earlier runs</Button>
        <label className="ml-auto flex items-center gap-2 pr-2"><Switch checked={changesOnly} onCheckedChange={setChangesOnly} /> Changes only</label>
      </div>
      <table className="w-full table-fixed border-separate border-spacing-0 text-left">
        <thead>
          <tr className="[&>th]:border-y [&>th]:px-4 [&>th]:py-2 [&>th]:align-top [&>th]:font-medium">
            <th className="w-[34%] font-normal! text-muted-foreground">{changed.length === 1 ? '1 request is different' : changed.length ? `${changed.length} requests are different` : 'Request'}</th>
            {[before, after].map((run) => <th key={run.id}>{names.get(run.id)}<span className="block text-xs font-normal text-muted-foreground">{run.environment}, <Result run={run} /></span></th>)}
          </tr>
        </thead>
        <tbody>
          {shown.map((item) => (
            <tr key={item.id} className="[&>*]:border-b [&>*]:px-4 [&>*]:py-2 [&>*]:align-top">
              <th scope="row" className="font-normal"><span className="flex gap-2.5"><Method method={item.method} className="w-9 shrink-0 leading-5" /><span className="min-w-0 break-words">{item.name}</span></span></th>
              <td>{side(item.before)}</td>
              <td className={cn(item.isChanged && !changesOnly && 'bg-card')}>{side(item.after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!shown.length && <EmptyState title="Every request went the same way in both runs" />}
    </div>
  );
}
