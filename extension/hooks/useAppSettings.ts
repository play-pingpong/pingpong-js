import { useState, useEffect } from 'react';
import platformAPI from '../utils/platformAPI';

export interface AppSettings {
  maxHistoryItems: number;
  autoSaveHistory: boolean;
  defaultTimeout: number;
  defaultUserAgent: string;
  defaultFollowRedirects: boolean;
  defaultHttpVersion: '1.1' | '2';
  showResponseTime: boolean;
  showRequestSize: boolean;
  headersViewFormat: 'list' | 'table';
  debugMode: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  maxHistoryItems: 100,
  autoSaveHistory: true,
  defaultTimeout: 30000,
  defaultUserAgent: 'Mozilla/5.0 (PingPong API Client)',
  defaultFollowRedirects: true,
  defaultHttpVersion: '1.1',
  showResponseTime: true,
  showRequestSize: true,
  headersViewFormat: 'table',
  debugMode: false,
};

/**
 * Custom hook to manage application-wide settings
 * Handles loading from and saving to storage automatically
 */
export function useAppSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);

  // Load settings from storage on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const result = await platformAPI.storage.get('appSettings');
        const savedSettings = result.appSettings || {};

        setSettings({
          maxHistoryItems: savedSettings.maxHistoryItems ?? DEFAULT_SETTINGS.maxHistoryItems,
          autoSaveHistory: savedSettings.autoSaveHistory ?? DEFAULT_SETTINGS.autoSaveHistory,
          defaultTimeout: savedSettings.defaultTimeout ?? DEFAULT_SETTINGS.defaultTimeout,
          defaultUserAgent: savedSettings.defaultUserAgent ?? DEFAULT_SETTINGS.defaultUserAgent,
          defaultFollowRedirects: savedSettings.defaultFollowRedirects ?? DEFAULT_SETTINGS.defaultFollowRedirects,
          defaultHttpVersion: savedSettings.defaultHttpVersion ?? DEFAULT_SETTINGS.defaultHttpVersion,
          showResponseTime: savedSettings.showResponseTime ?? DEFAULT_SETTINGS.showResponseTime,
          showRequestSize: savedSettings.showRequestSize ?? DEFAULT_SETTINGS.showRequestSize,
          headersViewFormat: savedSettings.headersViewFormat ?? DEFAULT_SETTINGS.headersViewFormat,
          debugMode: savedSettings.debugMode ?? DEFAULT_SETTINGS.debugMode,
        });
      } catch (error) {
        console.error('Failed to load settings:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSettings();
  }, []);

  // Save settings to storage whenever they change
  useEffect(() => {
    if (isLoading) return; // Don't save during initial load

    const saveSettings = async () => {
      try {
        await platformAPI.storage.set({ appSettings: settings });
      } catch (error) {
        console.error('Failed to save settings:', error);
      }
    };

    saveSettings();
  }, [settings, isLoading]);

  const updateSettings = (updates: Partial<AppSettings>) => {
    setSettings(prev => ({ ...prev, ...updates }));
  };

  return {
    settings,
    updateSettings,
    isLoading,
  };
}
