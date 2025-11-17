import React from 'react';
import { Search, Trash2, Clock, Settings, Globe } from 'lucide-react';
import { RequestData } from '../pages/App';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData } from '../utils/encryption';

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
  onOpenSettings: () => void;
  onOpenEnvironment: () => void;
}

const SidebarHistory: React.FC<SidebarHistoryProps> = ({ onLoadRequest, onOpenSettings, onOpenEnvironment }) => {
  const [history, setHistory] = React.useState<RequestHistory[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const { currentPassphrase, isPassphraseSet } = usePassphrase();

  const getStorageAPI = () => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      return chrome.storage.local;
    }
    return null;
  };

  React.useEffect(() => {
    loadHistory();
    
    // Listen for storage changes
    const handleStorageChange = (changes: any) => {
      if (changes.history) {
        setHistory(changes.history.newValue || []);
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

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-secondary)', borderRightColor: 'var(--border-color)', borderRightWidth: '1px' }}>
      {/* Header */}
      <div className="px-3 py-3" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
        <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>History</h2>
        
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
            {filteredHistory.map((item, index) => (
              <div key={item.id}>
                <div
                  className={`group px-4 py-3 transition-colors cursor-pointer ${
                    selectedId === item.id 
                      ? 'bg-[var(--bg-tertiary)]' 
                      : 'hover:bg-[var(--bg-tertiary)]'
                  }`}
                  onClick={() => {
                    setSelectedId(item.id);
                    onLoadRequest(item.request, item.response);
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
                    <button
                      onClick={(e) => deleteItem(item.id, e)}
                      className="transition-colors hover:text-red-400 opacity-0 group-hover:opacity-100"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  
                  <div className="text-xs truncate" style={{ color: 'var(--text-secondary)' }}>
                    {item.request.url}
                  </div>
                </div>
                {index < filteredHistory.length - 1 && (
                  <div style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fixed Environment & Settings Buttons at Bottom */}
      <div className="p-3 space-y-2" style={{ borderTopColor: 'var(--border-color)', borderTopWidth: '1px' }}>
        <button
          onClick={onOpenEnvironment}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md transition-colors hover:bg-[var(--bg-tertiary)]"
          style={{ color: 'var(--text-primary)' }}
          title="Manage environment variables"
        >
          <Globe className="w-4 h-4" />
          <span className="text-sm font-medium">Environment</span>
        </button>
        <button
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md transition-colors hover:bg-[var(--bg-tertiary)]"
          style={{ color: 'var(--text-primary)' }}
          title="⌘/Ctrl+Shift+S"
        >
          <Settings className="w-4 h-4" />
          <span className="text-sm font-medium">Settings</span>
        </button>
      </div>
    </div>
  );
};

export default SidebarHistory;
