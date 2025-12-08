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
import { generateTipSet, getCategoryIcon, getCategoryLabel, TipSet } from '../utils/tips';
import { Card } from './ui/card';
import { cn } from '@/lib/utils';

interface ResponsePanelProps {
  responseData: ResponseData | null;
  isLoading: boolean;
  showCollectionTab?: boolean;
  onSwitchToCollection?: () => void;
}

const ResponsePanel: React.FC<ResponsePanelProps> = React.memo(({ responseData, isLoading, showCollectionTab, onSwitchToCollection }) => {
  const [activeTab, setActiveTab] = React.useState<'body' | 'headers' | 'assertions' | 'collection'>('body');
  const [bodyFormat, setBodyFormat] = React.useState<'formatted' | 'raw'>('formatted');
  const [headersViewFormat, setHeadersViewFormat] = React.useState<'list' | 'table'>('list');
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

  const isJsonResponse = (data: ResponseData): boolean => {
    if (!data.body) return false;
    try {
      JSON.parse(data.body);
      return true;
    } catch {
      return false;
    }
  };

  // Memoize CodeMirror extensions to prevent recreation on every render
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
  const handleRefreshTips = () => {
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
  };

  if (!responseData) {
    return (
      <div className="h-full flex items-center justify-center transition-colors overflow-y-auto bg-background">
        <div className="max-w-2xl w-full px-4 py-6">
          {/* Fixed Heading */}
          <div className="text-center mb-6">
            <FileText className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-70" />
            <p className="text-base mb-1.5 text-foreground">No response yet</p>
            <p className="text-sm text-muted-foreground">Send a request to see the response</p>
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
            <Card className="mb-6 p-4 shadow-sm cursor-default transition-all hover:bg-muted">
              <div className="flex items-start gap-3">
                <span className="text-xl flex-shrink-0 mt-0.5">{getCategoryIcon(tipSet.hero.category)}</span>
                <div className="flex-1 pt-0.5">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {getCategoryLabel(tipSet.hero.category)} tip
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-foreground">
                    {tipSet.hero.text}
                  </p>
                </div>
              </div>
            </Card>

            {/* Secondary Tips */}
            {tipSet.secondary.length > 0 && (
              <div className="mb-6">
                <p className="text-xs font-medium mb-3 text-muted-foreground opacity-85">
                  More tips:
                </p>
                <div className="space-y-2">
                  {tipSet.secondary.map((tip) => (
                    <div
                      key={tip.id}
                      className="grid grid-cols-[auto_auto_1fr] items-start gap-2 text-xs text-muted-foreground"
                    >
                      <span className="flex-shrink-0 mt-0.5">{getCategoryIcon(tip.category)}</span>
                      <span className="font-medium whitespace-nowrap text-muted-foreground min-w-[70px]">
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
                className="inline-flex items-center gap-1.5 text-xs transition-all duration-200 text-muted-foreground opacity-60 hover:opacity-100 hover:text-foreground hover:scale-105"
              >
                <RotateCcw className="w-3 h-3 transition-transform hover:rotate-180" />
                Show new tips
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col transition-colors bg-background">
      {/* Response Status */}
      <div className="px-4 pt-4 pb-0 border-b">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-foreground">Response</h2>
          {responseData.timestamp && (
            <div className="text-xs text-muted-foreground">
              {new Date(responseData.timestamp).toLocaleString()}
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-4">
            <span className={`text-xl font-bold ${getStatusColor(responseData.status || 0)}`}>
              {responseData.status ?? 0}
            </span>
            <span className="text-muted-foreground">{responseData.statusText || 'Unknown'}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{responseData.time ?? 0}ms</span>
            <span>{formatSize(responseData.size ?? 0)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex">
          <button
            onClick={() => setActiveTab('body')}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative border-b-2",
              activeTab === 'body'
                ? "text-blue-400 border-blue-400"
                : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
            )}
          >
            <FileText className="w-4 h-4" />
            Body
          </button>
          <button
            onClick={() => setActiveTab('headers')}
            className={cn(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative border-b-2",
              activeTab === 'headers'
                ? "text-blue-400 border-blue-400"
                : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
            )}
          >
            <Columns className="w-4 h-4" />
            Headers ({responseData.headers ? Object.keys(responseData.headers).length : 0})
          </button>
          {responseData.assertions && responseData.assertions.length > 0 && (
            <button
              onClick={() => setActiveTab('assertions')}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative border-b-2",
                activeTab === 'assertions'
                  ? "text-blue-400 border-blue-400"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
              )}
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
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative border-b-2",
                activeTab === 'collection'
                  ? "text-blue-400 border-blue-400"
                  : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
              )}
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
            <div className="p-4 bg-muted border-b">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => setBodyFormat('formatted')}
                    className={cn(
                      "px-3 py-1 text-xs rounded transition-colors",
                      bodyFormat === 'formatted'
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground hover:bg-secondary/80"
                    )}
                  >
                    Formatted
                  </button>
                  <button
                    onClick={() => setBodyFormat('raw')}
                    className={cn(
                      "px-3 py-1 text-xs rounded transition-colors",
                      bodyFormat === 'raw'
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground hover:bg-secondary/80"
                    )}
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
                    className={cn(
                      "px-3 py-1 text-xs rounded transition-colors flex items-center gap-1",
                      showFilter || jsonPathFilter
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-foreground hover:bg-secondary/80"
                    )}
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
                      className="input-field flex-1 text-xs font-mono"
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
                  <p className="text-xs mt-1 text-muted-foreground">
                    Use JSONPath to filter response (e.g., $.users[0] or $.data.items[*].name)
                  </p>
                </div>
              )}
            </div>
            
            <div className="flex-1 overflow-auto bg-background">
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
                  <span className="text-muted-foreground italic">No response body</span>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="h-full overflow-auto scrollbar-thin">
            <div className="p-0">
              <div className="p-4 bg-muted border-b">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setHeadersViewFormat('table')}
                      className={cn(
                        "px-2 py-1 text-xs rounded transition-colors",
                        headersViewFormat === 'table'
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-foreground hover:bg-secondary/80"
                      )}
                    >
                      Table
                    </button>
                    <button
                      onClick={() => setHeadersViewFormat('list')}
                      className={cn(
                        "px-2 py-1 text-xs rounded transition-colors",
                        headersViewFormat === 'list'
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-foreground hover:bg-secondary/80"
                      )}
                    >
                      List
                    </button>
                  </div>
                </div>
              </div>
              </div>
              {!responseData.headers || Object.entries(responseData.headers).length === 0 ? (
                <p className="text-muted-foreground italic p-4">No headers</p>
              ) : headersViewFormat === 'list' ? (
                // List View
                <div className="space-y-3 p-2">
                  {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value]) => (
                    <div key={key} className="pb-2 border-b">
                      <div className="text-sm font-medium text-primary">{key}</div>
                      <div className="text-sm break-all text-muted-foreground">{value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                // Table View
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-muted-foreground">
                    <thead className="border-b">
                      <tr>
                        <th className="text-left px-3 py-2 font-semibold text-foreground">Header</th>
                        <th className="text-left px-3 py-2 font-semibold text-foreground">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value], index, arr) => (
                        <tr key={key} className={cn(index < arr.length - 1 && "border-b")}>
                          <td className="px-3 py-2">
                            <span className="text-primary">{key}</span>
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
                <h3 className="text-sm font-medium text-muted-foreground">Assertion Results</h3>
                {responseData.assertions && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-green-500">
                      {responseData.assertions.filter(a => a.passed).length} passed
                    </span>
                    <span className="text-muted-foreground">•</span>
                    <span className="text-red-500">
                      {responseData.assertions.filter(a => !a.passed).length} failed
                    </span>
                  </div>
                )}
              </div>
              
              {!responseData.assertions || responseData.assertions.length === 0 ? (
                <p className="text-muted-foreground italic">No assertions configured</p>
              ) : (
                <div className="space-y-3">
                  {responseData.assertions.map((assertion, index) => (
                    <div
                      key={index}
                      className={cn(
                        "p-3 rounded-lg border",
                        assertion.passed
                          ? "bg-green-500/10 border-green-500/30"
                          : "bg-red-500/10 border-red-500/30"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        {assertion.passed ? (
                          <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-green-500" />
                        ) : (
                          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-500" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={cn(
                                "text-xs font-semibold px-2 py-0.5 rounded text-white",
                                assertion.passed ? "bg-green-500" : "bg-red-500"
                              )}
                            >
                              {assertion.type}
                            </span>
                            <span className="text-xs font-mono text-muted-foreground">
                              {assertion.condition}
                            </span>
                          </div>
                          <p className="text-sm mb-2 text-foreground">
                            {assertion.message}
                          </p>
                          {(assertion.actual !== undefined || assertion.expected !== undefined) && (
                            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                              {assertion.expected !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">Expected: </span>
                                  <span className="text-blue-400">
                                    {typeof assertion.expected === 'object'
                                      ? JSON.stringify(assertion.expected)
                                      : String(assertion.expected)}
                                  </span>
                                </div>
                              )}
                              {assertion.actual !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">Actual: </span>
                                  <span className={assertion.passed ? "text-green-500" : "text-red-500"}>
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