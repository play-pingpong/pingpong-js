import React, { useState, forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { Plus, X, GripVertical } from 'lucide-react';
import RequestPanel from './RequestPanel';
import ResponsePanel from './ResponsePanel';
import { RequestData, ResponseData } from '../pages/App';
import platformAPI from '../utils/platformAPI';

interface Tab {
  id: string;
  name: string;
  requestData: RequestData;
  responseData: ResponseData | null;
  isLoading: boolean;
  enabledParams: Record<string, boolean>;
  enabledHeaders: Record<string, boolean>;
  enabledFormFields: Record<string, boolean>;
}

interface TabManagerProps {
  onSendRequest: (tabId: string, requestData: RequestData) => Promise<void>;
  defaultSettings: {
    userAgent: string;
    followRedirects: boolean;
    httpVersion: '1.1' | '2';
    timeout: number;
    autoSaveHistory: boolean;
  };
}

export interface TabManagerRef {
  updateTabResponseData: (tabId: string, responseData: ResponseData | null) => void;
  loadRequestIntoActiveTab: (request: RequestData) => void;
  loadHistoryIntoActiveTab: (request: RequestData, response: ResponseData) => void;
}

const TabManager = forwardRef<TabManagerRef, TabManagerProps>(({ onSendRequest, defaultSettings }, ref) => {
  // State for resizable split (default to 40% if not loaded from storage)
  const [splitPercentage, setSplitPercentage] = useState<number>(40);
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeStartX = useRef<number>(0);
  const resizeStartPercentage = useRef<number>(0);

  // Load saved split percentage from storage
  useEffect(() => {
    const loadSavedSplit = async () => {
      try {
        const result = await platformAPI.storage.get('panelSplitPercentage');
        if (result.panelSplitPercentage !== undefined) {
          setSplitPercentage(result.panelSplitPercentage);
        }
      } catch (error) {
        console.error('Failed to load panel split:', error);
      }
    };
    loadSavedSplit();
  }, []);

  // Save split percentage to storage (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        await platformAPI.storage.set({ panelSplitPercentage: splitPercentage });
      } catch (error) {
        console.error('Failed to save panel split:', error);
      }
    }, 500); // Debounce by 500ms

    return () => clearTimeout(timeoutId);
  }, [splitPercentage]);

  // Handle responsive layout
  const [isLargeScreen, setIsLargeScreen] = useState(window.innerWidth >= 1024);

  React.useEffect(() => {
    const handleResize = () => {
      setIsLargeScreen(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle resize move (using ref to avoid stale closures)
  const handleResizeMoveRef = React.useRef((e: MouseEvent | TouchEvent) => {
    if (!containerRef.current) return;
    
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const containerRect = containerRef.current.getBoundingClientRect();
    const containerWidth = containerRect.width;
    const deltaX = clientX - resizeStartX.current;
    const deltaPercentage = (deltaX / containerWidth) * 100;
    
    let newPercentage = resizeStartPercentage.current + deltaPercentage;
    
    // Constrain between 20% and 80%
    newPercentage = Math.max(20, Math.min(80, newPercentage));
    
    setSplitPercentage(newPercentage);
  });

  // Handle resize end (using ref to avoid stale closures)
  const handleResizeEndRef = React.useRef(() => {
    setIsResizing(false);
    document.removeEventListener('mousemove', handleResizeMoveRef.current);
    document.removeEventListener('mouseup', handleResizeEndRef.current);
    document.removeEventListener('touchmove', handleResizeMoveRef.current);
    document.removeEventListener('touchend', handleResizeEndRef.current);
  });

  // Handle resize start
  const handleResizeStart = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    setIsResizing(true);
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    resizeStartX.current = clientX;
    resizeStartPercentage.current = splitPercentage;
    
    document.addEventListener('mousemove', handleResizeMoveRef.current);
    document.addEventListener('mouseup', handleResizeEndRef.current);
    document.addEventListener('touchmove', handleResizeMoveRef.current);
    document.addEventListener('touchend', handleResizeEndRef.current);
  };

  const [tabs, setTabs] = useState<Tab[]>([
    {
      id: '1',
      name: 'New Request',
      requestData: {
        method: 'GET',
        url: '',
        headers: {},
        params: {},
        auth: { type: 'none' },
        body: '',
        requestSettings: { ...defaultSettings }
      },
      responseData: null,
      isLoading: false,
      enabledParams: {},
      enabledHeaders: {},
      enabledFormFields: {}
    }
  ]);
  const [activeTabId, setActiveTabId] = useState('1');

  const addNewTab = () => {
    const newTab: Tab = {
      id: Date.now().toString(),
      name: 'New Request',
      requestData: {
        method: 'GET',
        url: '',
        headers: {},
        params: {},
        auth: { type: 'none' },
        body: '',
        requestSettings: { ...defaultSettings }
      },
      responseData: null,
      isLoading: false,
      enabledParams: {},
      enabledHeaders: {},
      enabledFormFields: {}
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (tabId: string) => {
    if (tabs.length === 1) return; // Keep at least one tab
    
    const newTabs = tabs.filter(tab => tab.id !== tabId);
    setTabs(newTabs);
    
    // If closing active tab, switch to the first available tab
    if (activeTabId === tabId) {
      setActiveTabId(newTabs[0].id);
    }
  };

  const updateTabRequestData = (tabId: string, requestData: RequestData) => {
    setTabs(prevTabs => prevTabs.map(tab => {
      if (tab.id === tabId) {
        let tabName = 'New Request';
        if (requestData.url) {
          try {
            const url = new URL(requestData.url);
            tabName = `${requestData.method} ${url.hostname}`;
          } catch {
            // If URL is incomplete, just use what's available
            tabName = requestData.url ? `${requestData.method} ${requestData.url}` : `${requestData.method} Request`;
          }
        }
        return { ...tab, requestData, name: tabName };
      }
      return tab;
    }));
  };

  const updateTabResponseData = (tabId: string, responseData: ResponseData | null) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, responseData } : tab
    ));
  };

  const setTabLoading = (tabId: string, isLoading: boolean) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, isLoading } : tab
    ));
  };

  const updateEnabledParams = (tabId: string, enabledParams: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledParams } : tab
    ));
  };

  const updateEnabledHeaders = (tabId: string, enabledHeaders: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledHeaders } : tab
    ));
  };

  const updateEnabledFormFields = (tabId: string, enabledFormFields: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledFormFields } : tab
    ));
  };

  const handleSendRequest = async (tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;

    setTabLoading(tabId, true);
    try {
      await onSendRequest(tabId, tab.requestData);
    } finally {
      setTabLoading(tabId, false);
    }
  };

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  // Function to load request from history into active tab
  const loadRequestIntoActiveTab = (request: RequestData) => {
    if (!activeTab) return;
    
    updateTabRequestData(activeTab.id, request);
    
    // Auto-enable loaded params and headers
    const newEnabledParams: Record<string, boolean> = {};
    Object.keys(request.params || {}).forEach(key => {
      newEnabledParams[key] = true;
    });
    updateEnabledParams(activeTab.id, newEnabledParams);
    
    const newEnabledHeaders: Record<string, boolean> = {};
    Object.keys(request.headers || {}).forEach(key => {
      newEnabledHeaders[key] = true;
    });
    updateEnabledHeaders(activeTab.id, newEnabledHeaders);
  };

  // Function to load both request and response from history into active tab
  const loadHistoryIntoActiveTab = (request: RequestData, response: ResponseData) => {
    if (!activeTab) return;
    
    // Load request data
    updateTabRequestData(activeTab.id, request);
    
    // Load response data
    updateTabResponseData(activeTab.id, response);
    
    // Auto-enable loaded params and headers
    const newEnabledParams: Record<string, boolean> = {};
    Object.keys(request.params || {}).forEach(key => {
      newEnabledParams[key] = true;
    });
    updateEnabledParams(activeTab.id, newEnabledParams);
    
    const newEnabledHeaders: Record<string, boolean> = {};
    Object.keys(request.headers || {}).forEach(key => {
      newEnabledHeaders[key] = true;
    });
    updateEnabledHeaders(activeTab.id, newEnabledHeaders);
  };

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    updateTabResponseData,
    loadRequestIntoActiveTab,
    loadHistoryIntoActiveTab
  }));

  return (
    <div className="flex flex-col h-full">
      {/* Tab Bar - Aligned with sidebar tabs */}
      <div className="flex items-center px-3 py-2" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px', minHeight: '40px' }}>
        <div className="flex items-center overflow-x-auto scrollbar-thin">
          {tabs.map(tab => {
            const fullTitle = tab.requestData.url 
              ? `${tab.requestData.method} ${tab.requestData.url}`
              : `${tab.requestData.method} - New Request`;
            
            return (
              <div
                key={tab.id}
                className={`flex items-center gap-2 px-4 py-2 text-sm cursor-pointer transition-all group relative ${
                  activeTabId === tab.id 
                    ? 'bg-[var(--bg-primary)] text-[var(--text-primary)]' 
                    : 'bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-secondary)]'
                }`}
                style={{
                  width: '150px',
                  borderRadius: '8px',
                  marginRight: '2px'
                }}
                onClick={() => setActiveTabId(tab.id)}
                title={fullTitle}
              >
                <span className="flex-1 truncate text-xs font-medium">
                  {tab.name}
                </span>
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-all hover:bg-[var(--bg-tertiary)] rounded-full p-0.5"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          <button
            onClick={addNewTab}
            className="flex items-center justify-center transition-all hover:bg-[var(--bg-tertiary)] rounded-full ml-1"
            style={{ 
              color: 'var(--text-muted)',
              width: '28px',
              height: '28px'
            }}
            title="New Tab"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Active Tab Content */}
      {activeTab && (
        <div 
          ref={containerRef}
          className="flex-1 flex overflow-hidden relative"
          style={{
            flexDirection: isLargeScreen ? 'row' : 'column'
          }}
        >
          {/* Request Panel */}
          <div 
            className="h-full overflow-hidden"
            style={{
              width: isLargeScreen ? `${splitPercentage}%` : '100%',
              minWidth: isLargeScreen ? '300px' : 'auto',
              maxWidth: isLargeScreen ? '80%' : '100%'
            }}
          >
            <RequestPanel
              requestData={activeTab.requestData}
              setRequestData={(data) => updateTabRequestData(activeTab.id, data)}
              onSendRequest={() => handleSendRequest(activeTab.id)}
              isLoading={activeTab.isLoading}
              enabledParams={activeTab.enabledParams}
              setEnabledParams={(data) => updateEnabledParams(activeTab.id, data)}
              enabledHeaders={activeTab.enabledHeaders}
              setEnabledHeaders={(data) => updateEnabledHeaders(activeTab.id, data)}
              enabledFormFields={activeTab.enabledFormFields}
              setEnabledFormFields={(data) => updateEnabledFormFields(activeTab.id, data)}
            />
          </div>

          {/* Resizer */}
          {isLargeScreen && (
            <div
              className="w-1 cursor-col-resize hover:w-1.5 transition-all group relative flex items-center justify-center"
              style={{
                backgroundColor: isResizing ? 'var(--primary-500)' : 'var(--border-color)',
                minWidth: '4px'
              }}
              onMouseDown={handleResizeStart}
              onTouchStart={handleResizeStart}
            >
              <div
                className="absolute inset-y-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                style={{
                  width: '20px',
                  backgroundColor: isResizing ? 'var(--primary-500)' : 'transparent'
                }}
              >
                <GripVertical 
                  className="w-4 h-4" 
                  style={{ 
                    color: isResizing ? 'var(--text-primary)' : 'var(--text-muted)',
                    opacity: isResizing ? 1 : 0.5
                  }} 
                />
              </div>
            </div>
          )}

          {/* Response Panel */}
          <div 
            className="h-full overflow-hidden"
            style={{
              width: isLargeScreen ? `${100 - splitPercentage}%` : '100%',
              minWidth: isLargeScreen ? '300px' : 'auto',
              flex: 1
            }}
          >
            <ResponsePanel
              responseData={activeTab.responseData}
              isLoading={activeTab.isLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
});

TabManager.displayName = 'TabManager';

export type { Tab };
export default TabManager;
