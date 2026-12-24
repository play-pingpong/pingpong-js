import React, { useState, forwardRef, useImperativeHandle, useRef, useEffect } from 'react';
import { Plus, X, GripVertical, Copy, Trash2, FileText, Pencil } from 'lucide-react';
import RequestPanel from './RequestPanel';
import ContextMenu, { ContextMenuItem } from './ContextMenu';
import ResponsePanel from './ResponsePanel';
import CollectionPropertiesPanel from './CollectionPropertiesPanel';
import CollectionRunnerPanel from './CollectionRunnerPanel';
import CollectionBrowseMode from './CollectionBrowseMode';
import UtilityToolbar from './UtilityToolbar';
import { RequestData, ResponseData } from '../pages/App';
import { Collection } from '@pingpong-js/core';
import { useAppSettingsContext } from '../contexts/AppStateContext';
import { useCollectionState } from '../contexts/CollectionContext';
import platformAPI from '../utils/platformAPI';
import { debugLog, errorLog } from '../utils/debug';

interface Tab {
  id: string;
  name: string;
  requestData: RequestData;
  responseData: ResponseData | null;
  isLoading: boolean;
  enabledParams: Record<string, boolean>;
  enabledHeaders: Record<string, boolean>;
  enabledFormFields: Record<string, boolean>;
  bodyState?: {
    bodyContentType: 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';
    formDataFields: Record<string, string>;
    xwwwFormFields: Record<string, string>;
  };
  loads?: number; // How many requests were loaded into this tab
  collectionId?: string | null;
  requestId?: string | null;
  requestName?: string; // Name of the request for editing
  originalRequestData?: RequestData; // For tracking unsaved changes
  originalRequestName?: string; // Original name for change tracking
}

interface TabManagerProps {
  onSendRequest: (tabId: string, requestData: RequestData, collectionId?: string | null, requestId?: string | null) => Promise<void>;
  onOpenHelp?: () => void;
  onOpenSettings?: () => void;
  onOpenWebsite?: () => void;
  onOpenSupport?: () => void;
}

export interface TabManagerRef {
  updateTabResponseData: (tabId: string, responseData: ResponseData | null) => void;
  loadRequestIntoActiveTab: (request: RequestData) => void;
  loadHistoryIntoActiveTab: (request: RequestData, response: ResponseData | null, collectionId?: string, requestId?: string, requestName?: string) => void;
  hasUnsavedChanges: () => boolean;
  getActiveTab: () => Tab | undefined;
}

const TabManager = forwardRef<TabManagerRef, TabManagerProps>(({ 
  onSendRequest, 
  onOpenHelp, 
  onOpenSettings, 
  onOpenWebsite, 
  onOpenSupport
}, ref) => {
  // Get state from contexts
  const { settings } = useAppSettingsContext();
  const {
    activeCollectionId,
    contextPanelMode,
    setContextPanelMode,
    isCollectionBrowseMode,
    browsingCollection,
    closeBrowseMode,
    runningCollection,
    setRunningCollection
  } = useCollectionState();
  
  // Request panel width in rem (default: 40rem = 640px)
  const [requestPanelWidth, setRequestPanelWidth] = useState<number>(40); // Default 40rem
  const [isResizing, setIsResizing] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const resizeStartX = useRef<number>(0);
  const resizeStartWidth = useRef<number>(0);

  // Load saved request panel width from storage
  useEffect(() => {
    const loadSavedWidth = async () => {
      try {
        const result = await platformAPI.storage.get('requestPanelWidth');
        if (result.requestPanelWidth !== undefined && result.requestPanelWidth >= 20 && result.requestPanelWidth <= 80) {
          setRequestPanelWidth(result.requestPanelWidth);
        }
      } catch (error) {
        console.error('Failed to load request panel width:', error);
      }
    };
    loadSavedWidth();
  }, []);

  // Save request panel width to storage (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(async () => {
      try {
        await platformAPI.storage.set({ requestPanelWidth });
      } catch (error) {
        console.error('Failed to save request panel width:', error);
      }
    }, 500); // Debounce by 500ms

    return () => clearTimeout(timeoutId);
  }, [requestPanelWidth]);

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
    const deltaX = clientX - resizeStartX.current;
    
    // Convert pixels to rem (assuming 16px = 1rem)
    const deltaRem = deltaX / 16;
    let newWidth = resizeStartWidth.current + deltaRem;
    
    // Constrain between 20rem (320px) and 80rem (1280px)
    newWidth = Math.max(20, Math.min(80, newWidth));
    
    setRequestPanelWidth(newWidth);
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
    resizeStartWidth.current = requestPanelWidth;
    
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
        requestSettings: {
          userAgent: settings.defaultUserAgent,
          followRedirects: settings.defaultFollowRedirects,
          httpVersion: settings.defaultHttpVersion,
          timeout: settings.defaultTimeout,
          autoSaveHistory: settings.autoSaveHistory
        }
      },
      responseData: null,
      isLoading: false,
      enabledParams: {},
      enabledHeaders: {},
      enabledFormFields: {},
      bodyState: {
        bodyContentType: 'none',
        formDataFields: {},
        xwwwFormFields: {}
      }
    }
  ]);
  const [activeTabId, setActiveTabId] = useState('1');
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; tabId: string } | null>(null);
  const [renameTabId, setRenameTabId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);
  const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
  const [dragOverTabId, setDragOverTabId] = useState<string | null>(null);

  // Focus input when rename modal opens
  useEffect(() => {
    if (renameTabId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [renameTabId]);

  // Load active collection when activeCollectionId changes
  useEffect(() => {
    const loadCollection = async () => {
      if (activeCollectionId) {
        try {
          const result = await platformAPI.storage.get('collections');
          const collections = result.collections || [];
          const collection = collections.find((c: Collection) => c.id === activeCollectionId);
          setActiveCollection(collection || null);
        } catch (error) {
          console.error('Failed to load collection:', error);
          setActiveCollection(null);
        }
      } else {
        setActiveCollection(null);
      }
    };
    loadCollection();
    return platformAPI.storage.onChanged((changes) => {
      if (!changes.collections) return;
      loadCollection();
      // Run what was just saved, not the copy from when the runner was opened
      setRunningCollection((running: Collection | null) => running && (changes.collections.newValue?.find((c: Collection) => c.id === running.id) ?? null));
    });
  }, [activeCollectionId]);

  const handleRunCollection = React.useCallback((collection: Collection) => {
    setRunningCollection(collection);
  }, []);

  const addNewTab = React.useCallback(() => {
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
        requestSettings: {
          userAgent: settings.defaultUserAgent,
          followRedirects: settings.defaultFollowRedirects,
          httpVersion: settings.defaultHttpVersion,
          timeout: settings.defaultTimeout,
          autoSaveHistory: settings.autoSaveHistory
        }
      },
      responseData: null,
      isLoading: false,
      enabledParams: {},
      enabledHeaders: {},
      enabledFormFields: {},
      bodyState: {
        bodyContentType: 'none',
        formDataFields: {},
        xwwwFormFields: {}
      }
    };
    setTabs(prevTabs => [...prevTabs, newTab]);
    setActiveTabId(newTab.id);
  }, [settings.defaultUserAgent, settings.defaultFollowRedirects, settings.defaultHttpVersion, settings.defaultTimeout, settings.autoSaveHistory]);

  const closeTab = React.useCallback((tabId: string) => {
    setTabs(prevTabs => {
      if (prevTabs.length === 1) return prevTabs; // Keep at least one tab
      
      const newTabs = prevTabs.filter(tab => tab.id !== tabId);
      
      // If closing active tab, switch to the first available tab
      setActiveTabId(currentActiveId => 
        currentActiveId === tabId ? newTabs[0].id : currentActiveId
      );
      
      return newTabs;
    });
  }, []);

  const duplicateTab = React.useCallback((tabId: string) => {
    setTabs(prevTabs => {
      const tabToDuplicate = prevTabs.find(t => t.id === tabId);
      if (!tabToDuplicate) return prevTabs;

      const newTab: Tab = {
        ...tabToDuplicate,
        id: Date.now().toString(),
        name: `${tabToDuplicate.name} (Copy)`,
        bodyState: tabToDuplicate.bodyState || {
          bodyContentType: 'none',
          formDataFields: {},
          xwwwFormFields: {}
        }
      };
      setActiveTabId(newTab.id);
      return [...prevTabs, newTab];
    });
  }, []);

  const renameTab = React.useCallback((tabId: string) => {
    setTabs(prevTabs => {
      const tab = prevTabs.find(t => t.id === tabId);
      if (!tab) return prevTabs;
      setRenameTabId(tabId);
      setRenameValue(tab.name);
      return prevTabs;
    });
  }, []);

  const handleRenameSubmit = React.useCallback(() => {
    if (!renameTabId || !renameValue.trim()) {
      setRenameTabId(null);
      return;
    }

    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === renameTabId ? { ...tab, name: renameValue.trim() } : tab
    ));
    setRenameTabId(null);
    setRenameValue('');
  }, [renameTabId, renameValue]);

  const handleRenameCancel = React.useCallback(() => {
    setRenameTabId(null);
    setRenameValue('');
  }, []);

  const closeOtherTabs = React.useCallback((tabId: string) => {
    const newTabs = tabs.filter(tab => tab.id === tabId);
    setTabs(newTabs);
    setActiveTabId(tabId);
  }, [tabs]);

  const closeAllTabs = React.useCallback(() => {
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
        requestSettings: {
          userAgent: settings.defaultUserAgent,
          followRedirects: settings.defaultFollowRedirects,
          httpVersion: settings.defaultHttpVersion,
          timeout: settings.defaultTimeout,
          autoSaveHistory: settings.autoSaveHistory
        }
      },
      responseData: null,
      isLoading: false,
      enabledParams: {},
      enabledHeaders: {},
      enabledFormFields: {},
      bodyState: {
        bodyContentType: 'none',
        formDataFields: {},
        xwwwFormFields: {}
      }
    };
    setTabs([newTab]);
    setActiveTabId(newTab.id);
  }, [settings.defaultUserAgent, settings.defaultFollowRedirects, settings.defaultHttpVersion, settings.defaultTimeout, settings.autoSaveHistory]);

  const copyAsCurl = React.useCallback((tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;

    const { method, url, headers, body } = tab.requestData;
    let curl = `curl -X ${method} '${url}'`;
    
    Object.entries(headers).forEach(([key, value]) => {
      curl += ` -H '${key}: ${value}'`;
    });
    
    if (body && method !== 'GET' && method !== 'HEAD') {
      curl += ` -d '${body.replace(/'/g, "'\\''")}' `;
    }
    
    navigator.clipboard.writeText(curl);
    import('react-hot-toast').then(({ default: toast }) => {
      toast.success('Copied as cURL');
    });
  }, [tabs]);

  const updateTabRequestData = React.useCallback((tabId: string, requestData: RequestData) => {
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
  }, []);

  const updateTabResponseData = React.useCallback((tabId: string, responseData: ResponseData | null) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, responseData } : tab
    ));
  }, []);

  const setTabLoading = React.useCallback((tabId: string, isLoading: boolean) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, isLoading } : tab
    ));
  }, []);

  const updateEnabledParams = React.useCallback((tabId: string, enabledParams: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledParams } : tab
    ));
  }, []);

  const updateEnabledHeaders = React.useCallback((tabId: string, enabledHeaders: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledHeaders } : tab
    ));
  }, []);

  const updateEnabledFormFields = React.useCallback((tabId: string, enabledFormFields: Record<string, boolean>) => {
    setTabs(prevTabs => prevTabs.map(tab => 
      tab.id === tabId ? { ...tab, enabledFormFields } : tab
    ));
  }, []);

  const handleSendRequest = React.useCallback(async (tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab) return;

    setTabLoading(tabId, true);
    try {
      await onSendRequest(tabId, tab.requestData, tab.collectionId, tab.requestId);
    } finally {
      setTabLoading(tabId, false);
    }
  }, [tabs, onSendRequest, setTabLoading]);

  // Check if tab has unsaved changes compared to original
  const hasUnsavedChanges = (tab: Tab): boolean => {
    if (!tab.collectionId || !tab.requestId || !tab.originalRequestData) {
      return false;
    }
    
    // Check if request data changed
    const dataChanged = JSON.stringify(tab.requestData) !== JSON.stringify(tab.originalRequestData);
    
    // Check if request name changed (if originalRequestName exists)
    const nameChanged = tab.originalRequestName !== undefined && tab.requestName !== tab.originalRequestName;
    
    return dataChanged || nameChanged;
  };

  // Save collection request changes
  const handleSaveToCollection = async (tabId: string) => {
    const tab = tabs.find(t => t.id === tabId);
    if (!tab || !tab.collectionId) return;

    // Debug logging
    debugLog('handleSaveToCollection called:', {
      tabId,
      collectionId: tab.collectionId,
      requestId: tab.requestId,
      requestName: tab.requestName,
      hasOriginalData: !!tab.originalRequestData,
      requestUrl: tab.requestData.url,
      requestMethod: tab.requestData.method
    });

    try {
      const result = await platformAPI.storage.get('collections');
      const collections = result.collections || [];
      
      debugLog('Loaded collections:', {
        totalCollections: collections.length,
        collectionIds: collections.map((c: any) => c.id)
      });
      
      const collectionIndex = collections.findIndex((c: any) => c.id === tab.collectionId);
      if (collectionIndex === -1) {
        debugLog('Collection not found:', tab.collectionId);
        return;
      }
      
      debugLog('Found collection:', {
        index: collectionIndex,
        collectionName: collections[collectionIndex].name,
        requestCount: collections[collectionIndex].requests?.length || 0
      });

      const isNewRequest = tab.requestId?.startsWith('temp_');
      
      if (isNewRequest) {
        debugLog('Creating NEW request (temp ID detected):', tab.requestId);
        
        // Create new request with permanent ID
        const newRequestId = Date.now().toString();
        const newRequest = {
          id: newRequestId,
          type: 'request',
          name: tab.requestName || (tab.requestData.url ? `${tab.requestData.method} ${tab.requestData.url}` : 'New Request'),
          method: tab.requestData.method,
          url: tab.requestData.url,
          headers: tab.requestData.headers,
          auth: tab.requestData.auth,
          body: tab.requestData.body,
          assertions: tab.requestData.assertions,
          requestSettings: tab.requestData.requestSettings
        };
        
        debugLog('New request created:', {
          oldId: tab.requestId,
          newId: newRequestId,
          name: newRequest.name,
          method: newRequest.method,
          url: newRequest.url
        });
        
        if (!collections[collectionIndex].requests) {
          collections[collectionIndex].requests = [];
        }
        collections[collectionIndex].requests.push(newRequest);
        
        // Update tab with permanent ID
        setTabs(prevTabs => prevTabs.map(t => 
          t.id === tabId ? { 
            ...t, 
            requestId: newRequestId,
            originalRequestData: { ...tab.requestData }
          } : t
        ));
      } else {
        debugLog('Updating EXISTING request:', {
          requestId: tab.requestId,
          requestName: tab.requestName,
          currentMethod: tab.requestData.method,
          currentUrl: tab.requestData.url
        });
        
        // Log collection structure for debugging
        const allItems = collections[collectionIndex].requests || [];
        debugLog('Collection structure:', {
          totalRequests: allItems.length,
          lookingFor: tab.requestId,
          firstFewItems: allItems.slice(0, 10).map((item: any) => ({
            id: item.id,
            type: item.type,
            name: item.name,
            matches: item.id === tab.requestId,
            hasSubRequests: item.type === 'folder' ? item.requests?.length || 0 : undefined
          })),
          // Check if the request exists ANYWHERE in the array
          directMatch: allItems.find((item: any) => item.id === tab.requestId),
          // Show all keys of the collection object
          collectionKeys: Object.keys(collections[collectionIndex])
        });
        
        // Update existing request
        let requestFound = false;
        const updateRequest = (items: any[], depth: number = 0): boolean => {
          // Count all item types
          const typeCounts = items.reduce((acc: any, item: any) => {
            const type = item.type || 'undefined';
            acc[type] = (acc[type] || 0) + 1;
            return acc;
          }, {});
          
          debugLog(`Searching at depth ${depth}:`, {
            itemCount: items.length,
            lookingFor: tab.requestId,
            typeCounts,
            // Show first few items regardless of type
            firstFewAnyType: items.slice(0, 5).map((i: any) => ({
              id: i.id,
              type: i.type,
              name: i.name,
              matches: i.id === tab.requestId
            }))
          });
          
          for (let i = 0; i < items.length; i++) {
            // Match by ID directly - don't check type field as it may vary (request, endpoint, etc)
            if (items[i].id === tab.requestId) {
              debugLog('Found request to update:', {
                depth,
                index: i,
                itemType: items[i].type,
                oldName: items[i].name,
                oldUrl: items[i].url,
                newName: tab.requestName || items[i].name,
                newUrl: tab.requestData.url
              });
              items[i] = {
                ...items[i],
                name: tab.requestName || items[i].name,
                method: tab.requestData.method,
                url: tab.requestData.url,
                headers: tab.requestData.headers,
                auth: tab.requestData.auth,
                body: tab.requestData.body,
                assertions: tab.requestData.assertions,
                requestSettings: tab.requestData.requestSettings
              };
              requestFound = true;
              return true;
            }
            // Check folders for nested requests
            if (items[i].type === 'folder' && items[i].requests) {
              debugLog(`Entering folder: ${items[i].name}`, {
                folderRequestCount: items[i].requests.length
              });
              if (updateRequest(items[i].requests, depth + 1)) {
                requestFound = true;
                return true;
              }
            }
          }
          return false;
        };

        updateRequest(collections[collectionIndex].requests || []) || updateRequest(collections[collectionIndex].folders || []);
        if (!requestFound) throw new Error('The request is no longer in this collection');
        
        debugLog('Request update result:', {
          requestFound,
          requestId: tab.requestId
        });
        
        // Update originalRequestData to reflect saved state
        setTabs(prevTabs => prevTabs.map(t => 
          t.id === tabId ? { 
            ...t, 
            originalRequestData: { ...tab.requestData },
            originalRequestName: tab.requestName
          } : t
        ));
      }
      
      debugLog('Saving collections to storage:', {
        totalCollections: collections.length,
        modifiedCollectionIndex: collectionIndex,
        requestCount: collections[collectionIndex].requests?.length || 0
      });
      
      await platformAPI.storage.set({ collections });
      
      debugLog('Collections saved successfully');
      
      // Show success toast
      import('react-hot-toast').then(({ default: toast }) => {
        toast.success(isNewRequest ? 'Request created in collection' : 'Request saved to collection');
      });
    } catch (error) {
      errorLog('Failed to save request to collection:', error);
      debugLog('Error details:', {
        tabId,
        collectionId: tab.collectionId,
        requestId: tab.requestId,
        error
      });
      import('react-hot-toast').then(({ default: toast }) => {
        toast.error('Failed to save request');
      });
    }
  };

  const activeTab = tabs.find(tab => tab.id === activeTabId);

  // Handle tab drag and drop
  const handleTabDragStart = (e: React.DragEvent, tabId: string) => {
    setDraggedTabId(tabId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', tabId);
  };

  const handleTabDragOver = (e: React.DragEvent, tabId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (draggedTabId !== tabId) {
      setDragOverTabId(tabId);
    }
  };

  const handleTabDragLeave = () => {
    setDragOverTabId(null);
  };

  const handleTabDrop = (e: React.DragEvent, targetTabId: string) => {
    e.preventDefault();
    if (!draggedTabId || draggedTabId === targetTabId) {
      setDraggedTabId(null);
      setDragOverTabId(null);
      return;
    }

    const draggedIndex = tabs.findIndex(t => t.id === draggedTabId);
    const targetIndex = tabs.findIndex(t => t.id === targetTabId);

    if (draggedIndex === -1 || targetIndex === -1) return;

    const newTabs = [...tabs];
    const [draggedTab] = newTabs.splice(draggedIndex, 1);
    newTabs.splice(targetIndex, 0, draggedTab);

    setTabs(newTabs);
    setDraggedTabId(null);
    setDragOverTabId(null);
  };

  const handleTabDragEnd = () => {
    setDraggedTabId(null);
    setDragOverTabId(null);
  };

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
  const loadHistoryIntoActiveTab = (request: RequestData, response: ResponseData | null, collectionId?: string, requestId?: string, requestName?: string) => {
    if (!activeTab) return;
    
    // Debug logging
    debugLog('loadHistoryIntoActiveTab called:', {
      collectionId,
      requestId,
      requestName,
      hasRequest: !!request,
      requestUrl: request.url,
      requestMethod: request.method,
      isCollectionRequest: !!(collectionId && requestId),
      willSetOriginalData: !!(collectionId && requestId)
    });
    
    // Update tab with collection context and set original data for change tracking
    setTabs(prevTabs => prevTabs.map(t => 
      t.id === activeTab.id 
        ? { 
            ...t, 
            loads: (t.loads ?? 0) + 1,
            bodyState: undefined,
            enabledFormFields: {},
            collectionId, 
            requestId, 
            requestName,
            // Set originalRequestData to enable change tracking for existing collection requests
            originalRequestData: collectionId && requestId ? { ...request } : undefined,
            originalRequestName: collectionId && requestId ? requestName : undefined
          }
        : t
    ));
    
    // Load request data
    updateTabRequestData(activeTab.id, request);
    
    // Load response data (can be null if no response available)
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

  // Memoize callbacks for active tab to prevent re-renders
  const activeTabCallbacks = React.useMemo(() => {
    if (!activeTab) return null;
    
    return {
      setRequestData: (data: RequestData) => updateTabRequestData(activeTab.id, data),
      onSendRequest: () => handleSendRequest(activeTab.id),
      setEnabledParams: (data: Record<string, boolean>) => updateEnabledParams(activeTab.id, data),
      setEnabledHeaders: (data: Record<string, boolean>) => updateEnabledHeaders(activeTab.id, data),
      setEnabledFormFields: (data: Record<string, boolean>) => updateEnabledFormFields(activeTab.id, data),
      onBodyStateChange: (bodyState: any) => {
        setTabs(prevTabs => prevTabs.map(tab => 
          tab.id === activeTab.id ? { ...tab, bodyState } : tab
        ));
      },
      onRequestNameChange: (name: string) => {
        setTabs(prevTabs => prevTabs.map(tab => 
          tab.id === activeTab.id ? { ...tab, requestName: name } : tab
        ));
      },
      onSaveToCollection: () => handleSaveToCollection(activeTab.id),
      onSwitchToCollection: () => setContextPanelMode('collection')
    };
  }, [activeTab?.id, updateTabRequestData, handleSendRequest, updateEnabledParams, updateEnabledHeaders, updateEnabledFormFields, handleSaveToCollection, setContextPanelMode]);

  // Expose methods via ref
  useImperativeHandle(ref, () => ({
    updateTabResponseData,
    loadRequestIntoActiveTab,
    loadHistoryIntoActiveTab,
    hasUnsavedChanges: () => {
      const activeTab = tabs.find(t => t.id === activeTabId);
      return activeTab ? hasUnsavedChanges(activeTab) : false;
    },
    getActiveTab: () => {
      return tabs.find(t => t.id === activeTabId);
    }
  }));

  return (
    <div className="flex flex-col h-full">
      {/* Tab Bar - Enhanced VS Code style */}
      <div 
        className="flex items-center px-2 select-none" 
        style={{ 
          backgroundColor: 'var(--bg-secondary)', 
          borderBottomColor: 'var(--border-color)', 
          borderBottomWidth: '1px', 
          height: '40px',
          boxShadow: '0 1px 0 rgba(0, 0, 0, 0.05)'
        }}
      >
        <div className="flex items-center gap-0.5 overflow-x-auto scrollbar-thin">
          {tabs.map(tab => {
            const fullTitle = tab.requestData.url 
              ? `${tab.requestData.method} ${tab.requestData.url}`
              : `${tab.requestData.method} - New Request`;
            const tabHasUnsavedChanges = hasUnsavedChanges(tab);
            const isActive = activeTabId === tab.id;
            
            const isDragging = draggedTabId === tab.id;
            const isDragOver = dragOverTabId === tab.id;
            
            return (
              <div
                key={tab.id}
                draggable={true}
                onDragStart={(e) => handleTabDragStart(e, tab.id)}
                onDragOver={(e) => handleTabDragOver(e, tab.id)}
                onDragLeave={handleTabDragLeave}
                onDrop={(e) => handleTabDrop(e, tab.id)}
                onDragEnd={handleTabDragEnd}
                className="flex items-center gap-2 cursor-pointer group relative transition-all duration-150"
                style={{
                  width: '180px',
                  height: '32px',
                  padding: '0 12px',
                  borderRadius: '6px 6px 0 0',
                  backgroundColor: isActive ? 'var(--bg-primary)' : 'transparent',
                  color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
                  border: isActive ? '1px solid var(--border-color)' : '1px solid transparent',
                  borderBottom: isActive ? '1px solid var(--bg-primary)' : '1px solid transparent',
                  marginBottom: '-1px',
                  boxShadow: isActive ? '0 -2px 4px rgba(0, 0, 0, 0.05)' : 'none',
                  opacity: isDragging ? 0.5 : 1,
                  borderLeft: isDragOver ? '2px solid #60a5fa' : undefined,
                  transform: isDragging ? 'scale(0.95)' : 'scale(1)',
                }}
                onClick={() => setActiveTabId(tab.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ x: e.clientX, y: e.clientY, tabId: tab.id });
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.color = 'var(--text-muted)';
                  }
                }}
                title={fullTitle}
              >
                {/* Unsaved changes indicator - positioned better */}
                {tabHasUnsavedChanges && (
                  <div 
                    className="w-2 h-2 rounded-full flex-shrink-0" 
                    style={{ 
                      backgroundColor: '#f59e0b',
                      boxShadow: '0 0 4px rgba(245, 158, 11, 0.4)'
                    }}
                    title="Unsaved changes"
                  />
                )}
                
                <span className="flex-1 truncate text-xs font-medium">
                  {tab.name}
                </span>
                
                {/* Close button - always visible on active tab, hover on others */}
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeTab(tab.id);
                    }}
                    className={`rounded p-1 transition-all duration-150 ${
                      isActive ? 'opacity-60 hover:opacity-100' : 'opacity-0 group-hover:opacity-60 group-hover:hover:opacity-100'
                    }`}
                    style={{ 
                      color: 'var(--text-tertiary)',
                    }}
                    onMouseEnter={(e) => { 
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; 
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={(e) => { 
                      e.currentTarget.style.backgroundColor = 'transparent'; 
                      e.currentTarget.style.color = 'var(--text-tertiary)';
                    }}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
          
          {/* New tab button */}
          <button
            onClick={addNewTab}
            className="flex items-center justify-center rounded transition-all duration-150"
            style={{ 
              color: 'var(--text-muted)',
              width: '28px',
              height: '28px',
              marginLeft: '4px'
            }}
            onMouseEnter={(e) => { 
              e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)'; 
              e.currentTarget.style.color = 'var(--text-primary)'; 
            }}
            onMouseLeave={(e) => { 
              e.currentTarget.style.backgroundColor = 'transparent'; 
              e.currentTarget.style.color = 'var(--text-muted)'; 
            }}
            title="New Tab (⌘T)"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Context Menu */}
      {contextMenu && (() => {
        const tab = tabs.find(t => t.id === contextMenu.tabId);
        const menuItems: ContextMenuItem[] = [
          {
            id: 'rename',
            label: 'Rename Tab',
            icon: <Pencil className="w-4 h-4" />,
            action: () => renameTab(contextMenu.tabId)
          },
          {
            id: 'separator-rename',
            label: '',
            separator: true,
            action: () => {}
          },
          {
            id: 'duplicate',
            label: 'Duplicate Tab',
            icon: <Copy className="w-4 h-4" />,
            action: () => duplicateTab(contextMenu.tabId)
          },
          {
            id: 'copy-curl',
            label: 'Copy as cURL',
            icon: <FileText className="w-4 h-4" />,
            action: () => copyAsCurl(contextMenu.tabId)
          },
          {
            id: 'separator-1',
            label: '',
            separator: true,
            action: () => {}
          },
          {
            id: 'close',
            label: 'Close Tab',
            icon: <X className="w-4 h-4" />,
            disabled: tabs.length === 1,
            action: () => closeTab(contextMenu.tabId)
          },
          {
            id: 'close-others',
            label: 'Close Other Tabs',
            disabled: tabs.length === 1,
            action: () => closeOtherTabs(contextMenu.tabId)
          },
          {
            id: 'close-all',
            label: 'Close All Tabs',
            icon: <Trash2 className="w-4 h-4" />,
            danger: true,
            action: () => closeAllTabs()
          }
        ];

        return (
          <ContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            items={menuItems}
            onClose={() => setContextMenu(null)}
          />
        );
      })()}

      {/* Rename Tab Modal */}
      {renameTabId && (() => {
        const tab = tabs.find(t => t.id === renameTabId);
        if (!tab) return null;

        return (
          <>
            <div 
              className="fixed inset-0 z-40"
              onClick={handleRenameCancel}
              style={{ backgroundColor: 'rgba(0, 0, 0, 0.3)' }}
            />
            <div
              className="fixed z-50 rounded-md shadow-2xl"
              style={{
                left: '50%',
                top: '50%',
                transform: 'translate(-50%, -50%)',
                minWidth: '300px',
                backgroundColor: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.4)',
                padding: '20px'
              }}
            >
              <h3 className="text-lg font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>
                Rename Tab
              </h3>
              <input
                ref={renameInputRef}
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleRenameSubmit();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    handleRenameCancel();
                  }
                }}
                className="w-full px-3 py-2 rounded text-sm"
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-color)',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.select()}
              />
              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={handleRenameCancel}
                  className="px-4 py-2 rounded text-sm transition-colors"
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-color)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }}
                >
                  Cancel
                </button>
                <button
                  onClick={handleRenameSubmit}
                  disabled={!renameValue.trim()}
                  className="px-4 py-2 rounded text-sm transition-colors"
                  style={{
                    backgroundColor: renameValue.trim() ? '#60a5fa' : 'var(--bg-tertiary)',
                    color: renameValue.trim() ? '#ffffff' : 'var(--text-muted)',
                    border: 'none',
                    cursor: renameValue.trim() ? 'pointer' : 'not-allowed',
                    opacity: renameValue.trim() ? 1 : 0.5
                  }}
                  onMouseEnter={(e) => {
                    if (renameValue.trim()) {
                      e.currentTarget.style.backgroundColor = '#3b82f6';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (renameValue.trim()) {
                      e.currentTarget.style.backgroundColor = '#60a5fa';
                    }
                  }}
                >
                  Rename
                </button>
              </div>
            </div>
          </>
        );
      })()}

      {/* Active Tab Content */}
      {activeTab && (
        <div 
          ref={containerRef}
          className="flex-1 flex overflow-hidden relative"
          style={{
            flexDirection: isLargeScreen ? 'row' : 'column'
          }}
        >
          {/* Request Panel - Main Builder (Depth 1) - Resizable */}
          <div 
            className="h-full overflow-hidden panel-depth-1 flex-shrink-0"
            style={{
              width: isLargeScreen ? `${requestPanelWidth}rem` : '100%',
              minWidth: isLargeScreen ? '20rem' : 'auto',
              maxWidth: isLargeScreen ? '80rem' : '100%',
            }}
          >
            {activeTabCallbacks && (
              <RequestPanel
                requestData={activeTab.requestData}
                setRequestData={activeTabCallbacks.setRequestData}
                onSendRequest={activeTabCallbacks.onSendRequest}
                isLoading={activeTab.isLoading}
                enabledParams={activeTab.enabledParams}
                setEnabledParams={activeTabCallbacks.setEnabledParams}
                enabledHeaders={activeTab.enabledHeaders}
                setEnabledHeaders={activeTabCallbacks.setEnabledHeaders}
                enabledFormFields={activeTab.enabledFormFields}
                setEnabledFormFields={activeTabCallbacks.setEnabledFormFields}
                onBodyStateChange={activeTabCallbacks.onBodyStateChange}
                collectionId={activeTab.collectionId}
                requestId={activeTab.requestId}
                loadKey={`${activeTab.id}:${activeTab.loads ?? 0}`}
                bodyState={activeTab.bodyState}
                requestName={activeTab.requestName}
                onRequestNameChange={activeTabCallbacks.onRequestNameChange}
                onSaveToCollection={activeTabCallbacks.onSaveToCollection}
                hasUnsavedChanges={hasUnsavedChanges(activeTab)}
              />
            )}
          </div>

          {/* VS Code-style Resizer */}
          {isLargeScreen && (
            <div
              className="cursor-col-resize group relative flex items-center justify-center select-none"
              style={{
                width: '2px',
                minWidth: '2px',
                backgroundColor: 'transparent',
                position: 'relative'
              }}
              onMouseDown={handleResizeStart}
              onTouchStart={handleResizeStart}
            >
              {/* Inner highlight line */}
              <div
                className="absolute inset-y-0 left-1/2 transform -translate-x-1/2"
                style={{
                  width: '1px',
                  backgroundColor: isResizing ? '#60a5fa' : 'var(--border-color)',
                  transition: isResizing ? 'none' : 'all 0.15s ease-out',
                  boxShadow: isResizing ? '0 0 4px rgba(96, 165, 250, 0.5)' : 'none'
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
          )}

          {/* Context-Aware Right Panel Container with Utility Toolbar - Flex to fill remaining space */}
          <div 
            className="h-full flex overflow-hidden panel-depth-2 flex-1"
            style={{
              minWidth: isLargeScreen ? '300px' : 'auto',
            }}
          >
            {/* Context-Aware Panel - Shows Runner, Collection Properties, or Response based on state */}
            <div 
              className="h-full overflow-hidden flex-1"
              style={{ position: 'relative', zIndex: 1 }}
            >
              {runningCollection ? (
                <CollectionRunnerPanel
                  key={runningCollection.id}
                  collection={runningCollection}
                  onClose={() => setRunningCollection(null)}
                  onLoadRequest={loadHistoryIntoActiveTab}
                />
              ) : contextPanelMode === 'collection' && activeCollection ? (
                <CollectionPropertiesPanel
                  key={activeCollection.id}
                  collection={activeCollection}
                  onRunCollection={handleRunCollection}
                />
              ) : activeTabCallbacks ? (
                <ResponsePanel
                  responseData={activeTab.responseData}
                  isLoading={activeTab.isLoading}
                  showCollectionTab={!!activeCollection}
                  onSwitchToCollection={activeTabCallbacks.onSwitchToCollection}
                />
              ) : null}
            </div>

            {/* Right Utility Toolbar - Fixed width, always visible */}
            {!isCollectionBrowseMode && (
              <div style={{ position: 'relative', zIndex: 100, flexShrink: 0 }}>
                <UtilityToolbar
                  requestData={activeTab.requestData}
                  responseData={activeTab.responseData}
                  onOpenHelp={onOpenHelp}
                  onOpenSettings={onOpenSettings}
                  onOpenWebsite={onOpenWebsite}
                  onOpenSupport={onOpenSupport}
                  bodyContentType={activeTab.bodyState?.bodyContentType || 'none'}
                  formDataFields={activeTab.bodyState?.formDataFields || {}}
                  xwwwFormFields={activeTab.bodyState?.xwwwFormFields || {}}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

TabManager.displayName = 'TabManager';

export type { Tab };
export default TabManager;
