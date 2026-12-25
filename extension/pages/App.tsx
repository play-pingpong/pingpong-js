import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, Clock, Code, ExternalLink, Folder, Search, Settings } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { cn } from 'cn';
import icon from '../assets/icons/icon.svg';
import { Keys } from '../components/bits';
import CollectionView from '../components/CollectionView';
import CommandPalette from '../components/CommandPalette';
import CompareView from '../components/CompareView';
import { Dialogs } from '../components/Dialogs';
import EnvironmentsView from '../components/EnvironmentsView';
import ErrorBoundary from '../components/ErrorBoundary';
import FirstStart from '../components/FirstStart';
import InstallPWABanner from '../components/InstallPWABanner';
import PassphraseDialog, { type PassphraseTask } from '../components/PassphraseDialog';
import PastView from '../components/PastView';
import RequestView from '../components/RequestView';
import RunnerView from '../components/RunnerView';
import SettingsView from '../components/SettingsView';
import Sidebar from '../components/Sidebar';
import StatusBar from '../components/StatusBar';
import { EnvironmentSwitcher, WorkspaceSwitcher } from '../components/Switchers';
import TabBar from '../components/TabBar';
import { TransferDialogs } from '../components/TransferDialogs';
import { Button } from '../components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '../components/ui/tabs';
import { AppProvider, useApp } from '../contexts/AppContext';
import { PassphraseProvider } from '../contexts/PassphraseContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import { isBlank, type ScreenTab, type Tab } from '../hooks/useTabs';
import platformAPI from '../utils/platformAPI';
import { isDialogOpen, keysOf, shortcutOf } from '../utils/shortcuts';

// The side panel is this narrow, and so is a small window
const narrow = window.matchMedia('(max-width: 719px)');
const watchNarrow = (onChange: () => void) => {
  narrow.addEventListener('change', onChange);
  return () => narrow.removeEventListener('change', onChange);
};

type View = 'request' | 'history' | 'collections';

function Workbench() {
  const app = useApp();
  const { tabs, runsElsewhere, activeTab, openRequest, openScreen, collections, hasHistory, settings } = app;
  const isNarrow = useSyncExternalStore(watchNarrow, () => narrow.matches);
  const [view, setView] = useState<View>('request');
  const [isSearching, setIsSearching] = useState(false);
  const [passphraseTask, setPassphraseTask] = useState<PassphraseTask | null>(null);

  const show = (screen: { kind: 'settings' | 'environments' }) => { openScreen(screen); setView('request'); };
  const shortcuts = useRef<Record<string, () => void>>({});
  shortcuts.current = {
    palette: () => setIsSearching(true),
    environments: () => show({ kind: 'environments' }),
    settings: () => show({ kind: 'settings' }),
    // Other screens save by themselves, and the browser shouldn't save the page
    save: () => {},
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const action = shortcuts.current[shortcutOf(event) ?? ''];
      if (!action) return;
      event.preventDefault();
      if (!isDialogOpen()) action();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    receiveTab().then((tab) => {
      if (!tab) return;
      if (tab.kind === 'request') openRequest(tab);
      else openScreen(tab);
    }, (error) => console.error('Failed to open the tab:', error));
    // Older versions kept a copy of recent requests in the browser account. Nothing reads it.
    if (platformAPI.storage.isSyncAvailable()) platformAPI.storage.remove('recentHistory', 'sync').catch(() => {});
  }, []);

  useEffect(() => { document.documentElement.style.setProperty('--editor-text', `${settings.editorTextSize}px`); }, [settings.editorTextSize]);

  const isFirstStart = !collections.length && !hasHistory && tabs.length === 1 && isBlank(activeTab);
  const isListOpen = !isNarrow || view !== 'request';
  return (
    <div className="flex h-dvh flex-col">
      <InstallPWABanner pwaUrl="https://www.playpingpong.app/table/" />
      <header className="flex h-14 shrink-0 items-center gap-1 border-b px-3">
        <img src={icon} alt="" className="size-8" />
        <h1 className="mr-1 ml-1.5 text-lg font-semibold">PingPong</h1>
        {!isNarrow && <><Divider /><WorkspaceSwitcher /></>}
        <span className="ml-auto" />
        {isNarrow
          ? <Button variant="ghost" size="icon" title={`Search everything (${keysOf('palette')})`} aria-label="Search everything" onClick={() => setIsSearching(true)}><Search className="size-5" /></Button>
          : <Button variant="outline" className="mr-2 font-normal text-muted-foreground" aria-label="Search everything" onClick={() => setIsSearching(true)}><Search /> Search <Keys>{keysOf('palette')}</Keys></Button>}
        {!isNarrow && <><EnvironmentSwitcher onManage={() => show({ kind: 'environments' })} /><Divider /></>}
        {isNarrow && <Button variant="ghost" size="icon" title="Open in a tab" aria-label="Open in a tab" onClick={() => openInBrowserTab(activeTab)}><ExternalLink className="size-5" /></Button>}
        <Button variant="ghost" size="icon" title="Settings" aria-label="Settings" onClick={() => show({ kind: 'settings' })}><Settings className="size-5" /></Button>
      </header>
      {isNarrow && (
        <>
          <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b px-1">
            <WorkspaceSwitcher withIcon />
            <EnvironmentSwitcher onManage={() => show({ kind: 'environments' })} />
          </div>
          <Tabs value={view} onValueChange={(value) => setView(value as View)}>
            <TabsList className="h-11 *:flex-1">
              <TabsTrigger value="request"><Code /> Request</TabsTrigger>
              <TabsTrigger value="history"><Clock /> History</TabsTrigger>
              <TabsTrigger value="collections"><Folder /> Collections</TabsTrigger>
            </TabsList>
          </Tabs>
        </>
      )}
      <div className="flex min-h-0 flex-1">
        {isListOpen && (
          <Sidebar
            view={view === 'history' ? 'history' : 'collections'}
            onViewChange={isNarrow ? undefined : setView}
            onPassphrase={setPassphraseTask}
            onOpen={() => isNarrow && setView('request')}
          />
        )}
        {/* Stays on the page behind a list, so what is running there goes on */}
        <main className={cn('flex min-w-0 flex-1 flex-col', isNarrow && isListOpen && 'hidden')}>
          {(!isNarrow || tabs.length > 1) && <TabBar />}
          <div className="min-h-0 flex-1 overflow-y-auto">
            {activeTab.kind === 'request' && <ErrorBoundary key={activeTab.id}>{isFirstStart ? <FirstStart tab={activeTab} isNarrow={isNarrow} /> : <RequestView tab={activeTab} isNarrow={isNarrow} />}</ErrorBoundary>}
            {[...tabs, ...runsElsewhere].map((tab) => tab.kind !== 'request' && (
              <div key={tab.id} className="h-full" hidden={tab !== activeTab}><ErrorBoundary><ScreenView tab={tab} isNarrow={isNarrow} onPassphrase={setPassphraseTask} /></ErrorBoundary></div>
            ))}
          </div>
        </main>
      </div>
      {isNarrow ? (
        <button type="button" className="flex h-11 shrink-0 items-center justify-between border-t px-4 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset" onClick={() => openInBrowserTab(activeTab)}>
          Open in workspace <ArrowUpRight className="size-4" />
        </button>
      ) : <StatusBar />}
      <CommandPalette isOpen={isSearching} onClose={() => setIsSearching(false)} onRun={() => setView((current) => (isNarrow ? 'request' : current))} />
      <PassphraseDialog task={passphraseTask} onClose={() => setPassphraseTask(null)} />
    </div>
  );
}

const Divider = () => <span className="mx-2 h-6 w-px bg-border" />;

function ScreenView({ tab, isNarrow, onPassphrase }: { tab: ScreenTab; isNarrow: boolean; onPassphrase: (task: PassphraseTask) => void }) {
  // One tab shows one after another, and each begins anew
  if (tab.kind === 'compare') return <CompareView key={tab.items.join()} tab={tab} isNarrow={isNarrow} />;
  if (tab.kind === 'past') return <PastView key={tab.item} tab={tab} isNarrow={isNarrow} />;
  if (tab.kind === 'collection') return <CollectionView tab={tab} isNarrow={isNarrow} />;
  if (tab.kind === 'runner') return <RunnerView tab={tab} isNarrow={isNarrow} />;
  return tab.kind === 'settings' ? <SettingsView isNarrow={isNarrow} onPassphrase={onPassphrase} /> : <EnvironmentsView show={tab.show} isNarrow={isNarrow} />;
}

/** Opens the full page with what is in a tab. It goes through storage, because it can hold credentials that don't belong in an address. */
async function openInBrowserTab(tab: Tab) {
  try {
    const key = `handoff_${tab.id}`;
    await platformAPI.storage.set({ [key]: tab.kind === 'request' ? { ...tab, isSending: false } : tab });
    await platformAPI.tabs.create({ url: platformAPI.runtime.getURL(`index.html?open=${tab.id}`) });
  } catch (error) {
    console.error('Failed to open a tab:', error);
    toast.error('The tab could not be opened');
  }
}

async function receiveTab(): Promise<Tab | undefined> {
  const id = new URLSearchParams(location.search).get('open');
  if (!id) return;
  history.replaceState(null, '', location.pathname);
  const key = `handoff_${id}`;
  const { [key]: tab } = await platformAPI.storage.get(key);
  await platformAPI.storage.remove(key);
  return tab;
}

const Loaded = ({ children }: { children: React.ReactNode }) => (useApp().isReady ? children : null);

export default function App() {
  return (
    <ThemeProvider>
      <PassphraseProvider>
        <AppProvider>
          <Loaded><Workbench /><TransferDialogs /></Loaded>
          <Dialogs />
        </AppProvider>
      </PassphraseProvider>
      <Toaster position="bottom-right" containerStyle={{ bottom: 52 }} toastOptions={{ className: 'whitespace-pre-line', style: { background: 'var(--popover)', color: 'var(--popover-foreground)', border: '1px solid var(--border)', boxShadow: 'none' } }} />
    </ThemeProvider>
  );
}
