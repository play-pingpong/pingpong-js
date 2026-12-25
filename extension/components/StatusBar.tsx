import React, { useSyncExternalStore } from 'react';
import { cn } from 'cn';
import toast from 'react-hot-toast';
import { useApp } from '../contexts/AppContext';
import { useExtension } from '../hooks/useExtension';
import { STORE_URL, allowExtension, isSafari, isWebApp } from '../utils/bridge';
import { messageOf } from './bits';
import Choice from './Choice';
import { languageOf } from './ResponseView';
import { Button } from './ui/button';

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

function ExtensionState() {
  const extension = useExtension();
  // In Safari there is no access to all servers to ask for, only to one at a time
  if (extension?.isAllowed || (extension && isSafari)) return <span role="status">Extension connected</span>;
  if (extension) return <Button variant="link" className="h-6 px-0 text-xs" title="Then it can send requests to servers that block web pages" onClick={() => allowExtension().catch((error) => toast.error(messageOf(error)))}>Let the extension send requests</Button>;
  return STORE_URL ? <a className="underline-offset-4 hover:underline" href={STORE_URL} target="_blank" rel="noreferrer">Get the extension</a> : <span>Extension coming soon</span>;
}

/** The network, the extension, and how the response is shown */
export default function StatusBar() {
  const { activeTab, updateTab } = useApp();
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine);
  const response = activeTab.kind === 'request' && !activeTab.response?.error ? activeTab.response : null;
  const charset = /charset=["']?([\w-]+)/i.exec(String(response?.headers['content-type'] ?? ''))?.[1] ?? 'utf-8';
  const language = response && languageOf(response);
  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t px-4 text-xs text-muted-foreground">
      <span role="status" className="flex items-center gap-2"><span className={cn('size-2 rounded-full', isOnline ? 'bg-success' : 'bg-destructive')} />{isOnline ? 'Connected' : 'Offline'}</span>
      {isWebApp && <ExtensionState />}
      {response && (
        <>
          <span className="ml-auto" />
          {language === 'json' ? (
            <Choice
              label="Show the response as"
              className="h-6 border-0 px-1 text-xs dark:bg-transparent"
              value={(activeTab as { isRaw?: boolean }).isRaw ? 'raw' : 'json'}
              options={[{ value: 'json', label: 'JSON' }, { value: 'raw', label: 'As received' }]}
              onChange={(value) => updateTab(activeTab.id, () => ({ isRaw: value === 'raw' }))}
            />
          ) : <span>{language === 'xml' ? 'XML' : 'Text'}</span>}
          <span>{charset.toUpperCase()}</span>
        </>
      )}
    </footer>
  );
}
