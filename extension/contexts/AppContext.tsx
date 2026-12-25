import React, { createContext, useContext, useState } from 'react';
import { useAppSettings } from '../hooks/useAppSettings';
import { useCollections } from '../hooks/useCollections';
import { useCookieJar } from '../hooks/useCookieJar';
import { useEnvironments } from '../hooks/useEnvironments';
import { useHistory } from '../hooks/useHistory';
import { useTabs } from '../hooks/useTabs';
import { useWorkspaces } from '../hooks/useWorkspaces';

/** Everything the screens share: the open workspace, what is in it, and the open tabs */
function useAppState() {
  const settings = useAppSettings();
  const workspaces = useWorkspaces();
  const id = workspaces.workspace.id;
  const environments = useEnvironments(id);
  const collections = useCollections(id);
  const history = useHistory(id, settings.settings.maxHistoryItems);
  const cookies = useCookieJar();
  const tabs = useTabs(id, { ...settings, ...environments, ...collections, ...history, ...cookies, workspaces: workspaces.workspaces });

  // Only the first load counts. Another workspace takes a moment too, but its screens can wait on their own.
  const [isReady, setIsReady] = useState(false);
  if (!isReady && !workspaces.isLoading && !environments.isLoading && !collections.isLoading) setIsReady(true);
  return { ...settings, ...workspaces, ...environments, ...collections, ...history, ...cookies, ...tabs, isReady };
}

const AppContext = createContext<ReturnType<typeof useAppState> | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  return <AppContext.Provider value={useAppState()}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
