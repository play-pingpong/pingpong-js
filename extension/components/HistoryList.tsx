import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Eye, Filter, Link, Lock, Pencil, RotateCw, Terminal, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import type { HistoryItem } from '../hooks/useHistory';
import { useStored } from '../hooks/useStored';
import { toCurl } from '../utils/curl';
import { shortUrl } from '../utils/draft';
import { EmptyState, Method, SearchField, TONES, dayOf, formatClock, formatTime, statusTone } from './bits';
import { confirm } from './Dialogs';
import { useUnlock, type PassphraseTask } from './PassphraseDialog';
import { nameOf } from './PastView';
import RowMenu from './RowMenu';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { Input } from './ui/input';

const SHOW = { all: 'All requests', success: 'Successful', failed: 'Failed' };
type Show = keyof typeof SHOW;

/** Sends a request from the history again, with the environment it was sent with */
export function useReplay() {
  const { openHistoryItem, send } = useApp();
  return (item: HistoryItem) => send(openHistoryItem(item), item.environment);
}

/** The requests sent from this workspace, newest first. In a narrow window a request unfolds, and next to the tabs it opens in one. */
export default function HistoryList({ isNarrow, onPassphrase, onOpen }: { isNarrow: boolean; onPassphrase: (task: PassphraseTask) => void; onOpen: () => void }) {
  const { history, isLocked, settings, activeTab, openHistoryItem, openScreen, deleteFromHistory, clearHistory, workspace } = useApp();
  const [search, setSearch] = useState('');
  const { isPassphraseSet } = usePassphrase();
  // Asked for once, and not in the way of the first request
  const encryptionHint = useStored('passphraseSetupShown', false);
  const replay = useReplay();
  const [show, setShow] = useState<Show>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  /** The requests chosen to compare, or null when not choosing */
  const [chosen, setChosen] = useState<string[] | null>(null);

  const days = useMemo(() => {
    const term = search.trim().toLowerCase();
    const groups = new Map<string, HistoryItem[]>();
    for (const item of history) {
      const isSuccess = statusTone(item.response.status) !== 'destructive';
      if (show !== 'all' && isSuccess !== (show === 'success')) continue;
      if (term && ![item.request.url, item.request.method, item.name, String(item.response.status)].some((text) => text?.toLowerCase().includes(term))) continue;
      const day = dayOf(item.timestamp);
      groups.set(day, [...(groups.get(day) ?? []), item]);
    }
    return [...groups];
  }, [history, search, show]);

  const choose = (id: string) => {
    // A third one takes the place of the first, so one pair after another can be compared
    const next = chosen!.includes(id) ? chosen!.filter((item) => item !== id) : [...chosen!.slice(-1), id];
    setChosen(next);
    if (next.length < 2) return;
    // Oldest first, so the changes read from left to right
    const items = history.filter((item) => next.includes(item.id)).reverse().map((item) => item.id);
    openScreen({ kind: 'compare', items: items as [string, string] });
    if (isNarrow) setChosen(null);
    onOpen();
  };
  const look = (item: HistoryItem) => { openScreen({ kind: 'past', item: item.id, title: `${formatClock(item.timestamp)} ${nameOf(item)}` }); onOpen(); };
  const edit = (item: HistoryItem) => { openHistoryItem(item); onOpen(); };
  const again = (item: HistoryItem) => { void replay(item); onOpen(); };
  const copy = async (text: string, what: string) => { await navigator.clipboard.writeText(text); toast.success(`${what} copied`); };

  if (isLocked) return <Locked />;
  if (!history.length) {
    return <EmptyState className="py-10" title="Nothing sent yet"><p>{settings.autoSaveHistory ? 'Each request you send shows up here, ready to send again.' : 'Saving to history is off. You can turn it on in Settings.'}</p></EmptyState>;
  }

  return (
    <>
      <div className="flex shrink-0 gap-2 p-3 pb-1">
        <SearchField label="Search history" value={search} onChange={setSearch} />
        {chosen ? <Button variant="outline" onClick={() => setChosen(null)}>Done</Button> : (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="icon" className={cn(show !== 'all' && 'text-brand')} aria-label={show === 'all' ? 'Show only some' : `Showing: ${SHOW[show]}`} title="Show only some" />}><Filter /></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto">
                {(Object.keys(SHOW) as Show[]).map((key) => <DropdownMenuCheckboxItem key={key} checked={show === key} onCheckedChange={() => setShow(key)}>{SHOW[key]}</DropdownMenuCheckboxItem>)}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={async () => {
                  if (await confirm({ title: 'Clear the history?', description: `This deletes every request in the history of ${workspace.name}. Saved requests stay. It can't be undone.`, action: 'Clear history' })) await clearHistory();
                }}><Trash2 /> Clear history</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button variant="outline" size="icon" aria-label="Compare two" title="Compare two" disabled={history.length < 2} onClick={() => setChosen([])}><ArrowLeftRight /></Button>
          </>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {!isPassphraseSet && !encryptionHint.value && !encryptionHint.isLoading && (
          <div className="mb-2 rounded-md bg-muted p-3">
            <p>Requests often hold tokens. You can encrypt your history with a passphrase.</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="outline" onClick={() => onPassphrase('set')}>Set a passphrase</Button>
              <Button size="sm" variant="ghost" onClick={() => encryptionHint.update(() => true)}>No thanks</Button>
            </div>
          </div>
        )}
        {chosen && <p role="status" className="px-2 pb-2 text-muted-foreground">{['Choose two responses to compare.', 'Choose one more response.'][chosen.length] ?? 'Choose another one to compare it with the last.'}</p>}
        {!days.length && <p className="px-2 py-6 text-center text-muted-foreground">Nothing in the history matches.</p>}
        {days.map(([day, items]) => (
          <section key={day} aria-label={day} className="mb-3">
            <h3 className="px-2 py-1 text-muted-foreground">{day}</h3>
            <ul>
              {items.map((item) => {
                const { method, url } = item.request;
                const isExpanded = isNarrow && expanded === item.id && !chosen;
                const isShown = chosen ? chosen.includes(item.id) : !isNarrow && activeTab.kind === 'past' && activeTab.item === item.id;
                return (
                  <li key={item.id} className={cn('rounded-md', (isExpanded || isShown) && 'bg-accent')}>
                    <RowMenu
                      name={`${method} ${shortUrl(url)}`}
                      className={cn(!isExpanded && !isShown && 'hover:bg-accent/60')}
                      actions={[
                        { label: 'Show details', icon: Eye, onClick: () => look(item) },
                        { label: 'Replay', icon: RotateCw, onClick: () => again(item) },
                        { label: 'Edit request', icon: Pencil, onClick: () => edit(item) },
                        { label: 'Copy as cURL', icon: Terminal, onClick: () => copy(toCurl(item.request), 'cURL command') },
                        { label: 'Copy address', icon: Link, onClick: () => copy(url, 'Address') },
                        ...(item.response.body ? [{ label: 'Copy response', icon: Copy, onClick: () => copy(item.response.body, 'Response') }] : []),
                        'separator',
                        { label: 'Delete', icon: Trash2, isDestructive: true, onClick: () => deleteFromHistory([item.id]) },
                      ]}
                    >
                      <label className={cn('pl-2', !chosen && 'hidden')}>
                        <Checkbox aria-label={`Compare ${method} ${shortUrl(url)}, ${formatClock(item.timestamp)}`} checked={!!chosen?.includes(item.id)} onCheckedChange={() => choose(item.id)} />
                      </label>
                      <button
                        type="button"
                        aria-expanded={chosen || !isNarrow ? undefined : isExpanded}
                        aria-current={isShown || undefined}
                        title={url}
                        onClick={() => (chosen ? choose(item.id) : !isNarrow ? look(item) : setExpanded(isExpanded ? null : item.id))}
                        onDoubleClick={() => !chosen && edit(item)}
                        className="grid min-w-0 flex-1 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-2 rounded-md py-1.5 pl-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                      >
                        <Method method={method} />
                        <span className="truncate font-mono text-[13px]">{shortUrl(url)}</span>
                        <span className={cn('rounded-sm px-1.5 text-xs leading-5 font-semibold', TONES[statusTone(item.response.status)])}>{item.response.status}</span>
                        <span className="col-start-2 truncate text-xs text-muted-foreground">{formatClock(item.timestamp)}, {formatTime(item.response.time)}</span>
                      </button>
                    </RowMenu>
                    {isExpanded && (
                      <div className="flex flex-wrap items-center gap-2 px-2 pb-2">
                        {item.environment && <span className="mr-auto flex min-w-0 items-center gap-2 text-muted-foreground"><span className="size-2 shrink-0 rounded-full bg-success" /><span className="truncate">{item.environment}</span></span>}
                        {/* Wrap together where the list is narrow */}
                        <span className="flex gap-2">
                          <Button size="sm" onClick={() => again(item)}><RotateCw /> Replay</Button>
                          <Button size="sm" variant="outline" onClick={() => edit(item)}><Pencil /> Edit</Button>
                          <Button size="sm" variant="outline" onClick={() => look(item)}><Eye /> Details</Button>
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

/** Asks for the passphrase right where the history would be */
function Locked() {
  const unlock = useUnlock();
  const [passphrase, setPassphrase] = useState('');
  const [problem, setProblem] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    setProblem((await unlock(passphrase)) ?? '');
    setIsBusy(false);
  };
  return (
    <form className="m-auto grid w-full max-w-80 gap-4 p-6" onSubmit={submit}>
      <Lock className="size-6 text-brand" />
      <div className="grid gap-1">
        <h2 className="text-base font-semibold">Your history is locked</h2>
        <p className="text-muted-foreground">Enter your passphrase to see it. Until then, new requests and open tabs aren't kept.</p>
      </div>
      <label className="grid gap-1.5"><span className="text-muted-foreground">Passphrase</span><Input type="password" autoComplete="current-password" aria-invalid={!!problem} value={passphrase} onChange={(event) => { setPassphrase(event.target.value); setProblem(''); }} /></label>
      {problem && <p role="alert" className="text-destructive">{problem}</p>}
      <Button type="submit" disabled={!passphrase || isBusy}>Unlock history</Button>
    </form>
  );
}
