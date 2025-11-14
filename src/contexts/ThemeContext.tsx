import React, { createContext, useContext, useEffect, useState } from 'react';

type ThemeMode = 'light' | 'dark' | 'system';
type ResolvedTheme = 'light' | 'dark';

interface ThemeContextType {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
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
  // Store the saved mode in a ref to avoid re-renders during initialization
  const savedModeRef = React.useRef<ThemeMode>('dark');
  
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>('dark');
  const [isInitialized, setIsInitialized] = useState(false);

  // Detect system preference
  const getSystemPreference = (): ResolvedTheme => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'dark';
  };

  // Resolve the actual theme to apply
  const resolveTheme = (themeMode: ThemeMode): ResolvedTheme => {
    if (themeMode === 'system') {
      return getSystemPreference();
    }
    return themeMode;
  };

  // Apply theme to document
  const applyTheme = (theme: ResolvedTheme) => {
    const htmlElement = document.documentElement;
    if (theme === 'dark') {
      htmlElement.classList.add('dark');
      htmlElement.classList.remove('light');
    } else {
      htmlElement.classList.remove('dark');
      htmlElement.classList.add('light');
    }
  };

  // Initialize theme on first mount - try to load from storage synchronously
  React.useMemo(() => {
    // Immediately apply the last known theme
    const resolved = resolveTheme(savedModeRef.current);
    applyTheme(resolved);
  }, []);

  // Load theme from chrome storage on mount
  useEffect(() => {
    const loadTheme = async () => {
      try {
        // Get the saved theme directly from storage
        const result = await new Promise<{themeMode?: string}>(
          (resolve) => {
            chrome.storage.local.get('themeMode', (result) => {
              resolve(result);
            });
          }
        );
        
        const savedMode = result.themeMode as ThemeMode | undefined;
        const themeMode = savedMode || 'dark';
        
        // If no theme saved, save the default
        if (!savedMode) {
          await new Promise<void>((resolve) => {
            chrome.storage.local.set({ themeMode: 'dark' }, () => {
              resolve();
            });
          });
        }
        
        // Store in ref for next reload
        savedModeRef.current = themeMode;
        
        // Update state
        setModeState(themeMode);
        const resolved = resolveTheme(themeMode);
        setResolvedTheme(resolved);
        applyTheme(resolved);
      } catch (error) {
        console.error('Failed to load theme:', error);
        setModeState('dark');
        setResolvedTheme('dark');
        applyTheme('dark');
      } finally {
        setIsInitialized(true);
      }
    };
    
    loadTheme();
  }, []);

  // Listen for system preference changes
  useEffect(() => {
    if (mode !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      const newResolved = resolveTheme('system');
      setResolvedTheme(newResolved);
      applyTheme(newResolved);
    };

    // Use addEventListener for better compatibility
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [mode]);

  // Save theme to storage and apply it
  const handleSetMode = async (newMode: ThemeMode) => {
    // Update ref immediately for next reload
    savedModeRef.current = newMode;
    
    setModeState(newMode);
    const newResolved = resolveTheme(newMode);
    setResolvedTheme(newResolved);
    applyTheme(newResolved);

    try {
      console.log('Saving theme to storage:', newMode);
      
      // Save theme directly to storage
      await new Promise<void>((resolve) => {
        chrome.storage.local.set({ themeMode: newMode }, () => {
          console.log('Theme saved successfully to storage');
          resolve();
        });
      });
      
      console.log('Theme saved to storage:', newMode);
    } catch (error) {
      console.error('Failed to save theme:', error);
    }
  };

  return (
    <ThemeContext.Provider value={{ mode, resolvedTheme, setMode: handleSetMode }}>
      {children}
    </ThemeContext.Provider>
  );
};
