import React, { useSyncExternalStore } from 'react';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import Choice from './Choice';
import { languageOf } from './ResponseView';

const subscribe = (onChange: () => void) => {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
};

/** The network, and how the response is shown */
export default function StatusBar() {
  const { activeTab, updateTab } = useApp();
  const isOnline = useSyncExternalStore(subscribe, () => navigator.onLine);
  const response = activeTab.kind === 'request' && !activeTab.response?.error ? activeTab.response : null;
  const charset = /charset=["']?([\w-]+)/i.exec(String(response?.headers['content-type'] ?? ''))?.[1] ?? 'utf-8';
  const language = response && languageOf(response);
  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t px-4 text-xs text-muted-foreground">
      <span role="status" className="flex items-center gap-2"><span className={cn('size-2 rounded-full', isOnline ? 'bg-success' : 'bg-destructive')} />{isOnline ? 'Connected' : 'Offline'}</span>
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
