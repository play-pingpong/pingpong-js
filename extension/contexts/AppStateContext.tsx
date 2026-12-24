import React, { createContext, useContext, ReactNode } from 'react';
import { useAppSettings, AppSettings } from '../hooks/useAppSettings';
import { useEnvironments, Environment } from '../hooks/useEnvironments';
import { useCookieJar } from '../hooks/useCookieJar';
import { CookieJar } from '@pingpong-js/core';

interface AppSettingsContextValue {
  settings: AppSettings;
  updateSettings: (updates: Partial<AppSettings>) => void;
  isLoading: boolean;
}

interface EnvironmentsContextValue {
  environments: Environment[];
  activeEnvironment: string;
  isLoading: boolean;
  setEnvironments: (environments: Environment[]) => Promise<void>;
  setActiveEnvironment: (envName: string) => Promise<void>;
  addEnvironment: (environment: Environment) => Promise<void>;
  updateEnvironment: (name: string, environment: Environment) => Promise<void>;
  deleteEnvironment: (name: string) => Promise<void>;
  getCurrentEnvironment: () => Environment;
  getEnvironmentVariables: () => Record<string, string>;
}

interface CookieJarContextValue {
  cookieJar: CookieJar;
  saveCookies: () => Promise<void>;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);
const EnvironmentsContext = createContext<EnvironmentsContextValue | null>(null);
const CookieJarContext = createContext<CookieJarContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const settingsState = useAppSettings();
  const environmentsState = useEnvironments();
  const cookieJarState = useCookieJar();

  return (
    <AppSettingsContext.Provider value={settingsState}>
      <EnvironmentsContext.Provider value={environmentsState}>
        <CookieJarContext.Provider value={cookieJarState}>
          {children}
        </CookieJarContext.Provider>
      </EnvironmentsContext.Provider>
    </AppSettingsContext.Provider>
  );
}

export function useAppSettingsContext() {
  const context = useContext(AppSettingsContext);
  if (!context) {
    throw new Error('useAppSettingsContext must be used within AppStateProvider');
  }
  return context;
}

export function useEnvironmentsContext() {
  const context = useContext(EnvironmentsContext);
  if (!context) {
    throw new Error('useEnvironmentsContext must be used within AppStateProvider');
  }
  return context;
}

export function useCookieJarContext() {
  const context = useContext(CookieJarContext);
  if (!context) {
    throw new Error('useCookieJarContext must be used within AppStateProvider');
  }
  return context;
}
