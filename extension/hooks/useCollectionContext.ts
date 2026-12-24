import { useState, useCallback } from 'react';

export type SidebarMode = 'history' | 'collections';
export type ContextPanelMode = 'response' | 'collection';

/**
 * Custom hook to manage collection-related UI state
 * Handles sidebar mode, context panel mode, and active collection/request
 */
export function useCollectionContext() {
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>('history');
  const [contextPanelMode, setContextPanelMode] = useState<ContextPanelMode>('response');
  const [isCollectionBrowseMode, setIsCollectionBrowseMode] = useState(false);
  const [browsingCollection, setBrowsingCollection] = useState<any>(null);
  const [runningCollection, setRunningCollection] = useState<any>(null);

  // Toggle sidebar mode between history and collections
  const toggleSidebarMode = useCallback(() => {
    setSidebarMode(prev => prev === 'history' ? 'collections' : 'history');
  }, []);

  // Set active collection and optionally switch to collections mode
  const selectCollection = useCallback((collectionId: string | null, switchMode = true) => {
    setActiveCollectionId(collectionId);
    if (switchMode && collectionId) {
      setSidebarMode('collections');
    }
  }, []);

  // Open collection browse mode
  const browseCollection = useCallback((collection: any) => {
    setBrowsingCollection(collection);
    setIsCollectionBrowseMode(true);
  }, []);

  // Close collection browse mode
  const closeBrowseMode = useCallback(() => {
    setIsCollectionBrowseMode(false);
    setBrowsingCollection(null);
  }, []);

  // Reset all collection context
  const resetCollectionContext = useCallback(() => {
    setActiveCollectionId(null);
    setActiveRequestId(null);
    setIsCollectionBrowseMode(false);
    setBrowsingCollection(null);
  }, []);

  return {
    activeCollectionId,
    activeRequestId,
    sidebarMode,
    contextPanelMode,
    isCollectionBrowseMode,
    browsingCollection,
    runningCollection,
    setRunningCollection,
    setActiveCollectionId: selectCollection,
    setActiveRequestId,
    setSidebarMode,
    setContextPanelMode,
    toggleSidebarMode,
    browseCollection,
    closeBrowseMode,
    resetCollectionContext,
  };
}
