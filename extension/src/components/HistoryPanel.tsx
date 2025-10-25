import React from 'react';
import { Search, Trash2, Calendar, Clock, ExternalLink } from 'lucide-react';

interface RequestHistory {
  id: string;
  method: string;
  url: string;
  status?: number;
  timestamp: number;
  headers: { [key: string]: string };
  params?: { [key: string]: string };
  auth?: {
    type: 'none' | 'basic' | 'bearer';
    username?: string;
    password?: string;
    token?: string;
  };
  body?: string;
}

interface HistoryPanelProps {
  onLoadRequest: (request: Omit<RequestHistory, 'id' | 'status' | 'timestamp'>) => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ onLoadRequest }) => {
  const [history, setHistory] = React.useState<RequestHistory[]>([]);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [filterMethod, setFilterMethod] = React.useState<string>('all');

  React.useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const result = await chrome.storage.local.get('requestHistory');
      if (result.requestHistory) {
        setHistory(result.requestHistory);
      }
    } catch (error) {
      console.error('Failed to load history:', error);
    }
  };

  const clearHistory = async () => {
    if (confirm('Are you sure you want to clear all request history?')) {
      try {
        await chrome.storage.local.remove('requestHistory');
        setHistory([]);
      } catch (error) {
        console.error('Failed to clear history:', error);
      }
    }
  };

  const deleteItem = async (id: string) => {
    const updatedHistory = history.filter(item => item.id !== id);
    setHistory(updatedHistory);
    try {
      await chrome.storage.local.set({ requestHistory: updatedHistory });
    } catch (error) {
      console.error('Failed to delete history item:', error);
    }
  };

  const filteredHistory = history.filter(item => {
    const matchesSearch = item.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.method.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesMethod = filterMethod === 'all' || item.method === filterMethod;
    return matchesSearch && matchesMethod;
  });

  const formatDate = (timestamp: number) => {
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
    <div className="h-full flex flex-col bg-gray-900">
      {/* Header */}
      <div className="px-6 pt-8 pb-6 border-b border-gray-700">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold">Request History</h2>
          <button
            onClick={clearHistory}
            className="flex items-center gap-2 text-sm text-red-400 hover:text-red-300 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Clear All
          </button>
        </div>

        {/* Search and Filter */}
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
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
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
      <div className="flex-1 overflow-auto">
        {filteredHistory.length === 0 ? (
          <div className="h-full flex items-center justify-center pt-8">
            <div className="text-center">
              <Clock className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">
                {history.length === 0 ? 'No requests in history' : 'No matching requests'}
              </p>
              <p className="text-gray-500 text-sm">
                {history.length === 0 ? 'Make some API requests to see them here' : 'Try adjusting your search or filter'}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4">
            <div className="space-y-3">
              {filteredHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition-colors cursor-pointer border border-gray-700"
                  onClick={() => onLoadRequest({
                    method: item.method,
                    url: item.url,
                    headers: item.headers,
                    body: item.body
                  })}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <span className={`text-sm font-medium ${getMethodColor(item.method)}`}>
                        {item.method}
                      </span>
                      {item.status && (
                        <span className={`text-sm ${getStatusColor(item.status)}`}>
                          {item.status}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(item.timestamp)}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteItem(item.id);
                        }}
                        className="text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-gray-300">
                    <ExternalLink className="w-3 h-3 text-gray-500" />
                    <span className="truncate">{item.url}</span>
                  </div>
                  
                  {item.body && (
                    <div className="mt-2 text-xs text-gray-500 bg-gray-900 rounded p-2 max-h-16 overflow-hidden">
                      <span className="line-clamp-2">{item.body}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;