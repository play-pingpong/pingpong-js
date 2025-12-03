import React from 'react';
import { Search, Trash2, Clock, Folder, Copy, FileText, Download, Globe, Layers } from 'lucide-react';
import { RequestData } from '../pages/App';
import ContextMenu, { ContextMenuItem } from './ContextMenu';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData } from '../utils/encryption';
import { SavedRequest, Collection } from '@pingpong/core';
import CollectionsPanel from './CollectionsPanel';
import CollectionRunnerPanel from './CollectionRunnerPanel';
import platformAPI from '../utils/platformAPI';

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
  activeEnvironment?: string;
  environments?: Array<{ name: string; variables: any[] }>;
  onEnvironmentSwitch?: (envName: string) => void;
  onOpenEnvironmentManager?: () => void;
}

const SidebarHistory: React.FC<SidebarHistoryProps> = ({ 
  onLoadRequest,
  activeEnvironment: propActiveEnvironment,
  environments: propEnvironments,
  onEnvironmentSwitch,
  onOpenEnvironmentManager
}) => {
  const [history, setHistory] = React.useState<RequestHistory[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = React.useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = React.useState<'history' | 'collections'>('history');
  const [runningCollection, setRunningCollection] = React.useState<Collection | null>(null);
  const [environments, setEnvironments] = React.useState<Array<{ name: string; variables: any[] }>>([]);
  const [activeEnvironment, setActiveEnvironment] = React.useState('default');
  const [showEnvDropdown, setShowEnvDropdown] = React.useState(false);
  const { currentPassphrase, isPassphraseSet } = usePassphrase();
  const [contextMenu, setContextMenu] = React.useState<{ x: number; y: number; item: RequestHistory } | null>(null);

  React.useEffect(() => {
    loadHistory();
    if (!propEnvironments) {
      loadEnvironments();
    } else {
      setEnvironments(propEnvironments);
    }
    if (propActiveEnvironment) {
      setActiveEnvironment(propActiveEnvironment);
    }
    
    // Listen for storage changes
    const handleStorageChange = (changes: Record<string, { oldValue?: any; newValue?: any }>) => {
      if (changes.history) {
        setHistory(changes.history.newValue || []);
      }
      if (changes.environments && !propEnvironments) {
        setEnvironments(changes.environments.newValue || []);
      }
      if (changes.activeEnvironment && !propActiveEnvironment) {
        setActiveEnvironment(changes.activeEnvironment.newValue || 'default');
      }
    };
    
    const removeListener = platformAPI.storage.onChanged(handleStorageChange);

    // Periodic reload
    const intervalId = setInterval(() => {
      loadHistory();
    }, 2000);

    return () => {
      removeListener();
      clearInterval(intervalId);
    };
  }, [propEnvironments, propActiveEnvironment]);

  const handleEnvironmentSwitch = async (envName: string) => {
    setActiveEnvironment(envName);
    try {
      await platformAPI.storage.set({ activeEnvironment: envName });
    } catch (error) {
      console.error('Failed to save active environment:', error);
    }
  };

  const loadEnvironments = async () => {
    try {
      const result = await platformAPI.storage.get(['environments', 'activeEnvironment']);
      const envs = result.environments || [];
      const activeEnv = result.activeEnvironment || 'default';
      
      if (envs.length === 0) {
        const defaultEnvs = [
          { name: 'default', variables: [] },
          { name: 'dev', variables: [] },
          { name: 'stage', variables: [] },
          { name: 'prod', variables: [] }
        ];
        await platformAPI.storage.set({ environments: defaultEnvs });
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
      const result = await platformAPI.storage.get('history');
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
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const deleteItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    
    try {
      await platformAPI.storage.set({ history: updatedHistory });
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

  const copyAsCurl = (item: RequestHistory) => {
    const { method, url, headers, body } = item.request;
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
  };

  const copyUrl = (item: RequestHistory) => {
    navigator.clipboard.writeText(item.request.url);
    import('react-hot-toast').then(({ default: toast }) => {
      toast.success('URL copied');
    });
  };

  const exportAsJson = (item: RequestHistory) => {
    const json = JSON.stringify({ request: item.request, response: item.response }, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `request-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    import('react-hot-toast').then(({ default: toast }) => {
      toast.success('Exported as JSON');
    });
  };

  const deleteGroup = async (items: RequestHistory[], e: React.MouseEvent) => {
    e.stopPropagation();
    const idsToDelete = new Set(items.map(item => item.id));
    const updatedHistory = history.filter(item => !idsToDelete.has(item.id));
    setHistory(updatedHistory);
    
    try {
      await platformAPI.storage.set({ history: updatedHistory });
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
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setContextMenu({ x: e.clientX, y: e.clientY, item: group.mostRecent });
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
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setContextMenu({ x: e.clientX, y: e.clientY, item });
                          }}
                        >
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-medium ${getMethodColor(item.request.method)}`}>
                                {item.request.method}
                              </span>
                              <span className={`text-xs ${getStatusColor(item.response.status)}`}>
                                {item.response.status}
                              </span>
                            </div>
                            <span className="text-xs" style={{ color: 'var(--text-tertiary)' }}>
                              {formatDate(item.timestamp)}
                            </span>
                          </div>
                          <div className="text-xs truncate mb-1" style={{ color: 'var(--text-secondary)' }}>
                            {item.request.url}
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {item.response.time}ms · {(item.response.size / 1024).toFixed(1)}KB
                            </div>
                            <button
                              onClick={(e) => deleteItem(item.id, e)}
                              className="transition-colors hover:text-red-400 opacity-0 group-hover:opacity-100 flex-shrink-0"
                              style={{ color: 'var(--text-tertiary)' }}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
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
      
      {/* Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          items={[
            {
              id: 'load',
              label: 'Load in Current Tab',
              icon: <FileText className="w-4 h-4" />,
              action: () => {
                onLoadRequest(contextMenu.item.request, contextMenu.item.response);
              }
            },
            {
              id: 'copy-url',
              label: 'Copy URL',
              icon: <Copy className="w-4 h-4" />,
              action: () => copyUrl(contextMenu.item)
            },
            {
              id: 'copy-curl',
              label: 'Copy as cURL',
              icon: <FileText className="w-4 h-4" />,
              action: () => copyAsCurl(contextMenu.item)
            },
            {
              id: 'export',
              label: 'Export as JSON',
              icon: <Download className="w-4 h-4" />,
              action: () => exportAsJson(contextMenu.item)
            },
            {
              id: 'separator-1',
              label: '',
              separator: true,
              action: () => {}
            },
            {
              id: 'delete',
              label: 'Delete from History',
              icon: <Trash2 className="w-4 h-4" />,
              danger: true,
              action: async () => {
                try {
                  const result = await platformAPI.storage.get('history');
                  const history = result.history || [];
                  const updatedHistory = history.filter((h: any) => h.id !== contextMenu.item.id);
                  await platformAPI.storage.set({ history: updatedHistory });
                  import('react-hot-toast').then(({ default: toast }) => {
                    toast.success('Deleted from history');
                  });
                } catch (error) {
                  console.error('Failed to delete item:', error);
                }
              }
            }
          ]}
          onClose={() => setContextMenu(null)}
        />
      )}

      {/* Environment Selector - Bottom of Sidebar */}
      <div 
        className="border-t flex-shrink-0"
        style={{ 
          borderTopColor: 'var(--border-color)',
          borderTopWidth: '1px',
          padding: '8px',
          backgroundColor: 'var(--bg-secondary)'
        }}
      >
        <div className="relative">
          <button
            onClick={() => setShowEnvDropdown(!showEnvDropdown)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded transition-colors"
            style={{
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              fontSize: '12px',
              border: '1px solid transparent'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              e.currentTarget.style.borderColor = 'var(--border-color)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              e.currentTarget.style.borderColor = 'transparent';
            }}
            title="Switch Environment (⌘E)"
          >
            <Globe className="w-4 h-4" style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>Environment:</span>
            <span className="flex-1 text-left capitalize font-medium" style={{ color: 'var(--text-primary)' }}>
              {(propActiveEnvironment || activeEnvironment).charAt(0).toUpperCase() + (propActiveEnvironment || activeEnvironment).slice(1)}
            </span>
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20" style={{ color: 'var(--text-muted)' }}>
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
                className="absolute bottom-full left-0 mb-1 w-full rounded-md shadow-lg z-50"
                style={{ 
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  maxHeight: '200px',
                  overflowY: 'auto'
                }}
              >
                <div className="py-1">
                  {(propEnvironments || environments).map((env) => (
                    <button
                      key={env.name}
                      onClick={() => {
                        const envName = env.name;
                        if (onEnvironmentSwitch) {
                          onEnvironmentSwitch(envName);
                        } else {
                          handleEnvironmentSwitch(envName);
                        }
                        setShowEnvDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between"
                      style={{ 
                        color: env.name === (propActiveEnvironment || activeEnvironment) ? 'var(--text-primary)' : 'var(--text-secondary)',
                        backgroundColor: env.name === (propActiveEnvironment || activeEnvironment) ? 'var(--bg-tertiary)' : 'transparent'
                      }}
                      onMouseEnter={(e) => {
                        if (env.name !== (propActiveEnvironment || activeEnvironment)) {
                          e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (env.name !== (propActiveEnvironment || activeEnvironment)) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }
                      }}
                    >
                      <span className="capitalize">{env.name}</span>
                      {env.name === (propActiveEnvironment || activeEnvironment) && (
                        <span style={{ color: '#60a5fa' }}>✓</span>
                      )}
                    </button>
                  ))}
                  <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />
                  <button
                    onClick={() => {
                      setShowEnvDropdown(false);
                      if (onOpenEnvironmentManager) {
                        onOpenEnvironmentManager();
                      }
                    }}
                    className="w-full text-left px-3 py-2 text-xs transition-colors flex items-center gap-1"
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
                    <span>Manage Variables</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default SidebarHistory;
