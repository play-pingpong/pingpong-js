import React, { useState } from 'react';
import { ChevronRight, FolderOpen, Send, Upload, type LucideIcon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { RequestTab } from '../hooks/useTabs';
import { fromCurl } from '../utils/curl';
import { queryFields } from '../utils/draft';
import { exampleCollection } from '../utils/example';
import { openImport } from './TransferDialogs';
import { Button } from './ui/button';

/** Two bounces of a ball, brighter towards where it is now */
const DOTS = ([[30.3, 207.7, 15, 40], [220.1, 413.9, 17, 14]] as const).flatMap(([from, to, count, top]) =>
  Array.from({ length: count }, (_, i) => {
    const share = i / (count - 1);
    return { x: from + (to - from) * share, y: top + (107 - top) * (2 * share - 1) ** 2, opacity: 0.35 + 0.63 * share };
  }));

/** In place of an empty request, while there is nothing else yet */
export default function FirstStart({ tab, isNarrow }: { tab: RequestTab; isNarrow: boolean }) {
  const { updateDraft, send, updateCollections, openScreen } = useApp();
  const [url, setUrl] = useState('');
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!url.trim()) return;
    const changes = { url: url.trim(), params: queryFields(url.trim()) };
    updateDraft(tab.id, changes);
    void send({ ...tab, draft: { ...tab.draft, ...changes } });
  };
  const paste = (event: React.ClipboardEvent) => {
    const pasted = fromCurl(event.clipboardData.getData('text/plain'));
    if (!pasted) return;
    event.preventDefault();
    updateDraft(tab.id, pasted);
  };
  const lookAtExample = async () => {
    const example = exampleCollection(uuidv4);
    await updateCollections((all) => [...all, example]);
    openScreen({ kind: 'runner', collectionId: example.id });
  };
  const option = (Icon: LucideIcon, title: string, note: string, onClick: () => void) => (
    <button type="button" className="flex w-full items-center gap-3 px-3 py-3 text-left outline-none not-first:border-t hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={onClick}>
      <Icon className="size-5 shrink-0 text-muted-foreground" />
      <span className="min-w-0"><span className="block font-medium">{title}</span><span className="block text-muted-foreground">{note}</span></span>
      <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground" />
    </button>
  );
  return (
    <div className="flex min-h-full flex-col p-6">
      <div className={cn('m-auto grid w-full max-w-[35rem]', isNarrow ? 'gap-6' : 'gap-8')}>
        <svg aria-hidden="true" viewBox="0 0 560 130" className="w-full">
          {DOTS.map(({ x, y, opacity }) => <circle key={x} cx={x} cy={y} r="2.5" className="fill-brand" opacity={opacity} />)}
          <circle cx="436" cy="66" r="12" className="fill-brand" />
          <path d="M2 128h556" className="stroke-input" strokeWidth="4" strokeLinecap="round" />
          <path d="M318 128V86" className="stroke-muted-foreground" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <header className="grid gap-2">
          <h2 className={cn('font-bold tracking-tight text-balance', isNarrow ? 'text-2xl' : 'text-3xl')}>Send a request, see what comes back</h2>
          <p className={cn('text-muted-foreground', !isNarrow && 'text-base')}>Type an address, or paste a cURL command and PingPong fills in the rest.</p>
        </header>
        <form className="flex flex-wrap gap-2" onSubmit={submit}>
          <input
            autoFocus type="text" inputMode="url" autoComplete="off" spellCheck={false} aria-label="Address" placeholder="https://api.example.com"
            className={cn('h-10 min-w-0 flex-1 rounded-md border border-input bg-card px-3 font-mono text-[13px] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40', isNarrow && 'basis-full')}
            value={url} onChange={(event) => setUrl(event.target.value)} onPaste={paste}
          />
          <Button type="submit" size="lg" className={cn('h-10 px-5', isNarrow && 'flex-1')} disabled={!url.trim()}><Send /> Send</Button>
        </form>
        <div className="overflow-hidden rounded-md border bg-card">
          {option(Upload, 'Bring your collections', 'From Postman, OpenCollection or another PingPong', openImport)}
          {option(FolderOpen, 'Look at an example', 'A small collection with checks, ready to run', () => void lookAtExample())}
        </div>
      </div>
    </div>
  );
}
