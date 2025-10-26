import React, { useState } from 'react';
import { Send, History, Settings, ExternalLink, Github, Coffee } from 'lucide-react';
import { Toaster } from 'react-hot-toast';
import RequestPanel from '../components/RequestPanel';
import ResponsePanel from '../components/ResponsePanel';
import HistoryPanel from '../components/HistoryPanel';
import SettingsPanel from '../components/SettingsPanel';
import { ThemeProvider } from '../contexts/ThemeContext';
import pkg from '../../package.json';

type Tab = 'request' | 'history' | 'settings';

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
  const [activeTab, setActiveTab] = useState<Tab>('request');
  const [requestData, setRequestData] = useState<RequestData>({
    method: 'GET',
    url: '',
    headers: {},
    params: {},
    auth: { type: 'none' },
    body: ''
  });
  const [responseData, setResponseData] = useState<ResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // State for enabled/disabled items
  const [enabledParams, setEnabledParams] = useState<Record<string, boolean>>({});
  const [enabledHeaders, setEnabledHeaders] = useState<Record<string, boolean>>({});
  const [enabledFormFields, setEnabledFormFields] = useState<Record<string, boolean>>({});

  const openGitHub = () => {
  chrome.tabs.create({ url: 'https://github.com/0xdps/pingpong-extension' });
  };

  const openWebsite = () => {
    chrome.tabs.create({ url: 'https://0xdps.xyz' });
  };

  const openBuyMeACoffee = () => {
    chrome.tabs.create({ url: 'https://www.buymeacoffee.com/0xdps' });
  };

  const handleSendRequest = async () => {
    setIsLoading(true);
    
    try {
      const startTime = Date.now();
      
      // Filter enabled headers
      const enabledHeadersData = Object.fromEntries(
        Object.entries(requestData.headers).filter(([key]) => enabledHeaders[key] !== false)
      );
      
      const fetchOptions: RequestInit = {
        method: requestData.method,
        headers: {
          'Content-Type': 'application/json',
          ...enabledHeadersData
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

      setResponseData(responseResult);

      // Save to history
      const historyItem = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        request: requestData,
        response: responseResult
      };

      // Save to chrome.storage.local with proper error handling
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
      setResponseData({
        status: 0,
        statusText: 'Network Error',
        headers: {},
        body: JSON.stringify({ error: error.message }, null, 2),
        size: 0,
        time: 0
      });
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: 'request' as Tab, label: 'Request', icon: Send },
    { id: 'history' as Tab, label: 'History', icon: History },
    { id: 'settings' as Tab, label: 'Settings', icon: Settings }
  ];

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

        {/* Navigation */}
        <nav className="select-none flex-shrink-0" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
          <div className="flex">
            {tabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === tab.id ? 'tab-active' : 'tab-inactive'
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main Content */}
        <main className="flex-1 overflow-hidden">
          {activeTab === 'request' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 h-full gap-0 auto-rows-fr">
              <div className="h-full overflow-hidden">
                <RequestPanel
                  requestData={requestData}
                  setRequestData={setRequestData}
                  onSendRequest={handleSendRequest}
                  isLoading={isLoading}
                  enabledParams={enabledParams}
                  setEnabledParams={setEnabledParams}
                  enabledHeaders={enabledHeaders}
                  setEnabledHeaders={setEnabledHeaders}
                  enabledFormFields={enabledFormFields}
                  setEnabledFormFields={setEnabledFormFields}
                />
              </div>
              <div className="h-full overflow-hidden">
                <ResponsePanel
                  responseData={responseData}
                  isLoading={isLoading}
                />
              </div>
            </div>
          )}
          
          {activeTab === 'history' && (
            <HistoryPanel
              onLoadRequest={(request) => {
                setRequestData({
                  method: request.method,
                  url: request.url,
                  headers: request.headers,
                  params: request.params || {},
                  auth: request.auth || { type: 'none' },
                  body: request.body || ''
                });
                
                // Auto-enable all loaded params
                const loadedParams = request.params || {};
                const newEnabledParams: Record<string, boolean> = {};
                Object.keys(loadedParams).forEach(key => {
                  newEnabledParams[key] = true;
                });
                setEnabledParams(newEnabledParams);
                
                // Auto-enable all loaded headers
                const loadedHeaders = request.headers || {};
                const newEnabledHeaders: Record<string, boolean> = {};
                Object.keys(loadedHeaders).forEach(key => {
                  newEnabledHeaders[key] = true;
                });
                setEnabledHeaders(newEnabledHeaders);
                
                setActiveTab('request');
              }}
            />
          )}
          
          {activeTab === 'settings' && (
            <SettingsPanel />
          )}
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