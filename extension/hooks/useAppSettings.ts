import { DEFAULT_SETTINGS as REQUEST_DEFAULTS } from '../utils/project';
import { useStored } from './useStored';

export const DEFAULT_APP_SETTINGS = {
  maxHistoryItems: 100,
  autoSaveHistory: REQUEST_DEFAULTS.autoSaveHistory,
  defaultTimeout: REQUEST_DEFAULTS.timeout,
  defaultUserAgent: REQUEST_DEFAULTS.userAgent,
  defaultFollowRedirects: REQUEST_DEFAULTS.followRedirects,
  /** In pixels */
  editorTextSize: 13,
};
export type AppSettings = typeof DEFAULT_APP_SETTINGS;

export function useAppSettings() {
  const { value, update } = useStored<Partial<AppSettings>>('appSettings', DEFAULT_APP_SETTINGS);
  const settings: AppSettings = { ...DEFAULT_APP_SETTINGS, ...value };
  return {
    settings,
    updateSettings: (changes: Partial<AppSettings>) => update((saved) => ({ ...saved, ...changes })),
    /** What a new request starts with */
    requestDefaults: {
      ...REQUEST_DEFAULTS,
      timeout: settings.defaultTimeout,
      userAgent: settings.defaultUserAgent,
      followRedirects: settings.defaultFollowRedirects,
      autoSaveHistory: settings.autoSaveHistory,
    },
  };
}
