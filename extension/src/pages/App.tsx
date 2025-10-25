import React, { useState } from 'react';
import { Send, History, Settings, Zap } from 'lucide-react';
import RequestPanel from '../components/RequestPanel';
import ResponsePanel from '../components/ResponsePanel';
import HistoryPanel from '../components/HistoryPanel';
import SettingsPanel from '../components/SettingsPanel';

type Tab = 'request' | 'history' | 'settings';

export interface RequestData {
  method: string;
  url: string;
  headers: Record<string, string>;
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
    body: ''
  });
  const [responseData, setResponseData] = useState<ResponseData | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSendRequest = async () => {
    setIsLoading(true);
    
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

      setResponseData(responseResult);

      // Save to history
      const historyItem = {
        id: Date.now().toString(),
        timestamp: new Date().toISOString(),
        request: requestData,
        response: responseResult
      };

      // Save to chrome.storage.local
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.get(['history'], (result) => {
          const history = result.history || [];
          history.unshift(historyItem);
          if (history.length > 100) {
            history.splice(100);
          }
          chrome.storage.local.set({ history });
        });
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
    <div className="min-h-screen bg-gray-900 text-gray-100">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-0xdps-600 rounded-lg flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold">0xReqRes</h1>
            <p className="text-sm text-gray-400">API Testing Tool</p>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-gray-800 border-b border-gray-700">
        <div className="flex">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors ${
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
      <main className="flex-1">
        {activeTab === 'request' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 h-[calc(100vh-120px)]">
            <RequestPanel
              requestData={requestData}
              setRequestData={setRequestData}
              onSendRequest={handleSendRequest}
              isLoading={isLoading}
            />
            <ResponsePanel
              responseData={responseData}
              isLoading={isLoading}
            />
          </div>
        )}
        
        {activeTab === 'history' && (
          <HistoryPanel
            onLoadRequest={(request) => {
              setRequestData({
                method: request.method,
                url: request.url,
                headers: request.headers,
                body: request.body || ''
              });
              setActiveTab('request');
            }}
          />
        )}
        
        {activeTab === 'settings' && (
          <SettingsPanel />
        )}
      </main>
    </div>
  );
}

export default App;