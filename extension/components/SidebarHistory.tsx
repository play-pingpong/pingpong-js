import React from 'react';
import { Search, Trash2, Clock, Folder } from 'lucide-react';
import { RequestData } from '../pages/App';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData } from '../utils/encryption';
import { SavedRequest, Collection } from '@pingpong/core';
import CollectionsPanel from './CollectionsPanel';
import CollectionRunnerPanel from './CollectionRunnerPanel';

interface RequestHistory {
  id: string;
  timestamp: string;
  encrypted?: boolean;
  request: RequestData;
  response: {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: string;
    size: number;
    time: number;
  };
}

interface SidebarHistoryProps {
  onLoadRequest: (request: RequestData, response: RequestHistory['response']) => void;
  isCollapsed?: boolean;
}

const SidebarHistory: React.FC<SidebarHistoryProps> = ({ onLoadRequest, isCollapsed = false }) => {
  const [history, setHistory] = React.useState<RequestHistory[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = React.useState<'history' | 'collections'>('history');
  const [runningCollection, setRunningCollection] = React.useState<Collection | null>(null);
  const [environments, setEnvironments] = React.useState<Array<{ name: string; variables: any[] }>>([]);
  const [activeEnvironment, setActiveEnvironment] = React.useState('default');
  const { currentPassphrase, isPassphraseSet } = usePassphrase();

  const getStorageAPI = () => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      return chrome.storage.local;
    }
    return null;
  };

  React.useEffect(() => {
    loadHistory();
    loadEnvironments();
    
    // Listen for storage changes
    const handleStorageChange = (changes: any) => {
      if (changes.history) {
        setHistory(changes.history.newValue || []);
      }
      if (changes.environments) {
        setEnvironments(changes.environments.newValue || []);
      }
      if (changes.activeEnvironment) {
        setActiveEnvironment(changes.activeEnvironment.newValue || 'default');
      }
    };
    
    const storageAPI = getStorageAPI();
    if (storageAPI && chrome && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(handleStorageChange);
    }

    // Periodic reload
    const intervalId = setInterval(() => {
      loadHistory();
    }, 2000);

    return () => {
      if (chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      }
      clearInterval(intervalId);
    };
  }, []);

  const loadEnvironments = async () => {
    try {
      const result = await chrome.storage.local.get(['environments', 'activeEnvironment']);
      const envs = result.environments || [];
      const activeEnv = result.activeEnvironment || 'default';
      
      if (envs.length === 0) {
        const defaultEnvs = [
          { name: 'default', variables: [] },
          { name: 'dev', variables: [] },
          { name: 'stage', variables: [] },
          { name: 'prod', variables: [] }
        ];
        await chrome.storage.local.set({ environments: defaultEnvs });
        setEnvironments(defaultEnvs);
      } else {
        setEnvironments(envs);
      }
      
      setActiveEnvironment(activeEnv);
    } catch (error) {
      console.error('Failed to load environments:', error);
    }
  };

  const loadHistory = async () => {
    try {
      const storageAPI = getStorageAPI();
      if (storageAPI) {
        const result = await new Promise<any>((resolve) => {
          storageAPI.get('history', (result) => resolve(result));
        });
        if (result.history) {
          // Decrypt encrypted history items if passphrase available
          const decryptedHistory = await Promise.all(
            result.history.map(async (item: any) => {
              if (item.encrypted && currentPassphrase) {
                try {
                  return {
                    ...item,
                    request: JSON.parse(await decryptData(item.request, currentPassphrase)),
                    response: JSON.parse(await decryptData(item.response, currentPassphrase))
                  };
                } catch (error) {
                  console.error('Failed to decrypt history item:', error);
                  return null;
                }
              } else if (item.encrypted && !currentPassphrase) {
                // Can't decrypt without passphrase
                return null;
              }
              return item;
            })
          );
          // Filter out any failed decryptions
          setHistory(decryptedHistory.filter(Boolean) as RequestHistory[]);
        }
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const deleteItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    
    try {
      const storageAPI = getStorageAPI();
      if (storageAPI) {
        await new Promise<void>((resolve) => {
          storageAPI.set({ history: updatedHistory }, () => resolve());
        });
      }
    } catch (error) {
      console.error('Failed to delete history item:', error);
    }
  };

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.request.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.request.method.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  // Group consecutive identical requests (same method + URL)
  const groupedHistory = React.useMemo(() => {
    const groups: Array<{ key: string; items: RequestHistory[]; mostRecent: RequestHistory }> = [];
    
    filteredHistory.forEach((item, index) => {
      const key = `${item.request.method}:${item.request.url}`;
      
      // Check if this item is the same as the previous group
      if (groups.length > 0) {
        const lastGroup = groups[groups.length - 1];
        const lastKey = `${lastGroup.mostRecent.request.method}:${lastGroup.mostRecent.request.url}`;
        
        if (key === lastKey) {
          // Add to existing group
          lastGroup.items.push(item);
          // Update mostRecent to the newest one
          if (new Date(item.timestamp) > new Date(lastGroup.mostRecent.timestamp)) {
            lastGroup.mostRecent = item;
          }
          return;
        }
      }
      
      // Start a new group
      groups.push({
        key: `${key}-${index}`, // Make key unique per group instance
        items: [item],
        mostRecent: item
      });
    });

    return groups;
  }, [filteredHistory]);

  const toggleGroup = (key: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const deleteGroup = async (items: RequestHistory[], e: React.MouseEvent) => {
    e.stopPropagation();
    const idsToDelete = new Set(items.map(item => item.id));
    const updatedHistory = history.filter(item => !idsToDelete.has(item.id));
    setHistory(updatedHistory);
    
    try {
      const storageAPI = getStorageAPI();
      if (storageAPI) {
        await new Promise<void>((resolve) => {
          storageAPI.set({ history: updatedHistory }, () => resolve());
        });
      }
    } catch (error) {
      console.error('Failed to delete history items:', error);
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const minutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
      return `${minutes}m ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return 'text-green-400';
      case 'POST': return 'text-blue-400';
      case 'PUT': return 'text-yellow-400';
      case 'PATCH': return 'text-orange-400';
      case 'DELETE': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusColor = (status?: number) => {
    if (!status) return 'text-gray-400';
    if (status >= 200 && status < 300) return 'text-green-400';
    if (status >= 300 && status < 400) return 'text-yellow-400';
    if (status >= 400 && status < 500) return 'text-orange-400';
    if (status >= 500) return 'text-red-400';
    return 'text-gray-400';
  };

  if (runningCollection) {
    return (
      <CollectionRunnerPanel
        collection={runningCollection}
        onLoadRequest={onLoadRequest}
        environment={environments.find(e => e.name === activeEnvironment)?.variables?.reduce((acc: any, v: any) => {
          if (v.enabled) acc[v.key] = v.value;
          return acc;
        }, {}) || {}}
        onClose={() => setRunningCollection(null)}
      />
    );
  }

  if (isCollapsed) {
    return (
      <div className="h-full flex flex-col items-center py-2" style={{ backgroundColor: 'var(--bg-secondary)', borderRightColor: 'var(--border-color)', borderRightWidth: '1px' }}>
        <button
          onClick={() => setActiveTab('history')}
          className="p-2 rounded transition-colors mb-2"
          style={{
            backgroundColor: activeTab === 'history' ? 'var(--bg-tertiary)' : 'transparent',
            color: activeTab === 'history' ? 'var(--text-primary)' : 'var(--text-muted)'
          }}
          title="History"
        >
          <Clock className="w-4 h-4" />
        </button>
        <button
          onClick={() => setActiveTab('collections')}
          className="p-2 rounded transition-colors"
          style={{
            backgroundColor: activeTab === 'collections' ? 'var(--bg-tertiary)' : 'transparent',
            color: activeTab === 'collections' ? 'var(--text-primary)' : 'var(--text-muted)'
          }}
          title="Collections"
        >
          <Folder className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-secondary)', borderRightColor: 'var(--border-color)', borderRightWidth: '1px' }}>
      {/* Tabs */}
      <div 
        className="flex items-center gap-0 px-3 py-2 border-b"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <button
          onClick={() => setActiveTab('history')}
          className="flex items-center gap-2 px-3 py-2 text-xs rounded-t transition-colors"
          style={{
            backgroundColor: activeTab === 'history' ? 'var(--bg-tertiary)' : 'transparent',
            color: activeTab === 'history' ? 'var(--text-primary)' : 'var(--text-muted)'
          }}
        >
          <Clock className="w-3 h-3" />
          History
        </button>
        <button
          onClick={() => setActiveTab('collections')}
          className="flex items-center gap-2 px-3 py-2 text-xs rounded-t transition-colors"
          style={{
            backgroundColor: activeTab === 'collections' ? 'var(--bg-tertiary)' : 'transparent',
            color: activeTab === 'collections' ? 'var(--text-primary)' : 'var(--text-muted)'
          }}
        >
          <Folder className="w-3 h-3" />
          Collections
        </button>
      </div>

      {/* Content Area */}
      {activeTab === 'collections' && (
        <CollectionsPanel
          onSelectRequest={(request, collection) => {
            // Load request into the main tab
            const headersObj: Record<string, string> = {};
            if (request.headers) {
              Object.entries(request.headers).forEach(([key, val]) => {
                headersObj[key] = Array.isArray(val) ? val[0] : val;
              });
            }
            const requestData: RequestData = {
              method: request.method,
              url: request.url,
              headers: headersObj,
              params: {},
              auth: { type: 'none' },
              body: request.body || '',
              requestSettings: {
                userAgent: 'Mozilla/5.0 (PingPong API Client)',
                followRedirects: true,
                httpVersion: '1.1',
                timeout: 30000,
                autoSaveHistory: true
              }
            };
            onLoadRequest(requestData, { status: 0, statusText: '', headers: {}, body: '', size: 0, time: 0 });
          }}
          onRunCollection={setRunningCollection}
        />
      )}

      {activeTab === 'history' && (
        <>
          {/* Header */}
          <div className="px-3 py-3" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
            <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Recent Requests</h2>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3" style={{ color: 'var(--text-tertiary)' }} />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input-field pl-7 text-xs w-full"
          />
        </div>
      </div>

      {/* History List */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        {filteredHistory.length === 0 ? (
          <div className="h-full flex items-center justify-center p-4">
            <div className="text-center max-w-xs">
              <Clock className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--text-muted)', opacity: 0.6 }} />
              {history.length === 0 ? (
                <>
                  <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    No Request History Yet
                  </p>
                  <p className="text-xs leading-relaxed mb-3" style={{ color: 'var(--text-tertiary)' }}>
                    Your API requests will appear here automatically. Get started by entering a URL and clicking Send.
                  </p>
                  <div className="text-xs p-3 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
                    <p className="mb-1">💡 <strong>Quick Start:</strong></p>
                    <p>Try: https://api.github.com/users/octocat</p>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    No Matches Found
                  </p>
                  <p className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                    No requests match "{searchTerm}". Try a different search term or clear the filter.
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div>
            {groupedHistory.map((group, groupIndex) => {
              const isExpanded = expandedGroups.has(group.key);
              const showCount = group.items.length > 1;
              
              return (
                <div key={group.key}>
                  {/* Group Header */}
                  <div
                    className={`group px-4 py-3 transition-colors cursor-pointer ${
                      selectedId === group.mostRecent.id && !isExpanded
                        ? 'bg-[var(--bg-tertiary)]' 
                        : 'hover:bg-[var(--bg-tertiary)]'
                    }`}
                    onClick={() => {
                      if (showCount) {
                        toggleGroup(group.key);
                      } else {
                        setSelectedId(group.mostRecent.id);
                        onLoadRequest(group.mostRecent.request, group.mostRecent.response);
                      }
                    }}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-medium ${getMethodColor(group.mostRecent.request.method)}`}>
                          {group.mostRecent.request.method}
                        </span>
                        <span className={`text-xs ${getStatusColor(group.mostRecent.response.status)}`}>
                          {group.mostRecent.response.status}
                        </span>
                        {showCount && (
                          <span 
                            className="text-xs px-1.5 py-0.5 rounded font-medium"
                            style={{ 
                              backgroundColor: 'var(--bg-primary)', 
                              color: 'var(--text-primary)' 
                            }}
                          >
                            ×{group.items.length}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                          {formatDate(group.mostRecent.timestamp)}
                        </span>
                        <button
                          onClick={(e) => deleteGroup(group.items, e)}
                          className="transition-colors hover:text-red-400 opacity-0 group-hover:opacity-100"
                          style={{ color: 'var(--text-tertiary)' }}
                          title={showCount ? `Delete all ${group.items.length} requests` : 'Delete request'}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="text-xs truncate mb-1" style={{ color: 'var(--text-secondary)' }}>
                      {group.mostRecent.request.url}
                    </div>
                    
                    {/* Show time and size for single requests */}
                    {!showCount && (
                      <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {group.mostRecent.response.time}ms · {(group.mostRecent.response.size / 1024).toFixed(1)}KB
                      </div>
                    )}
                  </div>

                  {/* Expanded Items */}
                  {isExpanded && showCount && (
                    <div style={{ backgroundColor: 'var(--bg-primary)' }}>
                      {group.items.map((item, itemIndex) => (
                        <div
                          key={item.id}
                          className={`group px-4 py-2 pl-8 transition-colors cursor-pointer border-l-2 ${
                            selectedId === item.id
                              ? 'bg-[var(--bg-tertiary)] border-primary-500'
                              : 'hover:bg-[var(--bg-tertiary)] border-transparent'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(item.id);
                            onLoadRequest(item.request, item.response);
                          }}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs ${getStatusColor(item.response.status)}`}>
                                {item.response.status}
                              </span>
                              <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                                {formatDate(item.timestamp)}
                              </span>
                            </div>
                            <button
                              onClick={(e) => deleteItem(item.id, e)}
                              className="transition-colors hover:text-red-400 opacity-0 group-hover:opacity-100"
                              style={{ color: 'var(--text-tertiary)' }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            {item.response.time}ms · {(item.response.size / 1024).toFixed(1)}KB
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {groupIndex < groupedHistory.length - 1 && (
                    <div style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

        </>
      )}
    </div>
  );
};

export default SidebarHistory;
