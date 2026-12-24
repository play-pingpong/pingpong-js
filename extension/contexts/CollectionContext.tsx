import React, { createContext, useContext, ReactNode } from 'react';
import { useCollectionContext } from '../hooks/useCollectionContext';

type SidebarMode = 'history' | 'collections';
type ContextPanelMode = 'response' | 'collection';

interface CollectionContextValue {
  activeCollectionId: string | null;
  activeRequestId: string | null;
  sidebarMode: SidebarMode;
  contextPanelMode: ContextPanelMode;
  isCollectionBrowseMode: boolean;
  browsingCollection: any;
  runningCollection: any;
  setRunningCollection: (collection: any) => void;
  setActiveCollectionId: (id: string | null, switchMode?: boolean) => void;
  setActiveRequestId: (id: string | null) => void;
  setSidebarMode: (mode: SidebarMode) => void;
  setContextPanelMode: (mode: ContextPanelMode) => void;
  toggleSidebarMode: () => void;
  browseCollection: (collection: any) => void;
  closeBrowseMode: () => void;
  resetCollectionContext: () => void;
}

const CollectionContext = createContext<CollectionContextValue | null>(null);

export function CollectionProvider({ children }: { children: ReactNode }) {
  const collectionState = useCollectionContext();

  return (
    <CollectionContext.Provider value={collectionState}>
      {children}
    </CollectionContext.Provider>
  );
}

export function useCollectionState() {
  const context = useContext(CollectionContext);
  if (!context) {
    throw new Error('useCollectionState must be used within CollectionProvider');
  }
  return context;
}
