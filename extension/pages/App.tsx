import React, { useState } from 'react';
import { ExternalLink, Github, Coffee, Settings, Globe, HelpCircle } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { HttpClient } from '@pingpong/fetch';
import { VariableResolver, CookieJar } from '@pingpong/core';
import TabManager, { TabManagerRef } from '../components/TabManager';
import SidebarHistory from '../components/SidebarHistory';
import SettingsPanel from '../components/SettingsPanel';
import EnvironmentPanel from '../components/EnvironmentPanel';
import HelpPanel from '../components/HelpPanel';
import PassphraseModal from '../components/PassphraseModal';
import InstallPWABanner from '../components/InstallPWABanner';
import { ThemeProvider } from '../contexts/ThemeContext';
import { PassphraseProvider, usePassphrase } from '../contexts/PassphraseContext';
import { encryptData, hasPassphrase } from '../utils/encryption';
import platformAPI from '../utils/platformAPI';
import pkg from '../../package.json';

export interface RequestData {
  method: string;
  url: string;
  headers: Record<string, string>;
  params: Record<string, string>;
  auth: {
    type: 'none' | 'basic' | 'bearer';
    username?: string;
    password?: string;
    token?: string;
  };
  body: string;
  requestSettings?: {
    userAgent: string;
    followRedirects: boolean;
    httpVersion: '1.1' | '2';
    timeout: number;
    autoSaveHistory: boolean;
  };
}

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
  timestamp?: string;
}

function AppContent() {
  const [showSettings, setShowSettings] = useState(false);
  const [showEnvironment, setShowEnvironment] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [sidebarPercentage, setSidebarPercentage] = useState(15); // Default 15% of container width
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const sidebarResizeStartX = React.useRef<number>(0);
  const sidebarResizeStartPercentage = React.useRef<number>(0);
  const sidebarContainerRef = React.useRef<HTMLDivElement>(null);

  // Load sidebar percentage from storage
  React.useEffect(() => {
    const loadSidebarPercentage = async () => {
      try {
        const platformAPI = (await import('../utils/platformAPI')).default;
        const result = await platformAPI.storage.get('sidebarPercentage');
        if (result.sidebarPercentage !== undefined && result.sidebarPercentage >= 10 && result.sidebarPercentage <= 40) {
          setSidebarPercentage(result.sidebarPercentage);
        }
      } catch (error) {
        console.error('Failed to load sidebar percentage:', error);
      }
    };
    loadSidebarPercentage();
  }, []);

  // Save sidebar percentage to storage (debounced)
  React.useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        const platformAPI = (await import('../utils/platformAPI')).default;
        await platformAPI.storage.set({ sidebarPercentage });
      } catch (error) {
        console.error('Failed to save sidebar percentage:', error);
      }
    }, 500); // Debounce by 500ms

    return () => clearTimeout(timeoutId);
  }, [sidebarPercentage]);

  // Handle sidebar resize move
  const handleSidebarResizeMoveRef = React.useRef((e: MouseEvent | TouchEvent) => {
    if (!sidebarContainerRef.current) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const containerRect = sidebarContainerRef.current.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const deltaX = clientX - sidebarResizeStartX.current;
    const deltaPercentage = (deltaX / containerWidth) * 100;
    
    let newPercentage = sidebarResizeStartPercentage.current + deltaPercentage;
    
    // Constrain between 10% and 40%
    newPercentage = Math.max(10, Math.min(40, newPercentage));
    
    setSidebarPercentage(newPercentage);
  });

  // Handle sidebar resize end
  const handleSidebarResizeEndRef = React.useRef(() => {
    setIsResizingSidebar(false);
    document.removeEventListener('mousemove', handleSidebarResizeMoveRef.current);
    document.removeEventListener('mouseup', handleSidebarResizeEndRef.current);
    document.removeEventListener('touchmove', handleSidebarResizeMoveRef.current);
    document.removeEventListener('touchend', handleSidebarResizeEndRef.current);
  });

  // Handle sidebar resize start
  const handleSidebarResizeStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsResizingSidebar(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    sidebarResizeStartX.current = clientX;
    sidebarResizeStartPercentage.current = sidebarPercentage;
    
    document.addEventListener('mousemove', handleSidebarResizeMoveRef.current);
    document.addEventListener('mouseup', handleSidebarResizeEndRef.current);
    document.addEventListener('touchmove', handleSidebarResizeMoveRef.current);
    document.addEventListener('touchend', handleSidebarResizeEndRef.current);
  };
  const [activeEnvironment, setActiveEnvironment] = useState<string>('default');
  const [environments, setEnvironments] = useState<Array<{ name: string; variables: any[] }>>([]);
  const [showEnvDropdown, setShowEnvDropdown] = useState(false);
  const [maxHistoryItems, setMaxHistoryItems] = useState(100);
  const [autoSaveHistory, setAutoSaveHistory] = useState(true);
  const [defaultTimeout, setDefaultTimeout] = useState(30000);
  const [defaultUserAgent, setDefaultUserAgent] = useState('Mozilla/5.0 (PingPong API Client)');
  const [defaultFollowRedirects, setDefaultFollowRedirects] = useState(true);
  const [defaultHttpVersion, setDefaultHttpVersion] = useState<'1.1' | '2'>('1.1');
  const tabManagerRef = React.useRef<TabManagerRef>(null);
  const [showPassphraseSetup, setShowPassphraseSetup] = useState(false);
  const { isPassphraseSet, setPassphrase, currentPassphrase } = usePassphrase();
  const cookieJarRef = React.useRef(new CookieJar());

  // Global keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K - Focus URL (handled in RequestPanel)
      // Cmd/Ctrl + Enter - Send request (handled in RequestPanel)
      
      // Cmd/Ctrl + Shift + H - Toggle Help
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'H') {
        e.preventDefault();
        setShowHelp(prev => !prev);
      }
      
      // Cmd/Ctrl + Shift + S - Toggle Settings
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        setShowSettings(prev => !prev);
      }
      
      // Cmd/Ctrl + Shift + E - Toggle Environment
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'E') {
        e.preventDefault();
        setShowEnvironment(prev => !prev);
      }
      
      // Escape - Close panels
      if (e.key === 'Escape') {
        if (showHelp) setShowHelp(false);
        else if (showSettings) setShowSettings(false);
        else if (showEnvironment) setShowEnvironment(false);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showHelp, showSettings, showEnvironment]);

  // Check if first launch (no passphrase setup shown before)
  React.useEffect(() => {
    const checkFirstLaunch = async () => {
      const result = await platformAPI.storage.get('passphraseSetupShown');
      if (!result.passphraseSetupShown) {
        setShowPassphraseSetup(true);
      }
    };
    checkFirstLaunch();
  }, []);

  // Load cookies from storage on mount
  React.useEffect(() => {
    const loadCookies = async () => {
      try {
        const result = await platformAPI.storage.get('cookieJar');
        if (result.cookieJar) {
          cookieJarRef.current.fromJSON(result.cookieJar);
        }
      } catch (error) {
        console.error('Failed to load cookies:', error);
      }
    };
    loadCookies();
  }, []);

  // Load active environment and environments list
  React.useEffect(() => {
    const loadEnvironments = async () => {
      try {
        const result = await platformAPI.storage.get(['activeEnvironment', 'environments']);
        const activeEnv = result.activeEnvironment || 'default';
        let envs = result.environments || [];
        
        // Initialize default environments if not present
        if (envs.length === 0) {
          envs = [
            { name: 'default', variables: [] },
            { name: 'dev', variables: [] },
            { name: 'stage', variables: [] },
            { name: 'prod', variables: [] }
          ];
          await platformAPI.storage.set({ environments: envs });
        }
        
        setActiveEnvironment(activeEnv);
        setEnvironments(envs);
      } catch (error) {
        console.error('Failed to load environments:', error);
      }
    };
    loadEnvironments();
  }, []);

  // Load settings on mount
  React.useEffect(() => {
    const initializeSettings = async () => {
      try {
        const result = await platformAPI.storage.get('appSettings');
        
        // Load settings (defaults are handled by background.ts on install/update)
        if (result.appSettings) {
          setMaxHistoryItems(result.appSettings.maxHistoryItems || 100);
          setAutoSaveHistory(result.appSettings.autoSaveHistory ?? true);
          setDefaultTimeout(result.appSettings.defaultTimeout || 30000);
          setDefaultUserAgent(result.appSettings.defaultUserAgent || 'Mozilla/5.0 (PingPong API Client)');
          setDefaultFollowRedirects(result.appSettings.defaultFollowRedirects ?? true);
          setDefaultHttpVersion(result.appSettings.defaultHttpVersion || '1.1');
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
      }
    };
    
    initializeSettings();

    // Listen for settings changes
    const removeListener = platformAPI.storage.onChanged((changes) => {
      if (changes.appSettings?.newValue) {
        const newSettings = changes.appSettings.newValue;
        if (newSettings.maxHistoryItems !== undefined) setMaxHistoryItems(newSettings.maxHistoryItems);
        if (newSettings.autoSaveHistory !== undefined) setAutoSaveHistory(newSettings.autoSaveHistory);
        if (newSettings.defaultTimeout !== undefined) setDefaultTimeout(newSettings.defaultTimeout);
        if (newSettings.defaultUserAgent !== undefined) setDefaultUserAgent(newSettings.defaultUserAgent);
        if (newSettings.defaultFollowRedirects !== undefined) setDefaultFollowRedirects(newSettings.defaultFollowRedirects);
        if (newSettings.defaultHttpVersion !== undefined) setDefaultHttpVersion(newSettings.defaultHttpVersion);
      }
    });
    
    return () => {
      removeListener();
    };
  }, []);

  const openGitHub = () => {
    platformAPI.tabs.create({ url: 'https://github.com/0xdps/pingpong-extension' });
  };

  const handleEnvironmentSwitch = async (envName: string) => {
    setActiveEnvironment(envName);
    setShowEnvDropdown(false);
    try {
      await platformAPI.storage.set({ activeEnvironment: envName });
    } catch (error) {
      console.error('Failed to save active environment:', error);
    }
  };

  const openWebsite = () => {
    platformAPI.tabs.create({ url: 'https://pingpong.codes' });
  };

  const openBuyMeACoffee = () => {
    platformAPI.tabs.create({ url: 'https://www.buymeacoffee.com/0xdps' });
  };

  const handleSendRequest = async (tabId: string, requestData: RequestData) => {
    try {
      // Load environment variables from active environment
      const result = await platformAPI.storage.get(['environments', 'activeEnvironment']);
      const environments = result.environments || [];
      const activeEnv = result.activeEnvironment || 'default';
      const currentEnv = environments.find((e: any) => e.name === activeEnv);
      const variables = currentEnv?.variables || [];
      
      // Create variables object for VariableResolver
      const variablesObj: Record<string, string> = {};
      variables.forEach((v: { key: string; value: string; enabled: boolean }) => {
        if (v.enabled) {
          variablesObj[v.key] = v.value;
        }
      });
      
      // Initialize VariableResolver
      const resolver = new VariableResolver(variablesObj);
      
      // Resolve variables in URL
      const resolvedUrl = resolver.resolve(requestData.url);

      // Check and request permissions if needed
      if (platformAPI.permissions) {
        try {
          const urlObj = new URL(resolvedUrl);
          const origin = `${urlObj.protocol}//${urlObj.host}/*`;
          
          const hasPermission = await platformAPI.permissions.contains({ origins: [origin] });
          
          if (!hasPermission) {
            const granted = await platformAPI.permissions.request({ origins: [origin] });
            
            if (!granted) {
              toast.error(`Permission denied for ${urlObj.host}. The request cannot be sent.`);
              return;
            }
            
            toast.success(`Permission granted for ${urlObj.host}`);
          }
        } catch (permError) {
          console.error('Permission check/request error:', permError);
          // Continue anyway - might work without explicit permission
        }
      }
      
      // Get request settings with fallback to defaults
      const timeout = requestData.requestSettings?.timeout ?? defaultTimeout;
      const followRedirects = requestData.requestSettings?.followRedirects ?? defaultFollowRedirects;
      const userAgent = requestData.requestSettings?.userAgent ?? defaultUserAgent;
      const shouldSaveHistory = requestData.requestSettings?.autoSaveHistory ?? autoSaveHistory;
      
      // Use HttpClient from @pingpong/fetch
      const client = new HttpClient({
        timeout: timeout,
        followRedirects: followRedirects
      });

      // Resolve variables in headers
      const headers: Record<string, string> = {};
      headers['Content-Type'] = 'application/json';
      headers['User-Agent'] = userAgent;
      
      Object.entries(requestData.headers).forEach(([key, value]) => {
        headers[key] = resolver.resolve(value);
      });

      // Add cookies from CookieJar
      const cookieHeader = cookieJarRef.current.getCookieHeader(resolvedUrl);
      if (cookieHeader && !headers['Cookie']) {
        headers['Cookie'] = cookieHeader;
      }

      let body: string | undefined;
      if (requestData.method !== 'GET' && requestData.method !== 'HEAD' && requestData.body) {
        // Resolve variables in body
        body = resolver.resolve(requestData.body);
      }

      const response = await client.send({
        method: requestData.method as any,
        url: resolvedUrl,
        headers,
        body
      });

      // Capture cookies from Set-Cookie headers
      const setCookieHeaders = response.headers['set-cookie'];
      if (setCookieHeaders) {
        const cookieArray = Array.isArray(setCookieHeaders) 
          ? setCookieHeaders 
          : [setCookieHeaders];
        
        cookieArray.forEach((cookieStr: string) => {
          try {
            cookieJarRef.current.setCookieFromHeader(cookieStr, resolvedUrl);
          } catch (error) {
            console.error('Failed to parse Set-Cookie header:', error);
          }
        });

        // Save cookies to storage
        try {
          await platformAPI.storage.set({ 
            cookieJar: cookieJarRef.current.toJSON() 
          });
        } catch (error) {
          console.error('Failed to save cookies:', error);
        }
      }

      const responseResult: ResponseData = {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers as Record<string, string>,
        body: response.body,
        size: response.size,
        time: response.time,
        timestamp: new Date().toISOString()
      };

      // Update tab response
      if (tabManagerRef.current) {
        tabManagerRef.current.updateTabResponseData(tabId, responseResult);
      }

      // Save to history
      const historyItem = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        request: requestData,
        response: responseResult
      };

      // Save to storage (only if per-request autoSaveHistory is enabled)
      if (shouldSaveHistory) {
      try {
        const result = await platformAPI.storage.get(['history']);
        
        const history = result.history || [];
        
        // Encrypt the history item if passphrase is set
        let itemToStore: any = historyItem;
        if (isPassphraseSet && currentPassphrase) {
          try {
            itemToStore = {
              id: historyItem.id,
              timestamp: historyItem.timestamp,
              encrypted: true,
              request: await encryptData(JSON.stringify(historyItem.request), currentPassphrase),
              response: await encryptData(JSON.stringify(historyItem.response), currentPassphrase)
            };
          } catch (error) {
            console.error('Failed to encrypt history item:', error);
          }
        }
        
        history.unshift(itemToStore);
        if (history.length > maxHistoryItems) {
          history.splice(maxHistoryItems);
        }
        
        // Save to local storage
        await platformAPI.storage.set({ history });
        
        // Try to save recent history to sync storage with auto-trimming
        // Note: sync storage is Chrome-specific, skip for other platforms
        const syncRecent = async (items: any[]): Promise<void> => {
          if (items.length === 0) return;
          
          // Only use sync storage if available
          if (platformAPI.storage.isSyncAvailable()) {
            try {
              await platformAPI.storage.set({ recentHistory: items }, 'sync');
            } catch (syncError: any) {
              // If quota exceeded, remove oldest item and retry
              if (syncError.message?.includes('quota') || syncError.message?.includes('QUOTA')) {
                if (items.length > 1) {
                  await syncRecent(items.slice(1)); // Remove first (oldest) item
                }
              } else {
                console.error('Failed to sync history:', syncError);
              }
            }
          }
        };
        
        // Start with last 15 items and let it auto-trim if needed
        await syncRecent(history.slice(0, 15));
      } catch (storageError: any) {
        console.error('Failed to save history:', storageError);
      }
      }

    } catch (error: any) {
      // Enhanced error handling with user-friendly messages
      let errorMessage = error.message || 'Unknown error occurred';
      let errorDetails = '';
      let statusText = 'Error';
      
      // Network/Timeout errors
      if (error.message?.includes('timeout') || error.code === 'ETIMEDOUT') {
        statusText = 'Timeout Error';
        errorMessage = 'Request timed out';
        errorDetails = `The request took longer than ${requestData.requestSettings?.timeout || 30000}ms. Try increasing the timeout in Settings or check if the server is responding.`;
      }
      // Connection errors
      else if (error.message?.includes('ECONNREFUSED') || error.message?.includes('ENOTFOUND')) {
        statusText = 'Connection Error';
        errorMessage = 'Could not connect to server';
        errorDetails = 'The server might be down, or the URL might be incorrect. Please verify the URL and try again.';
      }
      // CORS errors (common in browser extensions)
      else if (error.message?.includes('CORS') || error.message?.includes('blocked by CORS')) {
        statusText = 'CORS Error';
        errorMessage = 'Cross-Origin Request Blocked';
        errorDetails = 'The server needs to allow requests from browser extensions. Contact the API provider or check the server CORS configuration.';
      }
      // SSL/TLS errors
      else if (error.message?.includes('certificate') || error.message?.includes('SSL') || error.message?.includes('TLS')) {
        statusText = 'SSL/TLS Error';
        errorMessage = 'Security certificate error';
        errorDetails = 'The server\'s SSL certificate is invalid or expired. This is a security risk.';
      }
      // DNS errors
      else if (error.message?.includes('getaddrinfo') || error.message?.includes('DNS')) {
        statusText = 'DNS Error';
        errorMessage = 'Could not resolve domain';
        errorDetails = 'Unable to find the server. Check if the domain name is correct and your internet connection is working.';
      }
      // Network errors
      else if (error.message?.includes('network') || error.message?.includes('fetch failed')) {
        statusText = 'Network Error';
        errorMessage = 'Network request failed';
        errorDetails = 'Check your internet connection and try again.';
      }
      // JSON parse errors
      else if (error.message?.includes('JSON')) {
        statusText = 'Invalid JSON';
        errorMessage = 'Response is not valid JSON';
        errorDetails = 'The server returned data that cannot be parsed as JSON. Check the response in Raw format.';
      }
      
      const errorResponse: ResponseData = {
        status: 0,
        statusText: statusText,
        headers: {},
        body: JSON.stringify({ 
          error: errorMessage,
          details: errorDetails,
          originalError: error.message 
        }, null, 2),
        size: 0,
        time: 0
      };
      
      // Show toast notification for errors
      toast.error(`${statusText}: ${errorMessage}`, { duration: 5000 });
      
      if (tabManagerRef.current) {
        tabManagerRef.current.updateTabResponseData(tabId, errorResponse);
      }
    }
  };

  const handleLoadRequest = (request: RequestData, response: ResponseData) => {
    if (tabManagerRef.current) {
      tabManagerRef.current.loadHistoryIntoActiveTab(request, response);
    }
  };

  const handlePassphraseSetup = async (passphrase: string) => {
    await setPassphrase(passphrase);
    await platformAPI.storage.set({ passphraseSetupShown: true });
    setShowPassphraseSetup(false);
  };

  const handleSkipPassphrase = () => {
    platformAPI.storage.set({ passphraseSetupShown: true });
    setShowPassphraseSetup(false);
  };

  return (
    <ThemeProvider>
      <div className="h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        {/* Passphrase Setup Modal */}
        <PassphraseModal
          isOpen={showPassphraseSetup}
          onClose={handleSkipPassphrase}
          onSubmit={handlePassphraseSetup}
          title="Secure Your Data"
          description="Set a passphrase to encrypt your request history. This keeps your API keys, tokens, and sensitive data secure."
          mode="setup"
          showSkip={true}
        />

        {/* PWA Installation Banner (only shows in extension mode) */}
        <InstallPWABanner pwaUrl="https://app.pingpong.codes" />

        {/* Header */}
        <header className="px-6 py-3 select-none flex-shrink-0" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center">
                <img src="icons/icon-32.png" alt="PingPong" className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)', cursor: 'pointer' }}>PingPong</h1>
                <span className="text-xs rounded px-2 py-0.5 ml-1 align-middle" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)' }}>v{pkg.version}</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>API Testing Tool</p>
            </div>
            
            <div className="flex items-center gap-2">
              {/* Environment Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowEnvDropdown(!showEnvDropdown)}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer"
                  style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)' }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                  title="Switch Environment"
                >
                  <Globe className="w-4 h-4" />
                  <span className="capitalize">{activeEnvironment}</span>
                  <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
                
                {/* Dropdown Menu */}
                {showEnvDropdown && (
                  <>
                    <div 
                      className="fixed inset-0 z-40"
                      onClick={() => setShowEnvDropdown(false)}
                    />
                    <div 
                      className="absolute right-0 mt-1 w-40 rounded-md shadow-lg z-50"
                      style={{ 
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div className="py-1">
                        {environments.map((env) => (
                          <button
                            key={env.name}
                            onClick={() => handleEnvironmentSwitch(env.name)}
                            className="w-full text-left px-4 py-2 text-xs transition-colors flex items-center justify-between"
                            style={{ 
                              color: env.name === activeEnvironment ? 'var(--text-primary)' : 'var(--text-secondary)',
                              backgroundColor: env.name === activeEnvironment ? 'var(--bg-tertiary)' : 'transparent'
                            }}
                            onMouseEnter={(e) => {
                              if (env.name !== activeEnvironment) {
                                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                                e.currentTarget.style.color = 'var(--text-primary)';
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (env.name !== activeEnvironment) {
                                e.currentTarget.style.backgroundColor = 'transparent';
                                e.currentTarget.style.color = 'var(--text-secondary)';
                              }
                            }}
                          >
                            <span className="capitalize">{env.name}</span>
                            {env.name === activeEnvironment && (
                              <span className="text-primary-500">✓</span>
                            )}
                          </button>
                        ))}
                        <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />
                        <button
                          onClick={() => {
                            setShowEnvDropdown(false);
                            setShowEnvironment(true);
                          }}
                          className="w-full text-left px-4 py-2 text-xs transition-colors flex items-center gap-1"
                          style={{ color: 'var(--text-secondary)' }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                            e.currentTarget.style.color = '#60a5fa';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'var(--text-secondary)';
                          }}
                        >
                          <span>Manage Environments</span>
                          <span>→</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
              
              <button
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)', backgroundColor: showSettings ? 'var(--bg-tertiary)' : 'transparent' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = showSettings ? 'var(--bg-tertiary)' : 'transparent'; }}
                title="Settings (⌘⇧S)"
              >
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </button>
              
              <button
                onClick={() => setShowHelp(!showHelp)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)', backgroundColor: showHelp ? 'var(--bg-tertiary)' : 'transparent' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = showHelp ? 'var(--bg-tertiary)' : 'transparent'; }}
                title="Help & Documentation (⌘⇧H)"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Help</span>
              </button>
              
              <button
                onClick={openWebsite}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)', backgroundColor: 'transparent' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                title="Visit Website"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Website</span>
              </button>
              <button
                onClick={openBuyMeACoffee}
                className="flex items-center gap-1 px-3 py-1.5 text-xs bg-yellow-600 hover:bg-yellow-700 text-white rounded-md transition-colors cursor-pointer"
                title="Support the project"
              >
                <Coffee className="w-4 h-4" />
                <span>Support</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content - Sidebar + Tabs Layout */}
        <main className="flex-1 flex overflow-hidden relative" ref={sidebarContainerRef}>
          {/* Left Sidebar - History (hidden when settings, environment, or help open) */}
          {!showSettings && !showEnvironment && !showHelp && (
            <>
              {/* Sidebar */}
              <div 
                className="flex-shrink-0 relative"
                style={{
                  width: `${sidebarPercentage}%`,
                  minWidth: '10%',
                  maxWidth: '40%',
                  borderRightColor: 'var(--border-color)',
                  borderRightWidth: '1px',
                }}
              >
                <div className="h-full overflow-y-auto overflow-x-hidden">
                  <SidebarHistory
                    onLoadRequest={handleLoadRequest}
                  />
                </div>
              </div>

              {/* Resizable Divider */}
              <div
                onMouseDown={handleSidebarResizeStart}
                onTouchStart={handleSidebarResizeStart}
                className="flex-shrink-0 cursor-col-resize select-none relative z-10"
                style={{
                  width: '4px',
                  backgroundColor: isResizingSidebar ? 'var(--accent-color)' : 'transparent',
                  transition: isResizingSidebar ? 'none' : 'background-color 0.2s',
                }}
                onMouseEnter={(e) => {
                  if (!isResizingSidebar) {
                    e.currentTarget.style.backgroundColor = 'var(--border-color)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isResizingSidebar) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
              >
                <div
                  className="absolute inset-y-0 left-1/2 transform -translate-x-1/2"
                  style={{
                    width: '1px',
                    backgroundColor: 'var(--border-color)',
                  }}
                />
              </div>
            </>
          )}

          {/* Main Area - Tabs, Settings, or Environment */}
          <div className="flex-1 overflow-hidden">
            {showSettings ? (
              <div className="h-full flex flex-col">
                {/* Settings Header - Sticky with scroll-based background */}
                <div 
                  className="settings-header sticky top-0 z-10 py-4 transition-all duration-200"
                  style={{ 
                    backgroundColor: 'transparent'
                  }}
                >
                  <div className="flex">
                    <div className="flex-[25%] flex justify-start items-center">
                      <button
                        onClick={() => setShowSettings(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onMouseEnter={(e) => { 
                          e.currentTarget.style.color = '#60a5fa';
                        }}
                        onMouseLeave={(e) => { 
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }}
                      >
                        ← Back to Requests
                      </button>
                    </div>

                    <div className="flex-[50%] flex items-center gap-3" style={{ marginLeft: '-2rem' }}>
                      <Settings className="w-6 h-6 text-primary-500" />
                      <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h2>
                    </div>

                    <div className="flex-[25%]">
                      {}
                    </div>
                  </div>
                </div>

                {/* Settings Content - Scrollable */}
                <div 
                  className="settings-content flex-1 overflow-auto"
                  onScroll={(e) => {
                    const scrollTop = e.currentTarget.scrollTop;
                    const header = e.currentTarget.parentElement?.querySelector('.settings-header') as HTMLElement;
                    if (header) {
                      if (scrollTop > 10) {
                        header.style.backgroundColor = 'var(--bg-secondary)';
                        header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
                      } else {
                        header.style.backgroundColor = 'transparent';
                        header.style.boxShadow = 'none';
                      }
                    }
                  }}
                >
                  <div className="p-6 pt-0">
                    <SettingsPanel />
                  </div>
                </div>
              </div>
            ) : showEnvironment ? (
              <div className="h-full flex flex-col">
                {/* Environment Header - Sticky with scroll-based background */}
                <div 
                  className="settings-header sticky top-0 z-10 py-4 transition-all duration-200"
                  style={{ 
                    backgroundColor: 'transparent'
                  }}
                >
                  <div className="flex">
                    <div className="flex-[25%] flex justify-start items-center">
                      <button
                        onClick={() => setShowEnvironment(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onMouseEnter={(e) => { 
                          e.currentTarget.style.color = '#60a5fa';
                        }}
                        onMouseLeave={(e) => { 
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }}
                      >
                        ← Back to Requests
                      </button>
                    </div>

                    <div className="flex-[50%] flex items-center gap-3" style={{ marginLeft: '-2rem' }}>
                      <Globe className="w-6 h-6 text-primary-500" />
                      <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Environment Variables</h2>
                    </div>

                    <div className="flex-[25%]">
                      {}
                    </div>
                  </div>
                </div>

                {/* Environment Content - Scrollable */}
                <div 
                  className="settings-content flex-1 overflow-auto"
                  onScroll={(e) => {
                    const scrollTop = e.currentTarget.scrollTop;
                    const header = e.currentTarget.parentElement?.querySelector('.settings-header') as HTMLElement;
                    if (header) {
                      if (scrollTop > 10) {
                        header.style.backgroundColor = 'var(--bg-secondary)';
                        header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
                      } else {
                        header.style.backgroundColor = 'transparent';
                        header.style.boxShadow = 'none';
                      }
                    }
                  }}
                >
                  <div className="p-6 pt-0">
                    <EnvironmentPanel />
                  </div>
                </div>
              </div>
            ) : showHelp ? (
              <div className="h-full flex flex-col">
                {/* Help Header - Sticky with scroll-based background */}
                <div 
                  className="settings-header sticky top-0 z-10 py-4 transition-all duration-200"
                  style={{ 
                    backgroundColor: 'transparent'
                  }}
                >
                  <div className="flex">
                    <div className="flex-[25%] flex justify-start items-center">
                      <button
                        onClick={() => setShowHelp(false)}
                        className="flex items-center gap-2 px-4 py-2 text-sm rounded-md transition-colors cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        onMouseEnter={(e) => { 
                          e.currentTarget.style.color = '#60a5fa';
                        }}
                        onMouseLeave={(e) => { 
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }}
                      >
                        ← Back to Requests
                      </button>
                    </div>

                    <div className="flex-[50%] flex items-center gap-3">
                      <HelpCircle className="w-6 h-6 text-primary-500" />
                      <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Help & Documentation</h2>
                    </div>

                    <div className="flex-[25%]">
                      {}
                    </div>
                  </div>
                </div>

                {/* Help Content - Scrollable */}
                <div 
                  className="settings-content flex-1 overflow-auto"
                  onScroll={(e) => {
                    const scrollTop = e.currentTarget.scrollTop;
                    const header = e.currentTarget.parentElement?.querySelector('.settings-header') as HTMLElement;
                    if (header) {
                      if (scrollTop > 10) {
                        header.style.backgroundColor = 'var(--bg-secondary)';
                        header.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.1)';
                      } else {
                        header.style.backgroundColor = 'transparent';
                        header.style.boxShadow = 'none';
                      }
                    }
                  }}
                >
                  <HelpPanel />
                </div>
              </div>
            ) : (
              <TabManager
                ref={tabManagerRef}
                onSendRequest={handleSendRequest}
                defaultSettings={{
                  userAgent: defaultUserAgent,
                  followRedirects: defaultFollowRedirects,
                  httpVersion: defaultHttpVersion,
                  timeout: defaultTimeout,
                  autoSaveHistory: autoSaveHistory
                }}
              />
            )}
          </div>
        </main>
        
        {/* Toaster */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              border: '1px solid #374151',
              cursor: 'pointer',
            },
            success: {
              duration: 3000,
              style: {
                background: '#065f46',
                color: '#f9fafb',
                border: '1px solid #047857',
                cursor: 'pointer',
              },
              iconTheme: {
                primary: '#10b981',
                secondary: '#f9fafb',
              },
            },
            error: {
              duration: 5000,
              style: {
                background: '#7f1d1d',
                color: '#f9fafb',
                border: '1px solid #991b1b',
                cursor: 'pointer',
              },
              iconTheme: {
                primary: '#ef4444',
                secondary: '#f9fafb',
              },
            },
          }}
          containerStyle={{
            top: 20,
            right: 20,
          }}
          reverseOrder={false}
          gutter={8}
        />
      </div>
    </ThemeProvider>
  );
}

// Wrap AppContent with PassphraseProvider
function App() {
  return (
    <PassphraseProvider>
      <AppContent />
    </PassphraseProvider>
  );
}

export default App;