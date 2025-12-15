import React from 'react';
import { ResponseData } from '../pages/App';
import { FileText, Filter, X, RotateCcw, CheckCircle, AlertCircle, Columns, Folder } from 'lucide-react';
import { JSONPath } from 'pingpong-core';
import platformAPI from '../utils/platformAPI';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { oneDark } from '@codemirror/theme-one-dark';
import { EditorView } from '@codemirror/view';
import { useTheme } from '../contexts/ThemeContext';
import { useAppSettingsContext } from '../contexts/AppStateContext';
import { generateTipSet, getCategoryIcon, getCategoryLabel, TipSet } from '../utils/tips';

interface ResponsePanelProps {
  responseData: ResponseData | null;
  isLoading: boolean;
  showCollectionTab?: boolean;
  onSwitchToCollection?: () => void;
}

const ResponsePanel: React.FC<ResponsePanelProps> = React.memo(({ responseData, isLoading, showCollectionTab, onSwitchToCollection }) => {
  const [activeTab, setActiveTab] = React.useState<'body' | 'headers' | 'assertions' | 'collection'>('body');
  const [bodyFormat, setBodyFormat] = React.useState<'formatted' | 'raw'>('formatted');
  const { settings, updateSettings } = useAppSettingsContext();
  const [jsonPathFilter, setJsonPathFilter] = React.useState('');
  const [jsonPathError, setJsonPathError] = React.useState('');
  const [showFilter, setShowFilter] = React.useState(false);
  const { resolvedTheme } = useTheme();

  // Tips system state - must be declared before any early returns
  const [tipSet, setTipSet] = React.useState<TipSet>(() => generateTipSet());
  const [lastHeroId, setLastHeroId] = React.useState<string | undefined>(undefined);
  
  // Initialize lastHeroId after tipSet is set
  React.useEffect(() => {
    if (tipSet && !lastHeroId) {
      setLastHeroId(tipSet.hero.id);
    }
  }, [tipSet, lastHeroId]);
  const [isFading, setIsFading] = React.useState(false);
  const userInteractingRef = React.useRef(false);
  const autoRotateTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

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

  const isJsonResponse = (data: ResponseData): boolean => {
    if (!data.body) return false;
    try {
      JSON.parse(data.body);
      return true;
    } catch {
      return false;
    }
  };

  // Memoize formatted body to avoid recomputing on every render
  const formattedBody = React.useMemo(() => {
    if (!responseData?.body) return '';
    return formatBody(responseData.body);
  }, [responseData?.body, bodyFormat, jsonPathFilter]);
  
  // Memoize isJson check
  const isJson = React.useMemo(() => {
    return responseData ? isJsonResponse(responseData) : false;
  }, [responseData?.body]);
  const editorExtensions = React.useMemo(() => {
    const exts = [
      EditorView.theme({
        '&': {
          fontFamily: '"JetBrains Mono", "Fira Code", "SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
          fontSize: '13px'
        }
      })
    ];
    
    if (responseData && isJsonResponse(responseData)) {
      exts.push(json());
    }
    
    if (bodyFormat === 'raw') {
      exts.push(EditorView.lineWrapping);
    } else {
      exts.push(EditorView.editable.of(false));
    }
    
    return exts;
  }, [responseData, bodyFormat]);

  // Memoize formatted body to prevent recalculation
  const formattedBody = React.useMemo(() => {
    if (!responseData?.body) return '';
    return formatBody(responseData.body);
  }, [responseData?.body, bodyFormat, jsonPathFilter]);

  // Memoize CodeMirror basicSetup configuration to prevent re-renders
  const basicSetupConfig = React.useMemo(() => ({
    lineNumbers: true,
    highlightActiveLineGutter: false,
    highlightSpecialChars: true,
    foldGutter: true,
    drawSelection: false,
    dropCursor: false,
    allowMultipleSelections: false,
    indentOnInput: false,
    syntaxHighlighting: true,
    bracketMatching: true,
    closeBrackets: false,
    autocompletion: false,
    rectangularSelection: false,
    crosshairCursor: false,
    highlightActiveLine: false,
    highlightSelectionMatches: false,
  }), []);

  // Auto-rotate tips every minute (only if panel is visible and user isn't interacting)
  React.useEffect(() => {
    if (!responseData && !isLoading) {
      const rotateTips = () => {
        if (!userInteractingRef.current) {
          setIsFading(true);
          setTimeout(() => {
            const newTipSet = generateTipSet(lastHeroId);
            setTipSet(newTipSet);
            setLastHeroId(newTipSet.hero.id);
            setIsFading(false);
          }, 200); // Fade duration
        }
      };

      // Rotate every minute (60 seconds)
      const interval = 60000; // 60000ms = 60 seconds
      autoRotateTimeoutRef.current = setTimeout(rotateTips, interval);

      return () => {
        if (autoRotateTimeoutRef.current) {
          clearTimeout(autoRotateTimeoutRef.current);
        }
      };
    } else {
      // Clear timeout if response data appears or loading starts
      if (autoRotateTimeoutRef.current) {
        clearTimeout(autoRotateTimeoutRef.current);
        autoRotateTimeoutRef.current = null;
      }
    }
  }, [responseData, isLoading, lastHeroId]);

  // Handle manual tip refresh
  const handleRefreshTips = React.useCallback(() => {
    userInteractingRef.current = true;
    setIsFading(true);
    setTimeout(() => {
      const newTipSet = generateTipSet(lastHeroId);
      setTipSet(newTipSet);
      setLastHeroId(newTipSet.hero.id);
      setIsFading(false);
      // Reset interaction flag after a short delay
      setTimeout(() => {
        userInteractingRef.current = false;
      }, 1000);
    }, 200);
  }, [lastHeroId]);

  if (!responseData) {
    return (
      <div className="h-full flex items-center justify-center transition-colors overflow-y-auto" style={{ backgroundColor: 'var(--bg-primary)' }}>
        <div className="max-w-2xl w-full px-4 py-6">
          {/* Fixed Heading */}
          <div className="text-center mb-6">
            <FileText className="w-12 h-12 mx-auto mb-3" style={{ color: 'var(--text-muted)', opacity: 0.7 }} />
            <p className="text-base mb-1.5" style={{ color: 'var(--text-primary)' }}>No response yet</p>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Send a request to see the response</p>
          </div>

          {/* Tips Section */}
          <div 
            className={`transition-opacity duration-200 ${isFading ? 'opacity-0' : 'opacity-100'}`}
            onMouseEnter={() => { userInteractingRef.current = true; }}
            onMouseLeave={() => { 
              setTimeout(() => { userInteractingRef.current = false; }, 2000);
            }}
          >
            {/* Hero Tip */}
            <div 
              className="mb-6 p-4 rounded-lg border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                boxShadow: '0 1px 2px rgba(0, 0, 0, 0.12)',
                cursor: 'default',
                transition: 'all 0.2s ease',
                transform: 'scale(1)',
              }}
              onMouseEnter={(e) => {
                // e.currentTarget.style.transform = 'scale(1.01)';
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              onMouseLeave={(e) => {
                // e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
              }}
            >
              <div className="flex items-start gap-3">
                <span className="text-xl flex-shrink-0 mt-0.5">{getCategoryIcon(tipSet.hero.category)}</span>
                <div className="flex-1" style={{ paddingTop: '2px' }}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      {getCategoryLabel(tipSet.hero.category)} tip
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                    {tipSet.hero.text}
                  </p>
                </div>
              </div>
            </div>

            {/* Secondary Tips */}
            {tipSet.secondary.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-medium mb-3" style={{ color: 'var(--text-muted)', opacity: 0.85 }}>
                  More tips:
                </p>
                <div className="space-y-2">
                  {tipSet.secondary.map((tip) => (
                    <div
                      key={tip.id}
                      className="grid grid-cols-[auto_auto_1fr] items-start gap-2 text-xs"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span className="flex-shrink-0 mt-0.5">{getCategoryIcon(tip.category)}</span>
                      <span className="font-medium whitespace-nowrap" style={{ color: 'var(--text-muted)', minWidth: '70px' }}>
                        {getCategoryLabel(tip.category)}:
                      </span>
                      <span className="flex-1">{tip.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Show New Tips Button */}
            <div className="text-center">
              <button
                onClick={handleRefreshTips}
                className="inline-flex items-center gap-1.5 text-xs transition-all duration-200"
                style={{ 
                  color: 'var(--text-muted)',
                  opacity: 0.6,
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.opacity = '1';
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.filter = 'drop-shadow(0 0 4px rgba(96, 165, 250, 0.3))';
                  const icon = e.currentTarget.querySelector('svg');
                  if (icon) {
                    icon.style.transform = 'rotate(180deg)';
                    icon.style.transition = 'transform 0.3s ease';
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.opacity = '0.6';
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.filter = 'none';
                  const icon = e.currentTarget.querySelector('svg');
                  if (icon) {
                    icon.style.transform = 'rotate(0deg)';
                  }
                }}
              >
                <RotateCcw 
                  className="w-3 h-3" 
                  style={{ 
                    animation: 'pulse 10s infinite',
                    transition: 'transform 0.3s ease'
                  }} 
                />
                Show new tips
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col transition-colors" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Response Status */}
      <div className="px-4 pt-4 pb-0" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Response</h2>
          {responseData.timestamp && (
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {new Date(responseData.timestamp).toLocaleString()}
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <span className={`text-xl font-bold ${getStatusColor(responseData.status || 0)}`}>
              {responseData.status ?? 0}
            </span>
            <span style={{ color: 'var(--text-secondary)' }}>{responseData.statusText || 'Unknown'}</span>
          </div>
          <div className="flex items-center gap-4 text-sm" style={{ color: 'var(--text-tertiary)' }}>
            <span>{responseData.time ?? 0}ms</span>
            <span>{formatSize(responseData.size ?? 0)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex">
          <button
            onClick={() => setActiveTab('body')}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative"
            style={{
              color: activeTab === 'body' ? '#60a5fa' : 'var(--text-tertiary)',
              borderBottom: activeTab === 'body' ? '2px solid #60a5fa' : '2px solid transparent'
            }}
            onMouseEnter={(e) => {
              if (activeTab !== 'body') {
                e.currentTarget.style.color = 'var(--text-secondary)';
                e.currentTarget.style.borderBottomColor = 'var(--border-color)';
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'body') {
                e.currentTarget.style.color = 'var(--text-tertiary)';
                e.currentTarget.style.borderBottomColor = 'transparent';
              }
            }}
          >
            <FileText className="w-4 h-4" />
            Body
          </button>
          <button
            onClick={() => setActiveTab('headers')}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative"
            style={{
              color: activeTab === 'headers' ? '#60a5fa' : 'var(--text-tertiary)',
              borderBottom: activeTab === 'headers' ? '2px solid #60a5fa' : '2px solid transparent'
            }}
            onMouseEnter={(e) => {
              if (activeTab !== 'headers') {
                e.currentTarget.style.color = 'var(--text-secondary)';
                e.currentTarget.style.borderBottomColor = 'var(--border-color)';
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'headers') {
                e.currentTarget.style.color = 'var(--text-tertiary)';
                e.currentTarget.style.borderBottomColor = 'transparent';
              }
            }}
          >
            <Columns className="w-4 h-4" />
            Headers ({responseData.headers ? Object.keys(responseData.headers).length : 0})
          </button>
          {responseData.assertions && responseData.assertions.length > 0 && (
            <button
              onClick={() => setActiveTab('assertions')}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative"
              style={{
                color: activeTab === 'assertions' ? '#60a5fa' : 'var(--text-tertiary)',
                borderBottom: activeTab === 'assertions' ? '2px solid #60a5fa' : '2px solid transparent'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== 'assertions') {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.borderBottomColor = 'var(--border-color)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== 'assertions') {
                  e.currentTarget.style.color = 'var(--text-tertiary)';
                  e.currentTarget.style.borderBottomColor = 'transparent';
                }
              }}
            >
              <CheckCircle className="w-4 h-4" />
              Assertions ({responseData.assertions.length})
            </button>
          )}
          {showCollectionTab && (
            <button
              onClick={() => {
                setActiveTab('collection');
                onSwitchToCollection?.();
              }}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative"
              style={{
                color: activeTab === 'collection' ? '#60a5fa' : 'var(--text-tertiary)',
                borderBottom: activeTab === 'collection' ? '2px solid #60a5fa' : '2px solid transparent'
              }}
              onMouseEnter={(e) => {
                if (activeTab !== 'collection') {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.borderBottomColor = 'var(--border-color)';
                }
              }}
              onMouseLeave={(e) => {
                if (activeTab !== 'collection') {
                  e.currentTarget.style.color = 'var(--text-tertiary)';
                  e.currentTarget.style.borderBottomColor = 'transparent';
                }
              }}
            >
              <Folder className="w-4 h-4" />
              Collection
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'body' && (
          <div className="h-full flex flex-col">
            {/* Format controls */}
            <div className="p-4" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
              <div className="flex items-center justify-between">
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
            
            <div className="flex-1 overflow-auto" style={{ backgroundColor: 'var(--bg-primary)' }}>
              {responseData.body ? (
                <CodeMirror
                  value={formattedBody}
                  height="100%"
                  extensions={editorExtensions}
                  theme={resolvedTheme === 'dark' ? oneDark : 'light'}
                  editable={false}
                  basicSetup={basicSetupConfig}
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No response body</span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="h-full overflow-auto scrollbar-thin">
            <div className="p-0">
              <div className="p-4" style={{ backgroundColor: 'var(--bg-secondary)', borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  {/* <h3 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Response Headers</h3> */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => updateSettings({ headersViewFormat: 'table' })}
                      className={`px-2 py-1 text-xs rounded transition-colors ${
                        settings.headersViewFormat === 'table' ? 'bg-primary-600 text-white' : 'text-gray-300'
                      }`}
                      style={settings.headersViewFormat !== 'table' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                    >
                      Table
                    </button>
                    <button
                      onClick={() => updateSettings({ headersViewFormat: 'list' })}
                      className={`px-2 py-1 text-xs rounded transition-colors ${
                        settings.headersViewFormat === 'list' ? 'bg-primary-600 text-white' : 'text-gray-300'
                      }`}
                      style={settings.headersViewFormat !== 'list' ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' } : undefined}
                    >
                      List
                    </button>
                  </div>
                </div>
              </div>
              </div>
              {!responseData.headers || Object.entries(responseData.headers).length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No headers</p>
              ) : settings.headersViewFormat === 'list' ? (
                // List View
                <div className="space-y-3 p-2">
                  {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value]) => (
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
                      {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value], index, arr) => (
                        <tr key={key} style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: index < arr.length - 1 ? '1px' : '0px' }}>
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

        {activeTab === 'assertions' && (
          <div className="h-full overflow-auto scrollbar-thin">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Assertion Results</h3>
                {responseData.assertions && (
                  <div className="flex items-center gap-2 text-xs">
                    <span style={{ color: '#10b981' }}>
                      {responseData.assertions.filter(a => a.passed).length} passed
                    </span>
                    <span style={{ color: 'var(--text-muted)' }}>•</span>
                    <span style={{ color: '#ef4444' }}>
                      {responseData.assertions.filter(a => !a.passed).length} failed
                    </span>
                  </div>
                )}
              </div>
              
              {!responseData.assertions || responseData.assertions.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No assertions configured</p>
              ) : (
                <div className="space-y-3">
                  {responseData.assertions.map((assertion, index) => (
                    <div
                      key={index}
                      className="p-3 rounded-lg border"
                      style={{
                        backgroundColor: assertion.passed
                          ? 'rgba(16, 185, 129, 0.1)'
                          : 'rgba(239, 68, 68, 0.1)',
                        borderColor: assertion.passed
                          ? 'rgba(16, 185, 129, 0.3)'
                          : 'rgba(239, 68, 68, 0.3)',
                      }}
                    >
                      <div className="flex items-start gap-3">
                        {assertion.passed ? (
                          <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#10b981' }} />
                        ) : (
                          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: '#ef4444' }} />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className="text-xs font-semibold px-2 py-0.5 rounded"
                              style={{
                                backgroundColor: assertion.passed ? '#10b981' : '#ef4444',
                                color: 'white',
                              }}
                            >
                              {assertion.type}
                            </span>
                            <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                              {assertion.condition}
                            </span>
                          </div>
                          <p className="text-sm mb-2" style={{ color: 'var(--text-primary)' }}>
                            {assertion.message}
                          </p>
                          {(assertion.actual !== undefined || assertion.expected !== undefined) && (
                            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                              {assertion.expected !== undefined && (
                                <div>
                                  <span style={{ color: 'var(--text-muted)' }}>Expected: </span>
                                  <span style={{ color: '#60a5fa' }}>
                                    {typeof assertion.expected === 'object'
                                      ? JSON.stringify(assertion.expected)
                                      : String(assertion.expected)}
                                  </span>
                                </div>
                              )}
                              {assertion.actual !== undefined && (
                                <div>
                                  <span style={{ color: 'var(--text-muted)' }}>Actual: </span>
                                  <span style={{ color: assertion.passed ? '#10b981' : '#ef4444' }}>
                                    {typeof assertion.actual === 'object'
                                      ? JSON.stringify(assertion.actual)
                                      : String(assertion.actual)}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

ResponsePanel.displayName = 'ResponsePanel';

export default ResponsePanel;