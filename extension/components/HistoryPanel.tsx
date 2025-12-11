import React from 'react';
import { Search, Trash2, Calendar, Clock, ExternalLink, Copy, Check } from 'lucide-react';
import { usePassphrase } from '../contexts/PassphraseContext';
import { decryptData } from '../utils/encryption';
import platformAPI from '../utils/platformAPI';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { cn } from '@/lib/utils';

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

  React.useEffect(() => {
    loadHistory();
    
    // Listen for storage changes to sync across tabs
    const handleStorageChange = (changes: Record<string, { oldValue?: any; newValue?: any }>) => {
      if (changes.history) {
        setHistory(changes.history.newValue || []);
      }
    };
    
    const removeListener = platformAPI.storage.onChanged(handleStorageChange);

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
      removeListener();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      clearInterval(intervalId);
    };
  }, []);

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
        setHistory(decryptedHistory.filter(Boolean));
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
      await platformAPI.storage.set({ history: updatedHistory });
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
      case 'GET': return 'text-green-500 dark:text-green-400';
      case 'POST': return 'text-blue-500 dark:text-blue-400';
      case 'PUT': return 'text-amber-500 dark:text-amber-400';
      case 'PATCH': return 'text-orange-500 dark:text-orange-400';
      case 'DELETE': return 'text-red-500 dark:text-red-400';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusColor = (status?: number) => {
    if (!status) return 'text-muted-foreground';
    if (status >= 200 && status < 300) return 'text-green-500 dark:text-green-400';
    if (status >= 300 && status < 400) return 'text-amber-500 dark:text-amber-400';
    if (status >= 400 && status < 500) return 'text-orange-500 dark:text-orange-400';
    if (status >= 500) return 'text-red-500 dark:text-red-400';
    return 'text-muted-foreground';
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
    <div className="h-full flex transition-colors bg-background">
      {/* Left Panel - History List */}
      <div className="w-1/2 flex flex-col overflow-hidden border-r border-border">
        {/* Search and Filter */}
        <div className="px-4 py-4 border-b border-border">
          <div className="flex gap-3">
            <Select value={filterMethod} onValueChange={setFilterMethod}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="GET">GET</SelectItem>
                <SelectItem value="POST">POST</SelectItem>
                <SelectItem value="PUT">PUT</SelectItem>
                <SelectItem value="PATCH">PATCH</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </div>

        {/* History List */}
        <ScrollArea className="flex-1">
          {filteredHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center pt-8">
              <div className="text-center">
                <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <p className="text-muted-foreground">
                  {history.length === 0 ? 'No requests in history' : 'No matching requests'}
                </p>
                <p className="text-sm text-muted-foreground/70">
                  {history.length === 0 ? 'Make some API requests to see them here' : 'Try adjusting your search or filter'}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3 space-y-1">
              <div className="space-y-1">
                {filteredHistory.map((item) => (
                  <Card
                    key={item.id}
                    className={cn(
                      "p-3 transition-all cursor-pointer hover:bg-slate-800/30 border border-slate-700/40 rounded-md",
                      selectedHistory?.id === item.id && "bg-slate-800/50 border-blue-500 border-2"
                    )}
                    onClick={() => setSelectedHistory(item)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={cn("text-xs font-semibold", getMethodColor(item.request.method))}>
                          {item.request.method}
                        </Badge>
                        <Badge 
                          variant="secondary" 
                          className={cn(
                            "text-xs font-bold px-2 py-0.5",
                            getStatusColor(item.response.status)
                          )}
                        >
                          {item.response.status}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs flex items-center gap-1 text-slate-500">
                          <Clock className="w-3 h-3" />
                          {item.response.time}ms
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteItem(item.id);
                          }}
                          className="h-7 w-7 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 text-xs text-slate-300">
                      <ExternalLink className="w-3 h-3 text-slate-500" />
                      <span className="truncate">{item.request.url}</span>
                    </div>
                    
                    {item.request.body && (
                      <div className="mt-2 text-xs rounded p-2 max-h-10 overflow-hidden bg-slate-800/30 text-slate-500 border border-slate-700/20">
                        <span className="line-clamp-1">{item.request.body}</span>
                      </div>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}
        </ScrollArea>
      </div>

  {/* Right Panel - Details */}
  <div className="w-1/2 flex flex-col overflow-hidden">
        {selectedHistory ? (
          <div className="h-full flex flex-col">
            {/* Header */}
            <div className="px-4 py-4 border-b border-border">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className={cn("text-lg font-medium", getMethodColor(selectedHistory.request.method))}>
                    {selectedHistory.request.method}
                  </Badge>
                  <Badge variant="secondary" className={cn("text-lg", getStatusColor(selectedHistory.response.status))}>
                    {selectedHistory.response.status} {selectedHistory.response.statusText}
                  </Badge>
                </div>
                <Button
                  onClick={() => onLoadRequest(selectedHistory.request)}
                  variant="secondary"
                  size="sm"
                >
                  Load Request
                </Button>
              </div>
              <div className="text-sm break-all text-foreground">{selectedHistory.request.url}</div>
              <div className="text-xs mt-1 text-muted-foreground">
                {formatDate(selectedHistory.timestamp)} • {selectedHistory.response.time}ms • {selectedHistory.response.size} bytes
              </div>
            </div>

            {/* Details */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
              {/* Request Details */}
              <div>
                <h3 className="text-sm font-semibold mb-2 text-foreground">Request</h3>
                
                {/* Parameters */}
                {Object.keys(selectedHistory.request.params).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium text-muted-foreground">Parameters</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.request.params, null, 2), 'params')}
                        className="h-6 w-6"
                      >
                        {copiedText === 'params' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                    <Card className="p-2 text-xs">
                      {Object.entries(selectedHistory.request.params).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-primary/70 mr-2">{key}:</span>
                          <span className="text-accent-foreground">{value}</span>
                        </div>
                      ))}
                    </Card>
                  </div>
                )}

                {/* Headers */}
                {Object.keys(selectedHistory.request.headers).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium text-muted-foreground">Headers</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.request.headers, null, 2), 'headers')}
                        className="h-6 w-6"
                      >
                        {copiedText === 'headers' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                    <Card className="p-2 text-xs">
                      {Object.entries(selectedHistory.request.headers).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-primary/70 mr-2">{key}:</span>
                          <span className="text-accent-foreground">{value}</span>
                        </div>
                      ))}
                    </Card>
                  </div>
                )}

                {/* Body */}
                {selectedHistory.request.body && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium text-muted-foreground">Body</h4>
                      <div className="flex gap-2 items-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowReqRaw((v) => !v)}
                          className="h-6 px-2 text-xs"
                        >
                          {showReqRaw ? 'Formatted' : 'Raw'}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => copyToClipboard(selectedHistory.request.body, 'body')}
                          className="h-6 w-6"
                        >
                          {copiedText === 'body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        </Button>
                      </div>
                    </div>
                    <Card className="p-2 text-xs font-mono max-h-40 overflow-auto">
                      {showReqRaw ? (
                        <pre className="text-accent-foreground whitespace-pre-wrap">{selectedHistory.request.body}</pre>
                      ) : (
                        <pre className="text-accent-foreground whitespace-pre-wrap">{
                          (() => {
                            try {
                              return JSON.stringify(JSON.parse(selectedHistory.request.body), null, 2);
                            } catch {
                              return selectedHistory.request.body;
                            }
                          })()
                        }</pre>
                      )}
                    </Card>
                  </div>
                )}
              </div>

              {/* Response Details */}
              <div>
                <h3 className="text-sm font-semibold mb-2 text-foreground">Response</h3>
                
                {/* Response Headers */}
                {Object.keys(selectedHistory.response.headers).length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-xs font-medium text-muted-foreground">Headers</h4>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(JSON.stringify(selectedHistory.response.headers, null, 2), 'response-headers')}
                        className="h-6 w-6"
                      >
                        {copiedText === 'response-headers' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                    <Card className="p-2 text-xs max-h-32 overflow-auto">
                      {Object.entries(selectedHistory.response.headers).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="text-primary/70 mr-2">{key}:</span>
                          <span className="text-accent-foreground">{value}</span>
                        </div>
                      ))}
                    </Card>
                  </div>
                )}

                {/* Response Body */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-xs font-medium text-muted-foreground">Body</h4>
                    <div className="flex gap-2 items-center">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowResRaw((v) => !v)}
                        className="h-6 px-2 text-xs"
                      >
                        {showResRaw ? 'Formatted' : 'Raw'}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => copyToClipboard(selectedHistory.response.body, 'response-body')}
                        className="h-6 w-6"
                      >
                        {copiedText === 'response-body' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      </Button>
                    </div>
                  </div>
                  <Card className="p-2 text-xs font-mono max-h-64 overflow-auto">
                    {showResRaw ? (
                      <pre className="text-accent-foreground whitespace-pre-wrap">{selectedHistory.response.body}</pre>
                    ) : (
                      <pre className="text-accent-foreground whitespace-pre-wrap">{
                        (() => {
                          try {
                            return JSON.stringify(JSON.parse(selectedHistory.response.body), null, 2);
                          } catch {
                            return selectedHistory.response.body;
                          }
                        })()
                      }</pre>
                    )}
                  </Card>
                </div>
              </div>
              </div>
            </ScrollArea>
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Select a request to view details</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HistoryPanel;