import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Filter, Link, Lock, Pencil, RotateCw, Terminal, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import type { HistoryItem } from '../hooks/useHistory';
import { useStored } from '../hooks/useStored';
import { toCurl } from '../utils/curl';
import { shortUrl } from '../utils/draft';
import { EmptyState, Method, TONES, formatClock, formatTime, statusTone } from './bits';
import { confirm } from './Dialogs';
import type { PassphraseTask } from './PassphraseDialog';
import RowMenu from './RowMenu';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';

const SHOW = { all: 'All requests', success: 'Successful', failed: 'Failed' };
type Show = keyof typeof SHOW;

function dayOf(timestamp: string): string {
  const date = new Date(timestamp);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', ...(date.getFullYear() !== yesterday.getFullYear() && { year: 'numeric' }) });
}

/** Sends a request from the history again, with the environment it was sent with */
export function useReplay() {
  const { openHistoryItem, send } = useApp();
  return (item: HistoryItem) => send(openHistoryItem(item), item.environment);
}

/** The requests sent from this workspace, newest first */
export default function HistoryList({ search, onPassphrase, onOpen }: { search: string; onPassphrase: (task: PassphraseTask) => void; onOpen: () => void }) {
  const { history, isLocked, settings, openHistoryItem, openScreen, deleteFromHistory, clearHistory, workspace } = useApp();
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
    const next = chosen!.includes(id) ? chosen!.filter((item) => item !== id) : [...chosen!, id];
    if (next.length < 2) return setChosen(next);
    // Oldest first, so the changes read from left to right
    const items = history.filter((item) => next.includes(item.id)).reverse().map((item) => item.id);
    openScreen({ kind: 'compare', items: items as [string, string] });
    setChosen(null);
    onOpen();
  };
  const edit = (item: HistoryItem) => { openHistoryItem(item); onOpen(); };
  const again = (item: HistoryItem) => { void replay(item); onOpen(); };
  const copy = async (text: string, what: string) => { await navigator.clipboard.writeText(text); toast.success(`${what} copied`); };

  if (isLocked) {
    return (
      <EmptyState className="py-10" title="Your history is locked">
        <p>Enter your passphrase to see it. Until then, new requests aren't added.</p>
        <Button onClick={() => onPassphrase('unlock')}><Lock /> Unlock history</Button>
      </EmptyState>
    );
  }
  if (!history.length) {
    return <EmptyState className="py-10" title="Nothing sent yet"><p>{settings.autoSaveHistory ? 'Each request you send shows up here, ready to send again.' : 'Saving to history is off. You can turn it on in Settings.'}</p></EmptyState>;
  }

  return (
    <div className="p-2">
      {!isPassphraseSet && !encryptionHint.value && !encryptionHint.isLoading && (
        <div className="mb-2 rounded-md bg-muted p-3">
          <p>Requests often hold tokens. You can encrypt your history with a passphrase.</p>
          <div className="mt-2 flex gap-2">
            <Button size="sm" variant="outline" onClick={() => onPassphrase('set')}>Set a passphrase</Button>
            <Button size="sm" variant="ghost" onClick={() => encryptionHint.update(() => true)}>No thanks</Button>
          </div>
        </div>
      )}
      <div className="mb-1 flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="text-muted-foreground" />}><Filter /> {SHOW[show]}</DropdownMenuTrigger>
          <DropdownMenuContent className="w-auto">
            {(Object.keys(SHOW) as Show[]).map((key) => <DropdownMenuItem key={key} onClick={() => setShow(key)}>{SHOW[key]}</DropdownMenuItem>)}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="sm" className={cn('ml-auto text-muted-foreground', chosen && 'bg-secondary text-foreground')} aria-pressed={!!chosen} disabled={history.length < 2} onClick={() => setChosen(chosen ? null : [])}><ArrowLeftRight /> Compare</Button>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" aria-label="Clear history" title="Clear history" onClick={async () => {
          if (await confirm({ title: 'Clear the history?', description: `This deletes every request in the history of ${workspace.name}. Saved requests stay. It can't be undone.`, action: 'Clear history' })) await clearHistory();
        }}><Trash2 /></Button>
      </div>
      {chosen && <p role="status" className="px-2 pb-2 text-muted-foreground">{chosen.length ? 'Choose one more response.' : 'Choose two responses to compare.'}</p>}
      {!days.length && <p className="px-2 py-6 text-center text-muted-foreground">Nothing in the history matches.</p>}
      {days.map(([day, items]) => (
        <section key={day} aria-label={day} className="mb-3">
          <h3 className="px-2 py-1 text-muted-foreground">{day}</h3>
          <ul>
            {items.map((item) => {
              const { method, url } = item.request;
              const isExpanded = expanded === item.id && !chosen;
              return (
                <li key={item.id} className={cn('rounded-md', isExpanded && 'bg-accent')}>
                  <RowMenu
                    name={`${method} ${shortUrl(url)}`}
                    className={cn(!isExpanded && 'hover:bg-accent/60')}
                    actions={[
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
                      aria-expanded={chosen ? undefined : isExpanded}
                      title={url}
                      onClick={() => (chosen ? choose(item.id) : setExpanded(isExpanded ? null : item.id))}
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
                    <div className="flex flex-wrap items-center gap-2 px-2 pb-2 pl-13">
                      {item.environment && <span className="mr-auto flex min-w-0 items-center gap-2 text-muted-foreground"><span className="size-2 shrink-0 rounded-full bg-success" /><span className="truncate">{item.environment}</span></span>}
                      {/* Wrap together where the list is narrow */}
                      <span className="flex gap-2">
                        <Button size="sm" onClick={() => again(item)}><RotateCw /> Replay</Button>
                        <Button size="sm" variant="outline" onClick={() => edit(item)}><Pencil /> Edit request</Button>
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
  );
}
