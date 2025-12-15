import { useState, useCallback } from 'react';

export type ActivePanel = null | 'settings' | 'environment' | 'help';

/**
 * Custom hook to manage UI state (panels, modals, command palette)
 * Centralizes all UI visibility state
 */
export function useUIState() {
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showPassphraseSetup, setShowPassphraseSetup] = useState(false);

  // Toggle specific panel
  const togglePanel = useCallback((panel: NonNullable<ActivePanel>) => {
    setActivePanel(prev => prev === panel ? null : panel);
  }, []);

  // Close all panels
  const closeAllPanels = useCallback(() => {
    setActivePanel(null);
    setShowCommandPalette(false);
  }, []);

  // Toggle command palette
  const toggleCommandPalette = useCallback(() => {
    setShowCommandPalette(prev => !prev);
  }, []);

  return {
    activePanel,
    showCommandPalette,
    showPassphraseSetup,
    setActivePanel,
    setShowCommandPalette,
    setShowPassphraseSetup,
    togglePanel,
    closeAllPanels,
    toggleCommandPalette,
  };
}
