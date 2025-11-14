import React, { useState } from 'react';
import { ExternalLink, Github, Coffee, Settings } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import TabManager, { TabManagerRef } from '../components/TabManager';
import SidebarHistory from '../components/SidebarHistory';
import SettingsPanel from '../components/SettingsPanel';
import { ThemeProvider } from '../contexts/ThemeContext';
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
}

export interface ResponseData {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
}

function App() {
  const [showSettings, setShowSettings] = useState(false);
  const [panelRatio, setPanelRatio] = useState<'25-75' | '30-70' | '40-60' | '50-50' | '60-40' | '70-30' | '75-25'>('40-60');
  const tabManagerRef = React.useRef<TabManagerRef>(null);

  // Load settings and run migration if needed
  React.useEffect(() => {
    const SETTINGS_VERSION = 1; // Increment this when settings structure changes
    
    const initializeSettings = async () => {
      try {
        const result = await chrome.storage.local.get(['appSettings', 'settingsVersion']);
        const settings = result.appSettings;
        const storedVersion = result.settingsVersion || 0;

        // Check if migration is needed
        if (storedVersion < SETTINGS_VERSION) {
          console.log(`🔄 Migrating settings from version ${storedVersion} to ${SETTINGS_VERSION}...`);
          
          // Create new settings preserving existing values
          const migratedSettings = {
            autoSaveHistory: settings?.autoSaveHistory ?? true,
            maxHistoryItems: settings?.maxHistoryItems ?? 100,
            defaultTimeout: settings?.defaultTimeout ?? 30000,
            showResponseTime: settings?.showResponseTime ?? true,
            showRequestSize: settings?.showRequestSize ?? true,
            headersViewFormat: settings?.headersViewFormat ?? ('table' as const),
            panelRatio: settings?.panelRatio ?? ('40-60' as const)
          };

          // Save migrated settings with version
          await new Promise<void>((resolve) => {
            chrome.storage.local.set({ 
              appSettings: migratedSettings,
              settingsVersion: SETTINGS_VERSION 
            }, () => {
              console.log('✅ Settings migrated successfully');
              resolve();
            });
          });

          // Apply panel ratio
          setPanelRatio(migratedSettings.panelRatio);
        } else if (settings?.panelRatio) {
          // Normal load - settings are up to date
          setPanelRatio(settings.panelRatio);
        }
      } catch (error) {
        console.error('Failed to initialize settings:', error);
      }
    };
    
    initializeSettings();

    // Listen for settings changes
    const handleStorageChange = (changes: any, areaName: string) => {
      if (areaName === 'local' && changes.appSettings?.newValue?.panelRatio) {
        setPanelRatio(changes.appSettings.newValue.panelRatio);
      }
    };
    chrome.storage.onChanged.addListener(handleStorageChange);
    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  const openGitHub = () => {
  chrome.tabs.create({ url: 'https://github.com/0xdps/pingpong-extension' });
  };

  const openWebsite = () => {
    chrome.tabs.create({ url: 'https://0xdps.xyz' });
  };

  const openBuyMeACoffee = () => {
    chrome.tabs.create({ url: 'https://www.buymeacoffee.com/0xdps' });
  };

  const handleSendRequest = async (tabId: string, requestData: RequestData) => {
    try {
      const startTime = Date.now();
      
      const fetchOptions: RequestInit = {
        method: requestData.method,
        headers: {
          'Content-Type': 'application/json',
          ...requestData.headers
        }
      };

      if (requestData.method !== 'GET' && requestData.method !== 'HEAD' && requestData.body) {
        fetchOptions.body = requestData.body;
      }

      const response = await fetch(requestData.url, fetchOptions);
      const endTime = Date.now();
      
      const responseBody = await response.text();
      const responseHeaders: Record<string, string> = {};
      
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const responseResult: ResponseData = {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body: responseBody,
        size: new Blob([responseBody]).size,
        time: endTime - startTime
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

      // Save to chrome.storage.local
      try {
        const getStorageAPI = () => {
          if (typeof chrome !== 'undefined' && chrome.storage) {
            return chrome.storage.local;
          }
          return null;
        };

        const storageAPI = getStorageAPI();
        if (storageAPI) {
          const result = await new Promise<any>((resolve) => {
            storageAPI.get(['history'], (result) => resolve(result));
          });
          
          const history = result.history || [];
          history.unshift(historyItem);
          if (history.length > 100) {
            history.splice(100);
          }
          
          await new Promise<void>((resolve) => {
            storageAPI.set({ history }, () => {
              resolve();
            });
          });
        }
      } catch (storageError: any) {
        console.error('Failed to save history:', storageError);
      }

    } catch (error: any) {
      const errorResponse: ResponseData = {
        status: 0,
        statusText: 'Network Error',
        headers: {},
        body: JSON.stringify({ error: error.message }, null, 2),
        size: 0,
        time: 0
      };
      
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

  return (
    <ThemeProvider>
      <div className="h-screen flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        {/* Header */}
        <header className="px-6 py-3 select-none flex-shrink-0" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 flex items-center justify-center">
                <img src="icons/icon-32.png" alt="0xPingPong" className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)', cursor: 'pointer' }}>0xPingPong</h1>
                <span className="text-xs rounded px-2 py-0.5 ml-1 align-middle" style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)' }}>v{pkg.version}</span>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>API Testing Tool</p>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={openGitHub}
                className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer"
                style={{ color: 'var(--text-muted)', backgroundColor: 'transparent' }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                title="GitHub Repository"
              >
                <Github className="w-4 h-4" />
                <span>GitHub</span>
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
        <main className="flex-1 flex overflow-hidden">
          {/* Left Sidebar - History (hidden when settings open) */}
          {!showSettings && (
            <div className="w-64 flex-shrink-0">
              <SidebarHistory
                onLoadRequest={handleLoadRequest}
                onOpenSettings={() => setShowSettings(true)}
              />
            </div>
          )}

          {/* Main Area - Tabs or Settings */}
          <div className="flex-1 overflow-hidden">
            {showSettings ? (
              <div className="h-full flex flex-col">
                {/* Settings Header - Sticky with scroll-based background */}
                <div 
                  className="settings-header sticky top-0 z-10 py-4 transition-all duration-200"
                  style={{ 
                    backgroundColor: 'transparent'
                  }}
                  onScroll={(e) => {
                    const target = e.currentTarget.parentElement?.querySelector('.settings-content');
                    if (target) {
                      const scrollTop = target.scrollTop;
                      const header = e.currentTarget;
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
                      <Settings className="w-6 h-6 text-0xdps-500" />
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
            ) : (
              <TabManager
                ref={tabManagerRef}
                onSendRequest={handleSendRequest}
                panelRatio={panelRatio}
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
            },
            success: {
              style: {
                background: '#065f46',
                color: '#f9fafb',
                border: '1px solid #047857',
              },
            },
            error: {
              style: {
                background: '#7f1d1d',
                color: '#f9fafb',
                border: '1px solid #991b1b',
              },
            },
          }}
        />
      </div>
    </ThemeProvider>
  );
}

export default App;