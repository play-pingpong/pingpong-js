import React, { useEffect, useRef, useState } from 'react';
import { Download, Lock, LockOpen, RotateCcw, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import { useTheme } from '../contexts/ThemeContext';
import { DEFAULT_APP_SETTINGS } from '../hooks/useAppSettings';
import { fromBackup, toBackup } from '../utils/backup';
import { notSentByBrowser } from '../utils/browserHeaders';
import { MOST_IN_BODY } from '../utils/history';
import platformAPI from '../utils/platformAPI';
import { SHORTCUTS, keysOf } from '../utils/shortcuts';
import { measureStorage, type StorageUse } from '../utils/storageUse';
import { Keys, Screen, download, formatSize, messageOf, pickFile } from './bits';
import { confirm } from './Dialogs';
import Choice from './Choice';
import type { PassphraseTask } from './PassphraseDialog';
import { Amount } from './RunSetup';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';

const LINKS = [
  ['Website', 'https://www.playpingpong.app'],
  // The source code and its issues can come back here once the repository is public
  ['Buy the author a coffee', 'https://buymeacoffee.com/0xdps'],
];
const SECTIONS = ['Appearance', 'New requests', 'History', 'Your data', 'Shortcuts', 'About'] as const;
const THEMES = [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']] as const;
const SIZES = ['11', '12', '13', '14', '15', '16', '18'];

export default function SettingsView({ isNarrow, onPassphrase }: { isNarrow: boolean; onPassphrase: (task: PassphraseTask) => void }) {
  const { settings, updateSettings, isLocked } = useApp();
  const { isPassphraseSet, currentPassphrase } = usePassphrase();
  const { mode, setMode } = useTheme();
  const [section, setSection] = useState<string>(SECTIONS[0]);
  const listRef = useRef<HTMLDivElement>(null);
  const sections = () => [...listRef.current!.querySelectorAll<HTMLElement>('section')];
  const onScroll = () => {
    const { scrollTop, scrollHeight, clientHeight } = listRef.current!;
    const passed = sections().filter((item) => item.offsetTop - listRef.current!.offsetTop <= scrollTop + 60);
    const isAtEnd = scrollTop + clientHeight >= scrollHeight - 4;
    setSection((isAtEnd ? sections() : passed).slice(-1)[0]?.dataset.title ?? SECTIONS[0]);
  };

  const exportData = async () => {
    const isAllowed = await confirm({
      title: 'Back up everything?',
      description: `The file has every workspace${isPassphraseSet ? ', without the encrypted history' : ' and its history'}. Secret variables, credentials in Auth and in headers, cookies and your passphrase are left out. Addresses, bodies and files of imported collections are in it as they are, so check them before you share the file.`,
      action: 'Save the file',
      isSafe: true,
    });
    if (isAllowed) download(`pingpong-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(toBackup(await platformAPI.storage.get(null)), null, 2), 'application/json');
  };
  const importData = () => pickFile('.json', async (file) => {
    try {
      const { history } = await platformAPI.storage.get('history');
      const data = fromBackup(JSON.parse(await file.text()), history);
      if (!(await confirm({ title: `Restore ${file.name}?`, description: 'This replaces the workspaces, collections, environments, history and settings you have now with the ones in the file. Encrypted history is never in a file, so it stays. It can\'t be undone.', action: 'Replace my data' }))) return;
      await platformAPI.storage.set(data);
      location.reload();
    } catch (error) {
      toast.error(`This file can't be restored: ${messageOf(error)}`);
    }
  });
  const clearData = async () => {
    if (!(await confirm({ title: 'Delete all data?', description: 'This deletes every workspace, collection, environment, cookie and setting, and the whole history. It can\'t be undone.', action: 'Delete everything' }))) return;
    await platformAPI.storage.clear();
    if (platformAPI.storage.isSyncAvailable()) await platformAPI.storage.clear('sync');
    location.reload();
  };
  const reset = async () => {
    if (!(await confirm({ title: 'Reset the settings?', description: 'Settings on this page go back to what they were at first. Your data and passphrase stay.', action: 'Reset settings' }))) return;
    await updateSettings(DEFAULT_APP_SETTINGS);
    setMode('system');
  };

  return (
    <Screen title="Settings">
      <div className="flex h-full">
        {!isNarrow && (
          <nav aria-label="Settings" className="w-48 shrink-0 border-r p-2">
            <ul>
              {SECTIONS.map((title) => (
                <li key={title}><button type="button" aria-current={section === title || undefined} className={cn('flex h-8 w-full items-center rounded-md px-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', section === title ? 'bg-accent font-medium' : 'hover:bg-accent/60')} onClick={() => { sections().find((item) => item.dataset.title === title)?.scrollIntoView({ block: 'start' }); setSection(title); }}>{title}</button></li>
              ))}
            </ul>
          </nav>
        )}
        <div ref={listRef} onScroll={onScroll} className="min-w-0 flex-1 overflow-y-auto">
          <div className="grid max-w-2xl gap-10 px-6 py-5 pb-10">
            <Section title="Appearance">
              <Row label="Theme">
                <span role="radiogroup" aria-label="Theme" className="flex rounded-md border border-input p-0.5">
                  {THEMES.map(([value, label]) => (
                    <label key={value} className={cn('cursor-pointer rounded-sm px-3 py-1 has-focus-visible:ring-2 has-focus-visible:ring-ring', mode === value ? 'bg-accent font-medium' : 'text-muted-foreground hover:text-foreground')}>
                      <input type="radio" name="theme" className="sr-only" checked={mode === value} onChange={() => setMode(value)} />{label}
                    </label>
                  ))}
                </span>
              </Row>
              <Row label="Text size in editors"><Choice label="Text size in editors" className="w-36" value={String(settings.editorTextSize)} options={SIZES.map((value) => ({ value, label: value }))} onChange={(size) => updateSettings({ editorTextSize: Number(size) })} /></Row>
            </Section>
            <Section title="New requests" note="Each request can change these for itself.">
              <Row label="Stop waiting after" note={settings.defaultTimeout ? undefined : '0 waits as long as it takes.'}><span className="w-36 shrink-0"><Amount label="Stop waiting after" unit="seconds" min={0} max={3600} value={settings.defaultTimeout / 1000} onChange={(seconds) => updateSettings({ defaultTimeout: seconds * 1000 })} /></span></Row>
              <Row label="Follow redirects"><Switch aria-label="Follow redirects" checked={settings.defaultFollowRedirects} onCheckedChange={(defaultFollowRedirects) => updateSettings({ defaultFollowRedirects })} /></Row>
              <Row label="User-Agent" note={notSentByBrowser(['User-Agent']).length ? 'This browser always sends its own User-Agent. Other clients use this one, after an export.' : undefined} isWide>
                <Input aria-label="User-Agent" className="font-mono text-[13px]" defaultValue={settings.defaultUserAgent} key={settings.defaultUserAgent} onBlur={(event) => updateSettings({ defaultUserAgent: event.target.value.trim() || DEFAULT_APP_SETTINGS.defaultUserAgent })} />
              </Row>
            </Section>
            <Section title="History">
              <Row label="Save requests to the history"><Switch aria-label="Save requests to the history" checked={settings.autoSaveHistory} onCheckedChange={(autoSaveHistory) => updateSettings({ autoSaveHistory })} /></Row>
              <Row label="Keep" note={`For each workspace. Bodies over ${MOST_IN_BODY / 1e6} MB aren't kept.`}><span className="w-36 shrink-0"><Amount label="How many requests to keep" unit="requests" min={10} max={1000} value={settings.maxHistoryItems} onChange={(maxHistoryItems) => updateSettings({ maxHistoryItems })} /></span></Row>
              <Row
                label={<span className="flex items-center gap-2">{isPassphraseSet ? <Lock className="size-4 text-success" /> : <LockOpen className="size-4 text-muted-foreground" />}{isPassphraseSet ? 'Encrypted with a passphrase' : 'Not encrypted'}</span>}
                note={isPassphraseSet ? 'PingPong asks for it once each time you open it.' : 'Requests often hold tokens. Without a passphrase, anyone who can use this browser profile can read them.'}
              >
                <span className="flex shrink-0 flex-wrap justify-end gap-2">
                  {!isPassphraseSet && <Button variant="outline" onClick={() => onPassphrase('set')}>Set a passphrase</Button>}
                  {isPassphraseSet && isLocked && <Button onClick={() => onPassphrase('unlock')}>Unlock history</Button>}
                  {isPassphraseSet && currentPassphrase && <Button variant="outline" onClick={() => onPassphrase('change')}>Change</Button>}
                  {isPassphraseSet && currentPassphrase && <Button variant="outline" onClick={() => onPassphrase('remove')}>Remove</Button>}
                </span>
              </Row>
            </Section>
            <Section title="Your data" note="Everything stays on this device.">
              <StorageMeter />
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={exportData}><Download /> Back up everything</Button>
                <Button variant="outline" onClick={importData}><Upload /> Restore a backup</Button>
              </div>
              <div className="grid gap-4 border-t pt-4">
                <Row label="Reset the settings" note="Your data and passphrase stay."><Button variant="outline" onClick={reset}><RotateCcw /> Reset settings</Button></Row>
                <Row label="Delete all data" note="Every workspace, collection, environment and the history."><Button variant="destructive" onClick={clearData}><Trash2 /> Delete</Button></Row>
              </div>
            </Section>
            <Section title="Shortcuts">
              <dl className="grid grid-cols-[1fr_auto] items-center gap-y-3">
                {SHORTCUTS.map((shortcut) => (
                  <React.Fragment key={shortcut.id}>
                    <dt>{shortcut.label}</dt>
                    <dd className="justify-self-end"><Keys>{keysOf(shortcut.id)}</Keys></dd>
                  </React.Fragment>
                ))}
              </dl>
            </Section>
            <Section title="About">
              <ul className="grid gap-2">
                {LINKS.map(([label, url]) => <li key={url}><a className="text-brand underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer">{label}</a></li>)}
              </ul>
            </Section>
          </div>
        </div>
      </div>
    </Screen>
  );
}

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section aria-label={title} data-title={title} className="grid scroll-mt-5 gap-4">
    <header>
      <h2 className="text-base font-semibold">{title}</h2>
      {note && <p className="text-muted-foreground">{note}</p>}
    </header>
    {children}
  </section>
);

const Row = ({ label, note, isWide, children }: { label: React.ReactNode; note?: string; isWide?: boolean; children: React.ReactNode }) => (
  <div className={cn(isWide ? 'grid gap-2' : 'flex min-h-8 items-center justify-between gap-6')}>
    <div className="min-w-0"><p>{label}</p>{note && <p className="text-xs text-muted-foreground">{note}</p>}</div>
    {children}
  </div>
);

const TONES: Record<string, string> = { History: 'bg-code-variable', Collections: 'bg-method-put', 'Open tabs': 'bg-method-post', 'Earlier runs': 'bg-method-patch', 'Everything else': 'bg-muted-foreground' };

/** How full the browser's storage is, and with what. It is only measured while someone can see it, because that reads everything. */
function StorageMeter() {
  const [use, setUse] = useState<StorageUse | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let isSeen = false;
    let timer: ReturnType<typeof setTimeout>;
    const measure = () => {
      clearTimeout(timer);
      timer = setTimeout(() => isSeen && measureStorage().then(setUse, (error) => console.error('Failed to measure the storage:', error)), 200);
    };
    const observer = new IntersectionObserver(([entry]) => { isSeen = entry.isIntersecting; measure(); });
    observer.observe(ref.current!);
    const stop = platformAPI.storage.onChanged(measure, 'local');
    return () => { clearTimeout(timer); observer.disconnect(); stop(); };
  }, []);
  const total = use?.total;
  const shareOf = (size: number) => (size / Math.max(total ?? use!.used, 1)) * 100;
  const isFull = !!total && use!.used > total * 0.9;
  return (
    <div ref={ref} className="grid min-h-12 content-start gap-2.5">
      <div role="img" aria-label={use ? `${formatSize(use.used)}${total ? ` of ${formatSize(total)}` : ''} used` : 'Measuring'} className="flex h-2.5 gap-px overflow-hidden rounded-full bg-secondary">
        {use?.parts.map(({ name, size }) => <span key={name} title={`${name}, ${formatSize(size)}`} className={cn('min-w-0.5', TONES[name])} style={{ width: `${shareOf(size)}%` }} />)}
      </div>
      {use && (
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <span>{formatSize(use.used)}{total ? ` of ${Math.round(total / 1024 / 1024)} MB` : ''} used</span>
          {use.parts.map(({ name, size }) => <span key={name} className="flex items-center gap-1.5 text-muted-foreground"><span className={cn('size-2 rounded-[2px]', TONES[name])} />{name} {formatSize(size)}</span>)}
        </p>
      )}
      {isFull && <p role="status" className="text-warning">There is little room left, so new requests may not be saved. Clear the history, or delete a collection you don't need.</p>}
    </div>
  );
}
