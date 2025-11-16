import React from 'react';
import { Search, Trash2, Calendar, Clock, ExternalLink, Copy, Check } from 'lucide-react';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData } from '../utils/encryption';

interface RequestHistory {
  id: string;
  timestamp: string;
  encrypted?: boolean;
  request: {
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
  };
  response: {
    status: number;
    statusText: string;
    headers: Record<string, string>;
    body: string;
    size: number;
    time: number;
  };
}

interface HistoryPanelProps {
  onLoadRequest: (request: {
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
  }) => void;
}

declare const browser: any;

const HistoryPanel: React.FC<HistoryPanelProps> = ({ onLoadRequest }) => {
  const [history, setHistory] = React.useState<RequestHistory[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterMethod, setFilterMethod] = React.useState<string>('all');
  const [selectedHistory, setSelectedHistory] = React.useState<RequestHistory | null>(null);
  const [copiedText, setCopiedText] = React.useState<string>('');
  const { currentPassphrase, isPassphraseSet } = usePassphrase();

  const getStorageAPI = () => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      return chrome.storage.local;
    }
    return null;
  };

  React.useEffect(() => {
    loadHistory();
    
    // Listen for storage changes to sync across tabs
    const handleStorageChange = (changes: any) => {
      if (changes.history) {
        setHistory(changes.history.newValue || []);
      }
    };
    
    const storageAPI = getStorageAPI();
    if (storageAPI && chrome && chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener(handleStorageChange);
    }

    // Add visibility change listener to reload history when tab becomes visible
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        loadHistory();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Add focus listener as additional fallback
    const handleFocus = () => {
      loadHistory();
    };
    window.addEventListener('focus', handleFocus);

    // Periodic reload as fallback (every 2 seconds)
    const intervalId = setInterval(() => {
      loadHistory();
    }, 2000);

    return () => {
      if (chrome.storage && chrome.storage.onChanged) {
        chrome.storage.onChanged.removeListener(handleStorageChange);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      clearInterval(intervalId);
    };
  }, []);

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
          setHistory(decryptedHistory.filter(Boolean));
        }
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const deleteItem = async (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    
    // Clear selection if deleted item was selected
    if (selectedHistory?.id === id) {
      setSelectedHistory(null);
    }
    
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
    const matchesMethod = filterMethod === 'all' || item.request.method === filterMethod;
    return matchesSearch && matchesMethod;
  });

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

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedText(type);
      setTimeout(() => setCopiedText(''), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const [showReqRaw, setShowReqRaw] = React.useState(false);
  const [showResRaw, setShowResRaw] = React.useState(false);
  return (
    <div className="h-full flex transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Left Panel - History List */}
      <div className="w-1/2 flex flex-col overflow-hidden" style={{ borderRightColor: 'var(--border-color)', borderRightWidth: '1px' }}>
        {/* Search and Filter */}
        <div className="px-4 py-4" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
          <div className="flex gap-3">
            <div className="custom-select w-40">
              <select
                value={filterMethod}
                onChange={(e) => setFilterMethod(e.target.value)}
                className="text-sm"
              >
                <option value="all">All Methods</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-tertiary)' }} />
              <input
                type="text"
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 text-sm"
              />
            </div>
          </div>
        </div>

        {/* History List */}
        <div className="flex-1 overflow-auto scrollbar-thin">
          {filteredHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center pt-8">
              <div className="text-center">
                <Clock className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
                <p style={{ color: 'var(--text-tertiary)' }}>
                  {history.length === 0 ? 'No requests in history' : 'No matching requests'}
                </p>
                <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                  {history.length === 0 ? 'Make some API requests to see them here' : 'Try adjusting your search or filter'}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3">
              <div className="space-y-2">
                {filteredHistory.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-lg p-3 transition-colors cursor-pointer ${
                      selectedHistory?.id === item.id ? 'border-primary-400 border-2' : ''
                    }`}
                    style={{ 
                      backgroundColor: 'var(--bg-secondary)',
                      border: selectedHistory?.id === item.id ? undefined : '1px solid var(--border-color)'
                    }}
                    onClick={() => setSelectedHistory(item)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-medium ${getMethodColor(item.request.method)}`}>
                          {item.request.method}
                        </span>
                        <span className={`text-sm ${getStatusColor(item.response.status)}`}>
                          {item.response.status}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-tertiary)' }}>
                          <Calendar className="w-3 h-3" />
                          {formatDate(item.timestamp)}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteItem(item.id);
                          }}
                          className="transition-colors hover:text-red-400"
                          style={{ color: 'var(--text-tertiary)' }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      <ExternalLink className="w-3 h-3" style={{ color: 'var(--text-muted)' }} />
                      <span className="truncate">{item.request.url}</span>
                    </div>
                    
                    {item.request.body && (
                      <div className="mt-2 text-xs rounded p-2 max-h-12 overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
                        <span className="line-clamp-1">{item.request.body}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

  {/* Right Panel - Details */}
  <div className="w-1/2 flex flex-col overflow-hidden">
        {selectedHistory ? (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="px-4 py-4" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className={`text-lg font-medium ${getMethodColor(selectedHistory.request.method)}`}>
                    {selectedHistory.request.method}
                  </span>
                  <span className={`text-lg ${getStatusColor(selectedHistory.response.status)}`}>
                    {selectedHistory.response.status} {selectedHistory.response.statusText}
                  </span>
                </div>
                <button
                  onClick={() => onLoadRequest(selectedHistory.request)}
                  className="btn-secondary px-3 py-1 text-sm"
                >
                  Load Request
                </button>
              </div>
              <div className="text-sm break-all" style={{ color: 'var(--text-secondary)' }}>{selectedHistory.request.url}</div>
              <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                {formatDate(selectedHistory.timestamp)} • {selectedHistory.response.time}ms • {selectedHistory.response.size} bytes
              </div>
            </div>

            {/* Details */}
            <div className="flex-1 overflow-auto p-4 space-y-4 scrollbar-thin">
              {/* Request Details */}
              <div>
                <h3 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Request</h3>
                
                {/* Parameters */}
                {Object.keys(selectedHistory.request.params).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>Parameters</h4>
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.request.params, null, 2), 'params')}
                        className="text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {copiedText === 'params' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="rounded p-2 text-xs" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      {Object.entries(selectedHistory.request.params).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-blue-400 mr-2">{key}:</span>
                          <span className="text-green-400">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Headers */}
                {Object.keys(selectedHistory.request.headers).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>Headers</h4>
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.request.headers, null, 2), 'headers')}
                        className="text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {copiedText === 'headers' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="rounded p-2 text-xs" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      {Object.entries(selectedHistory.request.headers).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-blue-400 mr-2">{key}:</span>
                          <span className="text-green-400">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Body */}
                {selectedHistory.request.body && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>Body</h4>
                      <div className="flex gap-2 items-center">
                        <button
                          onClick={() => setShowReqRaw((v) => !v)}
                          className="text-xs text-primary-400 hover:text-primary-300 rounded px-2 py-0.5"
                          style={{ borderColor: 'var(--border-color)', borderWidth: '1px' }}
                        >
                          {showReqRaw ? 'Formatted' : 'Raw'}
                        </button>
                        <button
                          onClick={() => copyToClipboard(selectedHistory.request.body, 'body')}
                          className="text-xs"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {copiedText === 'body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                    <div className="rounded p-2 text-xs font-mono max-h-40 overflow-auto" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      {showReqRaw ? (
                        <pre className="text-green-400 whitespace-pre-wrap">{selectedHistory.request.body}</pre>
                      ) : (
                        <pre className="text-green-400 whitespace-pre-wrap">{
                          (() => {
                            try {
                              return JSON.stringify(JSON.parse(selectedHistory.request.body), null, 2);
                            } catch {
                              return selectedHistory.request.body;
                            }
                          })()
                        }</pre>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Response Details */}
              <div>
                <h3 className="text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>Response</h3>
                
                {/* Response Headers */}
                {Object.keys(selectedHistory.response.headers).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>Headers</h4>
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.response.headers, null, 2), 'response-headers')}
                        className="text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {copiedText === 'response-headers' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="rounded p-2 text-xs max-h-32 overflow-auto" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                      {Object.entries(selectedHistory.response.headers).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-blue-400 mr-2">{key}:</span>
                          <span className="text-green-400">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Response Body */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-medium" style={{ color: 'var(--text-tertiary)' }}>Body</h4>
                    <div className="flex gap-2 items-center">
                      <button
                        onClick={() => setShowResRaw((v) => !v)}
                        className="text-xs text-primary-400 hover:text-primary-300 rounded px-2 py-0.5"
                        style={{ borderColor: 'var(--border-color)', borderWidth: '1px' }}
                      >
                        {showResRaw ? 'Formatted' : 'Raw'}
                      </button>
                      <button
                        onClick={() => copyToClipboard(selectedHistory.response.body, 'response-body')}
                        className="text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {copiedText === 'response-body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                  <div className="rounded p-2 text-xs font-mono max-h-64 overflow-auto" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                    {showResRaw ? (
                      <pre className="text-green-400 whitespace-pre-wrap">{selectedHistory.response.body}</pre>
                    ) : (
                      <pre className="text-green-400 whitespace-pre-wrap">{
                        (() => {
                          try {
                            return JSON.stringify(JSON.parse(selectedHistory.response.body), null, 2);
                          } catch {
                            return selectedHistory.response.body;
                          }
                        })()
                      }</pre>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Clock className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
              <p style={{ color: 'var(--text-tertiary)' }}>Select a request to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;