import React from 'react';
import { ResponseData } from '../pages/App';
import { Copy, FileText, Filter, X } from 'lucide-react';
import { JSONPath } from '@pingpong/core';
import platformAPI from '../utils/platformAPI';

interface ResponsePanelProps {
  responseData: ResponseData | null;
  isLoading: boolean;
}

const ResponsePanel: React.FC<ResponsePanelProps> = ({ responseData, isLoading }) => {
  const [activeTab, setActiveTab] = React.useState<'body' | 'headers'>('body');
  const [bodyFormat, setBodyFormat] = React.useState<'formatted' | 'raw'>('formatted');
  const [headersViewFormat, setHeadersViewFormat] = React.useState<'list' | 'table'>('list');
  const [jsonPathFilter, setJsonPathFilter] = React.useState('');
  const [jsonPathError, setJsonPathError] = React.useState('');
  const [showFilter, setShowFilter] = React.useState(false);

  React.useEffect(() => {
    // Load headers view format from settings
    const loadHeadersViewFormat = async () => {
      try {
        const result = await platformAPI.storage.get('appSettings');
        if (result.appSettings?.headersViewFormat) {
          setHeadersViewFormat(result.appSettings.headersViewFormat);
        }
      } catch (error) {
        console.error('Failed to load headers view format:', error);
      }
    };
    loadHeadersViewFormat();
  }, []);

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'status-success';
    if (status >= 300 && status < 400) return 'status-redirect';
    if (status >= 400 && status < 500) return 'status-client-error';
    if (status >= 500) return 'status-server-error';
    return 'text-gray-400';
  };

  const applyJsonPathFilter = (body: string, filter: string) => {
    if (!filter || !filter.trim()) return body;
    
    try {
      const parsed = JSON.parse(body);
      const result = JSONPath.extract(parsed, filter);
      setJsonPathError('');
      return JSON.stringify(result, null, 2);
    } catch (error) {
      setJsonPathError(error instanceof Error ? error.message : 'Invalid JSONPath query');
      return body;
    }
  };

  const formatBody = (body: string) => {
    if (bodyFormat === 'raw') return body;
    
    try {
      const parsed = JSON.parse(body);
      const formatted = JSON.stringify(parsed, null, 2);
      
      // Apply JSONPath filter if present
      if (jsonPathFilter && jsonPathFilter.trim()) {
        return applyJsonPathFilter(formatted, jsonPathFilter);
      }
      
      return formatted;
    } catch {
      return body;
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto mb-4"></div>
          <p style={{ color: 'var(--text-tertiary)' }}>Sending request...</p>
        </div>
      </div>
    );
  }

  if (!responseData) {
    return (
      <div className="h-full flex items-center justify-center transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="text-center">
          <FileText className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
          <p style={{ color: 'var(--text-tertiary)' }}>No response yet</p>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Send a request to see the response</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Response Status */}
      <div className="p-6" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Response</h2>
          {responseData.timestamp && (
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {new Date(responseData.timestamp).toLocaleString()}
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <span className={`text-xl font-bold ${getStatusColor(responseData.status)}`}>
              {responseData.status}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>{responseData.statusText}</span>
          </div>
          <div className="flex items-center gap-4 text-sm" style={{ color: 'var(--text-tertiary)' }}>
            <span>{responseData.time}ms</span>
            <span>{formatSize(responseData.size)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
          <button
            onClick={() => setActiveTab('body')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'body' ? 'tab-active' : 'tab-inactive'
            }`}
          >
            Body
          </button>
          <button
            onClick={() => setActiveTab('headers')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'headers' ? 'tab-active' : 'tab-inactive'
            }`}
          >
            Headers ({Object.keys(responseData.headers).length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'body' && (
          <div className="h-full flex flex-col">
            {/* Format controls */}
            <div className="p-4" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => setBodyFormat('formatted')}
                    className={`px-3 py-1 text-xs rounded transition-colors ${
                      bodyFormat === 'formatted' ? 'bg-primary-600 text-white' : 'text-gray-300'
                    }`}
                    style={bodyFormat !== 'formatted' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                  >
                    Formatted
                  </button>
                  <button
                    onClick={() => setBodyFormat('raw')}
                    className={`px-3 py-1 text-xs rounded transition-colors ${
                      bodyFormat === 'raw' ? 'bg-primary-600 text-white' : 'text-gray-300'
                    }`}
                    style={bodyFormat !== 'raw' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                  >
                    Raw
                  </button>
                  <button
                    onClick={() => {
                      setShowFilter(!showFilter);
                      if (showFilter) {
                        setJsonPathFilter('');
                        setJsonPathError('');
                      }
                    }}
                    className={`px-3 py-1 text-xs rounded transition-colors flex items-center gap-1 ${
                      showFilter || jsonPathFilter ? 'bg-primary-600 text-white' : 'text-gray-300'
                    }`}
                    style={!showFilter && !jsonPathFilter ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                    title="Filter response with JSONPath"
                  >
                    <Filter className="w-3 h-3" />
                    Filter
                  </button>
                </div>
                <button
                  onClick={() => copyToClipboard(responseData.body)}
                  className="flex items-center gap-2 text-xs transition-colors hover:opacity-80"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </button>
              </div>
              
              {/* JSONPath Filter Input */}
              {showFilter && (
                <div className="mt-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={jsonPathFilter}
                      onChange={(e) => setJsonPathFilter(e.target.value)}
                      placeholder="e.g., $.users[*].name or $.data"
                      className="input-field flex-1 text-xs"
                      style={{ fontFamily: 'monospace' }}
                    />
                    {jsonPathFilter && (
                      <button
                        onClick={() => {
                          setJsonPathFilter('');
                          setJsonPathError('');
                        }}
                        className="p-1 hover:bg-red-500/20 rounded transition-colors"
                        title="Clear filter"
                      >
                        <X className="w-4 h-4 text-red-400" />
                      </button>
                    )}
                  </div>
                  {jsonPathError && (
                    <p className="text-xs text-red-400 mt-1">{jsonPathError}</p>
                  )}
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    Use JSONPath to filter response (e.g., $.users[0] or $.data.items[*].name)
                  </p>
                </div>
              )}
            </div>
            
            <div className="flex-1 p-4 overflow-auto scrollbar-thin" style={{ backgroundColor: 'var(--bg-primary)' }}>
              <pre className="text-sm font-mono whitespace-pre-wrap" style={{ color: 'var(--text-secondary)' }}>
                {formatBody(responseData.body) || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No response body</span>}
              </pre>
            </div>
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="h-full overflow-auto scrollbar-thin">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <h3 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Response Headers</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setHeadersViewFormat('list')}
                      className={`px-2 py-1 text-xs rounded transition-colors ${
                        headersViewFormat === 'list' ? 'bg-primary-600 text-white' : 'text-gray-300'
                      }`}
                      style={headersViewFormat !== 'list' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                    >
                      List
                    </button>
                    <button
                      onClick={() => setHeadersViewFormat('table')}
                      className={`px-2 py-1 text-xs rounded transition-colors ${
                        headersViewFormat === 'table' ? 'bg-primary-600 text-white' : 'text-gray-300'
                      }`}
                      style={headersViewFormat !== 'table' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                    >
                      Table
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => copyToClipboard(
                    Object.entries(responseData.headers)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join('\n')
                  )}
                  className="flex items-center gap-2 text-xs transition-colors hover:opacity-80"
                  style={{ color: 'var(--text-tertiary)' }}
                >
                  <Copy className="w-3 h-3" />
                  Copy All
                </button>
              </div>
              
              {Object.entries(responseData.headers).length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No headers</p>
              ) : headersViewFormat === 'list' ? (
                // List View
                <div className="space-y-3">
                  {Object.entries(responseData.headers).map(([key, value]) => (
                    <div key={key} className="pb-2" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
                      <div className="text-sm font-medium text-primary-400">{key}</div>
                      <div className="text-sm break-all" style={{ color: 'var(--text-secondary)' }}>{value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                // Table View
                <div className="overflow-x-auto">
                  <table className="w-full text-sm" style={{ color: 'var(--text-secondary)' }}>
                    <thead style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>Header</th>
                        <th className="text-left px-3 py-2 font-semibold" style={{ color: 'var(--text-primary)' }}>Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(responseData.headers).map(([key, value], index) => (
                        <tr key={key} style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: index < Object.entries(responseData.headers).length - 1 ? '1px' : '0px' }}>
                          <td className="px-3 py-2" style={{ color: 'text-primary-400' }}>
                            <span className="text-primary-400">{key}</span>
                          </td>
                          <td className="px-3 py-2 break-all">{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResponsePanel;