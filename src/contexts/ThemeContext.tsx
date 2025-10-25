import React, { createContext, useContext, useEffect, useState } from 'react';

type Theme = 'dark';

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setThemeState] = useState<Theme>('dark');
  const [isInitialized, setIsInitialized] = useState(false);

  // Load theme from storage on mount (for future use with light theme)
  useEffect(() => {
    const loadTheme = async () => {
      try {
        const result = await chrome.storage.local.get('appSettings');
        // Always use dark theme for now
        setThemeState('dark');
      } catch (error) {
        console.error('Failed to load theme:', error);
        setThemeState('dark');
      } finally {
        setIsInitialized(true);
      }
    };
    loadTheme();
  }, []);

  // Save theme to storage (for future use with light theme)
  const handleSetTheme = async (newTheme: Theme) => {
    setThemeState(newTheme);
    try {
      const result = await chrome.storage.local.get('appSettings');
      const settings = result.appSettings || {};
      settings.theme = newTheme;
      await chrome.storage.local.set({ appSettings: settings });
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme: handleSetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
