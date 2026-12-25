import React from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useApp } from '../contexts/AppContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import { useTheme } from '../contexts/ThemeContext';
import { DEFAULT_APP_SETTINGS } from '../hooks/useAppSettings';
import { fromBackup, toBackup } from '../utils/backup';
import platformAPI from '../utils/platformAPI';
import { SHORTCUTS, keysOf } from '../utils/shortcuts';
import { Screen, download, messageOf, pickFile } from './bits';
import { confirm } from './Dialogs';
import Choice from './Choice';
import type { PassphraseTask } from './PassphraseDialog';
import { FormRow, UserAgentNote } from './RequestEditor';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Switch } from './ui/switch';

const LINKS = [
  ['Website', 'https://pingpong.codes'],
  ['Source code', 'https://github.com/0xdps/pingpong-extension'],
  ['Report a problem', 'https://github.com/0xdps/pingpong-extension/issues'],
  ['Buy the author a coffee', 'https://buymeacoffee.com/0xdps'],
];

export default function SettingsView({ onPassphrase }: { onPassphrase: (task: PassphraseTask) => void }) {
  const { settings, updateSettings, isLocked } = useApp();
  const { isPassphraseSet, currentPassphrase } = usePassphrase();
  const { mode, setMode } = useTheme();

  const exportData = async () => {
    const isAllowed = await confirm({
      title: 'Export your data?',
      description: `The file has every workspace${isPassphraseSet ? ', without the encrypted history' : ' and its history'}. Secret variables, credentials in Auth and in headers, cookies and your passphrase are left out. Addresses, bodies and files of imported collections are exported as they are, so check them before you share the file.`,
      action: 'Export data',
      isSafe: true,
    });
    if (isAllowed) download(`pingpong-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(toBackup(await platformAPI.storage.get(null)), null, 2), 'application/json');
  };
  const importData = () => pickFile('.json', async (file) => {
    try {
      const { history } = await platformAPI.storage.get('history');
      const data = fromBackup(JSON.parse(await file.text()), history);
      if (!(await confirm({ title: `Import ${file.name}?`, description: 'This replaces the workspaces, collections, environments, history and settings you have now with the ones in the file. Encrypted history is never in a file, so it stays. It can\'t be undone.', action: 'Replace my data' }))) return;
      await platformAPI.storage.set(data);
      location.reload();
    } catch (error) {
      toast.error(`This file can't be imported: ${messageOf(error)}`);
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
      <div className="grid max-w-2xl gap-10 p-4">
        <Section title="Appearance">
          <Row label="Theme">
            <Choice label="Theme" value={mode} options={[{ value: 'system', label: 'Same as the system' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} onChange={setMode} />
          </Row>
        </Section>
        <Section title="New requests" note="Each request can change these for itself.">
          <FormRow label="Timeout in milliseconds, 0 for none">
            <Input type="number" min={0} step={1000} value={settings.defaultTimeout} onChange={(event) => updateSettings({ defaultTimeout: Math.max(0, event.target.valueAsNumber || 0) })} />
          </FormRow>
          <FormRow label="User-Agent">
            <Input className="font-mono" defaultValue={settings.defaultUserAgent} key={settings.defaultUserAgent} onBlur={(event) => updateSettings({ defaultUserAgent: event.target.value.trim() || DEFAULT_APP_SETTINGS.defaultUserAgent })} />
          </FormRow>
          <UserAgentNote />
          <Row label="Follow redirects"><Switch aria-label="Follow redirects" checked={settings.defaultFollowRedirects} onCheckedChange={(defaultFollowRedirects) => updateSettings({ defaultFollowRedirects })} /></Row>
        </Section>
        <Section title="History">
          <Row label="Save requests to the history"><Switch aria-label="Save requests to the history" checked={settings.autoSaveHistory} onCheckedChange={(autoSaveHistory) => updateSettings({ autoSaveHistory })} /></Row>
          <FormRow label="How many requests to keep">
            <Input type="number" min={10} max={1000} step={10} key={settings.maxHistoryItems} defaultValue={settings.maxHistoryItems} onBlur={(event) => updateSettings({ maxHistoryItems: Math.min(1000, Math.max(10, Math.round(event.target.valueAsNumber) || DEFAULT_APP_SETTINGS.maxHistoryItems)) })} />
          </FormRow>
          <Row label="Encrypt with a passphrase" note={isPassphraseSet ? 'Your history is encrypted.' : 'Requests often hold tokens. Without a passphrase the history is readable to anyone who can use this browser profile.'}>
            <span className="flex flex-wrap justify-end gap-2">
              {!isPassphraseSet && <Button variant="outline" onClick={() => onPassphrase('set')}>Set a passphrase</Button>}
              {isPassphraseSet && isLocked && <Button onClick={() => onPassphrase('unlock')}>Unlock history</Button>}
              {isPassphraseSet && currentPassphrase && <Button variant="outline" onClick={() => onPassphrase('change')}>Change</Button>}
              {isPassphraseSet && currentPassphrase && <Button variant="outline" onClick={() => onPassphrase('remove')}>Remove</Button>}
            </span>
          </Row>
        </Section>
        <Section title="Your data" note="Everything stays on this device.">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={exportData}><Download /> Export data</Button>
            <Button variant="outline" onClick={importData}><Upload /> Import data</Button>
            <Button variant="outline" onClick={reset}>Reset settings</Button>
            <Button variant="destructive" onClick={clearData}><Trash2 /> Delete all data</Button>
          </div>
        </Section>
        <Section title="Keyboard shortcuts">
          <dl className="grid grid-cols-[1fr_auto] gap-y-2">
            {SHORTCUTS.map((shortcut) => (
              <React.Fragment key={shortcut.id}>
                <dt>{shortcut.label}</dt>
                <dd><kbd className="rounded-sm border bg-muted px-1.5 py-0.5 font-sans text-xs">{keysOf(shortcut.id)}</kbd></dd>
              </React.Fragment>
            ))}
          </dl>
        </Section>
        <Section title="About PingPong">
          <ul className="grid gap-2">
            {LINKS.map(([label, url]) => <li key={url}><a className="text-brand underline-offset-4 hover:underline" href={url} target="_blank" rel="noreferrer">{label}</a></li>)}
          </ul>
        </Section>
      </div>
    </Screen>
  );
}

const Section = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="grid gap-4">
    <header>
      <h2 className="font-semibold">{title}</h2>
      {note && <p className="text-muted-foreground">{note}</p>}
    </header>
    {children}
  </section>
);

const Row = ({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-6">
    <div><p>{label}</p>{note && <p className="text-muted-foreground">{note}</p>}</div>
    {children}
  </div>
);
