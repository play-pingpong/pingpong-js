import React, { useState } from 'react';
import { ExternalLink, Github, Coffee, Settings, Globe, HelpCircle } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import { HttpClient } from '@pingpong/fetch';
import { VariableResolver, CookieJar, AssertionResult, Assertion } from '@pingpong/core';
import { AssertionValidator } from '../utils/assertions';
import TabManager, { TabManagerRef } from '../components/TabManager';
import SidebarHistory from '../components/SidebarHistory';
import SettingsPanel from '../components/SettingsPanel';
import EnvironmentPanel from '../components/EnvironmentPanel';
import HelpPanel from '../components/HelpPanel';
import PassphraseModal from '../components/PassphraseModal';
import InstallPWABanner from '../components/InstallPWABanner';
import StatusBar from '../components/StatusBar';
import CommandPalette, { CommandItem } from '../components/CommandPalette';
import { ThemeProvider } from '../contexts/ThemeContext';
import { PassphraseProvider, usePassphrase } from '../contexts/PassphraseContext';
import { encryptData, hasPassphrase } from '../utils/encryption';
import platformAPI from '../utils/platformAPI';
import { initDebugMode } from '../utils/debug';
import pkg from '../../package.json';
import ConfirmationPopup from '../components/ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';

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
  assertions?: Assertion[];
}

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
  timestamp?: string;
  assertions?: AssertionResult[];
}

function AppContent() {
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  type ActivePanel = null | 'settings' | 'environment' | 'help';
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  // Sidebar width in rem (default: 20rem = 320px)
  const [sidebarWidth, setSidebarWidth] = useState(25); // Default 25rem
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const sidebarResizeStartX = React.useRef<number>(0);
  const sidebarResizeStartWidth = React.useRef<number>(0);
  const sidebarContainerRef = React.useRef<HTMLDivElement>(null);

  // Load sidebar width from storage
  React.useEffect(() => {
    const loadSidebarWidth = async () => {
      try {
        const platformAPI = (await import('../utils/platformAPI')).default;
        const result = await platformAPI.storage.get('sidebarWidth');
        if (result.sidebarWidth !== undefined && result.sidebarWidth >= 12 && result.sidebarWidth <= 40) {
          setSidebarWidth(result.sidebarWidth);
        }
      } catch (error) {
        console.error('Failed to load sidebar width:', error);
      }
    };
    loadSidebarWidth();
    // Initialize debug mode
    initDebugMode();
  }, []);

  // Save sidebar width to storage (debounced)
  React.useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        const platformAPI = (await import('../utils/platformAPI')).default;
        await platformAPI.storage.set({ sidebarWidth });
      } catch (error) {
        console.error('Failed to save sidebar width:', error);
      }
    }, 500); // Debounce by 500ms

    return () => clearTimeout(timeoutId);
  }, [sidebarWidth]);

  // Handle sidebar resize move
  const handleSidebarResizeMoveRef = React.useRef((e: MouseEvent | TouchEvent) => {
    if (!sidebarContainerRef.current) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const deltaX = clientX - sidebarResizeStartX.current;
    
    // Convert pixels to rem (assuming 16px = 1rem)
    const deltaRem = deltaX / 16;
    let newWidth = sidebarResizeStartWidth.current + deltaRem;
    
    // Constrain between 12rem (192px) and 40rem (640px)
    newWidth = Math.max(12, Math.min(40, newWidth));
    
    setSidebarWidth(newWidth);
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
    sidebarResizeStartWidth.current = sidebarWidth;
    
    document.addEventListener('mousemove', handleSidebarResizeMoveRef.current);
    document.addEventListener('mouseup', handleSidebarResizeEndRef.current);
    document.addEventListener('touchmove', handleSidebarResizeMoveRef.current);
    document.addEventListener('touchend', handleSidebarResizeEndRef.current);
  };
  const [activeEnvironment, setActiveEnvironment] = useState<string>('default');
  const [environments, setEnvironments] = useState<Array<{ name: string; variables: any[] }>>([]);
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
  const [requestCount, setRequestCount] = useState(0);
  const [lastRequestTime, setLastRequestTime] = useState<number | undefined>(undefined);
  
  // Collection context state
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [sidebarMode, setSidebarMode] = useState<'history' | 'collections'>('history');
  const [contextPanelMode, setContextPanelMode] = useState<'response' | 'collection'>('response');
  const [isCollectionBrowseMode, setIsCollectionBrowseMode] = useState(false);
  const [browsingCollection, setBrowsingCollection] = useState<any>(null);

  // Global keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + K - Focus URL (handled in RequestPanel)
      // Cmd/Ctrl + Enter - Send request (handled in RequestPanel)
      
      // Cmd/Ctrl + Shift + H - Toggle Help
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'H') {
        e.preventDefault();
        setActivePanel(prev => prev === 'help' ? null : 'help');
      }
      
      // Cmd/Ctrl + Shift + S - Toggle Settings
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'S') {
        e.preventDefault();
        setActivePanel(prev => prev === 'settings' ? null : 'settings');
      }
      
      // Cmd/Ctrl + E - Toggle Environment (changed from Shift+E)
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'e') {
        e.preventDefault();
        setActivePanel(prev => prev === 'environment' ? null : 'environment');
      }
      
      // Cmd/Ctrl + Shift + P - Command Palette
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'P') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
      
      // Escape - Close panels
      if (e.key === 'Escape') {
        if (showCommandPalette) setShowCommandPalette(false);
        else if (activePanel) setActivePanel(null);
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activePanel, showCommandPalette]);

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
    // Switch to response mode when sending a request
    setContextPanelMode('response');
    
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

      // Validate assertions if any exist in the current tab
      let assertionResults: AssertionResult[] = [];
      if (tabManagerRef.current) {
        const currentTab = tabManagerRef.current.getActiveTab();
        if (currentTab?.requestData?.assertions && currentTab.requestData.assertions.length > 0) {
          assertionResults = AssertionValidator.validate(
            {
              status: response.status,
              statusText: response.statusText,
              headers: response.headers as any,
              body: response.body,
              time: response.time,
              size: response.size,
            },
            currentTab.requestData.assertions
          );
        }
      }

      const responseResult: ResponseData = {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers as Record<string, string>,
        body: response.body,
        size: response.size,
        time: response.time,
        timestamp: new Date().toISOString(),
        assertions: assertionResults.length > 0 ? assertionResults : undefined
      };

      // Update status bar metrics
      setRequestCount(prev => prev + 1);
      setLastRequestTime(response.time);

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

  const handleLoadRequest = (request: RequestData, response: ResponseData | null, collectionId?: string, requestId?: string, requestName?: string) => {
    if (tabManagerRef.current) {
      tabManagerRef.current.loadHistoryIntoActiveTab(request, response, collectionId, requestId, requestName);
    }
    
    // If loading from a collection, update collection context
    if (collectionId && requestId) {
      setActiveCollectionId(collectionId);
      setActiveRequestId(requestId);
      setSidebarMode('collections');
      setContextPanelMode('collection'); // Show collection properties until Send is pressed
    } else {
      // Loading from history - clear collection context
      setActiveCollectionId(null);
      setActiveRequestId(null);
      setSidebarMode('history');
      setContextPanelMode('response');
    }
  };

  const handleOpenCollection = (collection: any) => {
    setActiveCollectionId(collection.id);
    setSidebarMode('collections');
    setContextPanelMode('collection');
    
    // Auto-load first request if available
    if (collection.requests && collection.requests.length > 0) {
      const firstRequest = collection.requests[0];
      const requestData: RequestData = {
        method: firstRequest.method || 'GET',
        url: firstRequest.url || '',
        headers: firstRequest.headers || {},
        params: {},
        auth: firstRequest.auth || { type: 'none' },
        body: firstRequest.body || '',
        requestSettings: firstRequest.requestSettings
      };
      handleLoadRequest(requestData, null, collection.id, firstRequest.id, firstRequest.name);
    }
  };

  const handleCloseCollectionBrowse = () => {
    setActiveCollectionId(null);
    setActiveRequestId(null);
    setContextPanelMode('response');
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

  // Command Palette Commands
  const commands: CommandItem[] = [
    {
      id: 'send-request',
      label: 'Send Request',
      description: 'Execute the current request',
      shortcut: '⌘↵',
      icon: <span>▶</span>,
      action: () => {
        // Trigger send from active tab
        if (tabManagerRef.current) {
          // This will be handled by TabManager
          toast('Send request via RequestPanel', { icon: '⚡' });
        }
      }
    },
    {
      id: 'new-tab',
      label: 'New Request Tab',
      description: 'Open a new request tab',
      shortcut: '⌘T',
      icon: <span>+</span>,
      action: () => {
        // TabManager will handle this
        toast('New tab created', { icon: '📄' });
      }
    },
    {
      id: 'toggle-settings',
      label: 'Toggle Settings',
      description: 'Open or close settings panel',
      shortcut: '⌘⇧S',
      icon: <Settings className="w-4 h-4" />,
      action: () => setActivePanel(prev => prev === 'settings' ? null : 'settings')
    },
    {
      id: 'toggle-environment',
      label: 'Manage Environments',
      description: 'Open environment variables panel',
      shortcut: '⌘⇧E',
      icon: <Globe className="w-4 h-4" />,
      action: () => setActivePanel(prev => prev === 'environment' ? null : 'environment')
    },
    {
      id: 'toggle-help',
      label: 'Toggle Help',
      description: 'Open or close help documentation',
      shortcut: '⌘⇧H',
      icon: <HelpCircle className="w-4 h-4" />,
      action: () => setActivePanel(prev => prev === 'help' ? null : 'help')
    },
    {
      id: 'switch-env-dev',
      label: 'Switch to Dev Environment',
      description: 'Change active environment to dev',
      action: () => handleEnvironmentSwitch('dev')
    },
    {
      id: 'switch-env-stage',
      label: 'Switch to Stage Environment',
      description: 'Change active environment to stage',
      action: () => handleEnvironmentSwitch('stage')
    },
    {
      id: 'switch-env-prod',
      label: 'Switch to Prod Environment',
      description: 'Change active environment to prod',
      action: () => handleEnvironmentSwitch('prod')
    },
    {
      id: 'clear-history',
      label: 'Clear History',
      description: 'Delete all request history',
      action: () => {
        showConfirmation(
          {
            title: 'Clear History',
            message: 'Are you sure you want to clear all history? This action cannot be undone.',
            confirmText: 'Clear All',
            type: 'danger'
          },
          async () => {
            await platformAPI.storage.set({ history: [] });
            toast.success('History cleared');
          }
        );
      }
    },
    {
      id: 'open-website',
      label: 'Open PingPong Website',
      description: 'Visit pingpong.codes',
      icon: <ExternalLink className="w-4 h-4" />,
      action: openWebsite
    },
    {
      id: 'open-github',
      label: 'Open GitHub Repository',
      description: 'View source code on GitHub',
      icon: <Github className="w-4 h-4" />,
      action: openGitHub
    },
    {
      id: 'support-project',
      label: 'Support the Project',
      description: 'Buy me a coffee',
      icon: <Coffee className="w-4 h-4" />,
      action: openBuyMeACoffee
    }
  ];

  return (
    <ThemeProvider>
      <div 
        className="h-screen flex flex-col" 
        style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Command Palette */}
        <CommandPalette
          isOpen={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          commands={commands}
        />
        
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

        {/* Main Content - Sidebar + Tabs Layout */}
        <main className="flex-1 flex overflow-hidden relative" ref={sidebarContainerRef}>
          {/* Left Sidebar - History (hidden when any panel is open) */}
          {!activePanel && (
            <>
              {/* Sidebar - Depth 0 (Background) - Resizable */}
              <div 
                className="flex-shrink-0 relative panel-depth-0"
                style={{
                  width: `${sidebarWidth}rem`,
                  minWidth: '12rem',
                  maxWidth: '40rem',
                }}
              >
                <div className="h-full overflow-y-auto overflow-x-hidden">
                  <SidebarHistory
                    onLoadRequest={handleLoadRequest}
                    activeEnvironment={activeEnvironment}
                    environments={environments}
                    onEnvironmentSwitch={handleEnvironmentSwitch}
                    onOpenEnvironmentManager={() => {
                      setActivePanel('environment');
                    }}
                    sidebarMode={sidebarMode}
                    onSidebarModeChange={setSidebarMode}
                    onOpenCollection={handleOpenCollection}
                    hasUnsavedChanges={tabManagerRef.current?.hasUnsavedChanges() || false}
                  />
                </div>
              </div>

              {/* VS Code-style Resizable Divider */}
              <div
                onMouseDown={handleSidebarResizeStart}
                onTouchStart={handleSidebarResizeStart}
                className="flex-shrink-0 cursor-col-resize select-none relative z-10 group"
                style={{
                  width: '2px',
                  minWidth: '2px',
                  backgroundColor: 'transparent',
                }}
              >
                {/* Inner highlight line */}
                <div
                  className="absolute inset-y-0 left-1/2 transform -translate-x-1/2"
                  style={{
                    width: '1px',
                    backgroundColor: isResizingSidebar ? '#60a5fa' : 'var(--border-color)',
                    transition: isResizingSidebar ? 'none' : 'all 0.15s ease-out',
                    boxShadow: isResizingSidebar ? '0 0 4px rgba(96, 165, 250, 0.5)' : 'none'
                  }}
                />
                {/* Hover glow effect */}
                <div
                  className="absolute inset-y-0 left-1/2 transform -translate-x-1/2 opacity-0 group-hover:opacity-100"
                  style={{
                    width: '3px',
                    backgroundColor: 'rgba(96, 165, 250, 0.2)',
                    transition: 'opacity 0.15s ease-out',
                    pointerEvents: 'none'
                  }}
                />
              </div>
            </>
          )}

          {/* Main Area - Tabs, Settings, or Environment (Depth 1) */}
          <div className="flex-1 overflow-hidden panel-depth-1">
            {activePanel === 'settings' ? (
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
                        onClick={() => setActivePanel(null)}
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
            ) : activePanel === 'environment' ? (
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
                        onClick={() => setActivePanel(null)}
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
            ) : activePanel === 'help' ? (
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
                        onClick={() => setActivePanel(null)}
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
                onOpenHelp={() => setActivePanel('help')}
                onOpenSettings={() => setActivePanel('settings')}
                onOpenWebsite={openWebsite}
                onOpenSupport={openBuyMeACoffee}
                activeCollectionId={activeCollectionId}
                contextPanelMode={contextPanelMode}
                onContextPanelModeChange={setContextPanelMode}
                isCollectionBrowseMode={isCollectionBrowseMode}
                browsingCollection={browsingCollection}
                onCloseCollectionBrowse={handleCloseCollectionBrowse}
              />
            )}
          </div>
        </main>
        
        {/* Status Bar */}
        <StatusBar
          version={pkg.version}
          requestCount={requestCount}
          lastRequestTime={lastRequestTime}
          activeEnvironment={activeEnvironment}
          environments={environments}
          onEnvironmentSwitch={handleEnvironmentSwitch}
          onOpenEnvironmentManager={() => setActivePanel('environment')}
        />
        
        {/* Confirmation Popup */}
        <ConfirmationPopup
          isOpen={isOpen}
          onClose={hideConfirmation}
          onConfirm={handleConfirm}
          title={options?.title || ''}
          message={options?.message || ''}
          confirmText={options?.confirmText}
          cancelText={options?.cancelText}
          type={options?.type}
        />
        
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