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
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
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
    return 'text-muted-foreground';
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
              <Button
                onClick={handleRefreshTips}
                variant="ghost"
                size="sm"
                className="text-xs opacity-60 hover:opacity-100"
              >
                <RotateCcw className="w-3 h-3 mr-1.5" />
                Show new tips
              </Button>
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
        <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-700/40">
          <h2 className="text-base font-bold text-foreground uppercase tracking-wide">Response</h2>
          {responseData.timestamp && (
            <div className="text-xs text-muted-foreground bg-slate-800/40 px-2.5 py-1.5 rounded">
              {new Date(responseData.timestamp).toLocaleString()}
            </div>
          )}
        </div>
        
        <div className="flex items-center justify-between mb-4 p-3 bg-slate-800/30 rounded-md border border-slate-700/40">
          <div className="flex items-center gap-4">
            <div>
              <div className="text-xs text-muted-foreground font-semibold uppercase tracking-wide mb-1">Status</div>
              <div className="flex items-center gap-3">
                <span className={`text-xl font-bold ${getStatusColor(responseData.status || 0)}`}>
                  {responseData.status ?? 0}
                </span>
                <span className="text-foreground font-medium text-sm">{responseData.statusText || 'Unknown'}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 text-sm font-medium">
            <div className="text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Time</div>
              <div className="text-foreground font-bold text-base">{responseData.time ?? 0}ms</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Size</div>
              <div className="text-foreground font-bold text-base">{formatSize(responseData.size ?? 0)}</div>
            </div>
          </div>
        </div>

      </div>
        {/* Tabs - Consistent with Request Panel */}
        <div className="flex items-center border-b border-slate-700/40 bg-slate-800/20">
          <Button
            onClick={() => setActiveTab('body')}
            variant="ghost"
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-none border-b-2 border-transparent transition-colors hover:bg-slate-800/20",
              activeTab === 'body'
                ? "border-blue-500 text-blue-400 bg-slate-800/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="w-4 h-4" />
            Body
          </Button>
          <Button
            onClick={() => setActiveTab('headers')}
            variant="ghost"
            className={cn(
              "flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-none border-b-2 border-transparent transition-colors hover:bg-slate-800/20",
              activeTab === 'headers'
                ? "border-blue-500 text-blue-400 bg-slate-800/40"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Columns className="w-4 h-4" />
            Headers
            {responseData.headers && Object.keys(responseData.headers).length > 0 && (
              <Badge variant="secondary" className="text-xs px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                {Object.keys(responseData.headers).length}
              </Badge>
            )}
          </Button>
          {responseData.assertions && responseData.assertions.length > 0 && (
            <Button
              onClick={() => setActiveTab('assertions')}
              variant="ghost"
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-none border-b-2 border-transparent transition-colors hover:bg-slate-800/20",
                activeTab === 'assertions'
                  ? "border-blue-500 text-blue-400 bg-slate-800/40"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <CheckCircle className="w-4 h-4" />
              Assertions
              <Badge variant="secondary" className="text-xs px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300">
                {responseData.assertions.length}
              </Badge>
            </Button>
          )}
          {showCollectionTab && (
            <Button
              onClick={() => {
                setActiveTab('collection');
                onSwitchToCollection?.();
              }}
              variant="ghost"
              className={cn(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-none border-b-2 border-transparent transition-colors hover:bg-slate-800/20",
                activeTab === 'collection'
                  ? "border-blue-500 text-blue-400 bg-slate-800/40"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Folder className="w-4 h-4" />
              Collection
            </Button>
          )}
        </div>
      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'body' && (
          <div className="h-full flex flex-col">
            {/* Format controls */}
            <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700/50 flex items-center gap-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Format:</span>
                <div className="flex gap-0 bg-slate-800/30 rounded p-0 border border-slate-700/30">
                  <Button
                    onClick={() => setBodyFormat('formatted')}
                    variant={bodyFormat === 'formatted' ? 'default' : 'ghost'}
                    size="sm"
                    className={cn(
                      "text-xs font-medium px-2.5 py-1 rounded-sm transition-all h-7",
                      bodyFormat === 'formatted'
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-slate-700/40"
                    )}
                  >
                    Formatted
                  </Button>
                  <Button
                    onClick={() => setBodyFormat('raw')}
                    variant={bodyFormat === 'raw' ? 'default' : 'ghost'}
                    size="sm"
                    className={cn(
                      "text-xs font-medium px-2.5 py-1 rounded-sm transition-all h-7",
                      bodyFormat === 'raw'
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-slate-700/40"
                    )}
                  >
                    Raw
                  </Button>
                </div>
                <Button
                  onClick={() => {
                    setShowFilter(!showFilter);
                    if (showFilter) {
                      setJsonPathFilter('');
                      setJsonPathError('');
                    }
                  }}
                  variant={(showFilter || jsonPathFilter) ? 'default' : 'outline'}
                  size="sm"
                  className={cn(
                    "text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-sm font-medium transition-all h-7",
                    (showFilter || jsonPathFilter) 
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground border border-slate-700/50"
                  )}
                  title="Filter response with JSONPath"
                >
                  <Filter className="w-3.5 h-3.5" />
                  Filter
                </Button>
              </div>
              
              {/* JSONPath Filter Input - Same line as buttons */}
              {showFilter && (
                <div className="px-4 py-2 bg-slate-800/30 border-b border-slate-700/40 flex items-center gap-2">
                  <Input
                    type="text"
                    value={jsonPathFilter}
                    onChange={(e) => setJsonPathFilter(e.target.value)}
                    placeholder="e.g., $.users[*].name or $.data"
                    className="w-64 text-xs font-mono h-7 bg-slate-800/50 border-slate-700/50 focus:border-primary"
                  />
                  {jsonPathFilter && (
                    <Button
                      onClick={() => {
                        setJsonPathFilter('');
                        setJsonPathError('');
                      }}
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 hover:bg-destructive/30 text-destructive hover:text-destructive/80 transition-colors"
                      title="Clear filter"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                  {jsonPathError && (
                    <p className="text-xs text-red-400 font-medium ml-auto">{jsonPathError}</p>
                  )}
                </div>
              )}
            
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
              <div className="px-4 py-2 bg-slate-800/50 border-b border-slate-700/50 flex items-center gap-3">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">View:</span>
                <div className="flex gap-0 bg-slate-800/30 rounded p-0 border border-slate-700/30">
                    <Button
                      onClick={() => setHeadersViewFormat('table')}
                      variant={headersViewFormat === 'table' ? 'default' : 'ghost'}
                      size="sm"
                      className={cn(
                        "text-xs font-medium px-2.5 py-1 rounded-sm transition-all h-7",
                        headersViewFormat === 'table'
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-slate-700/40"
                      )}
                    >
                      Table
                    </Button>
                    <Button
                      onClick={() => setHeadersViewFormat('list')}
                      variant={headersViewFormat === 'list' ? 'default' : 'ghost'}
                      size="sm"
                      className={cn(
                        "text-xs font-medium px-2.5 py-1 rounded-sm transition-all h-7",
                        headersViewFormat === 'list'
                          ? "bg-primary text-primary-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground hover:bg-slate-700/40"
                      )}
                    >
                      List
                    </Button>
                  </div>
              </div>
              {!responseData.headers || Object.entries(responseData.headers).length === 0 ? (
                <p className="text-muted-foreground italic p-4">No headers</p>
              ) : headersViewFormat === 'list' ? (
                // List View
                <div className="space-y-2 p-3">
                  {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value]) => (
                    <div key={key} className="pb-3 border-b border-slate-700/40 last:border-b-0">
                      <div className="text-sm font-semibold text-blue-300 mb-1">{key}</div>
                      <div className="break-all text-muted-foreground font-mono text-xs bg-slate-800/40 p-2 rounded border border-slate-700/20">{value}</div>
                    </div>
                  ))}
                </div>
              ) : (
                // Table View
                <div className="space-y-1 p-0">
                  <div className="grid grid-cols-2 gap-0 p-4 bg-slate-800/60 border-b border-slate-700/50 font-bold text-sm sticky top-0 z-10">
                    <div className="text-blue-300">Header</div>
                    <div className="text-blue-300">Value</div>
                  </div>
                  {(responseData.headers ? Object.entries(responseData.headers) : []).map(([key, value], index, arr) => (
                    <div key={key} className={cn("grid grid-cols-2 gap-0 p-4 text-sm", index < arr.length - 1 && "border-b border-slate-700/30")}>
                      <div className="text-blue-300 font-semibold truncate">{key}</div>
                      <div className="text-muted-foreground break-all font-mono text-xs">{value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'assertions' && (
          <div className="h-full overflow-auto scrollbar-thin">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-700/40">
                <h3 className="text-sm font-bold text-foreground">Assertion Results</h3>
                {responseData.assertions && (
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <span className="text-green-400 bg-green-500/10 px-2.5 py-1 rounded-full border border-green-500/20">
                      {responseData.assertions.filter(a => a.passed).length} passed
                    </span>
                    <span className="text-red-400 bg-red-500/10 px-2.5 py-1 rounded-full border border-red-500/20">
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
                        "p-3 rounded-md border",
                        assertion.passed
                          ? "bg-green-500/10 dark:bg-green-400/10 border-green-500/30 dark:border-green-400/30"
                          : "bg-red-500/10 dark:bg-red-400/10 border-red-500/30 dark:border-red-400/30"
                      )}
                    >
                      <div className="flex items-start gap-3">
                        {assertion.passed ? (
                          <CheckCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-green-500 dark:text-green-400" />
                        ) : (
                          <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-500 dark:text-red-400" />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span
                              className={cn(
                                "text-xs font-semibold px-2 py-0.5 rounded text-white",
                                assertion.passed ? "bg-green-500 dark:bg-green-600" : "bg-red-500 dark:bg-red-600"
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
                                  <span className="text-primary">
                                    {typeof assertion.expected === 'object'
                                      ? JSON.stringify(assertion.expected)
                                      : String(assertion.expected)}
                                  </span>
                                </div>
                              )}
                              {assertion.actual !== undefined && (
                                <div>
                                  <span className="text-muted-foreground">Actual: </span>
                                  <span className={assertion.passed ? "text-green-500 dark:text-green-400" : "text-red-500 dark:text-red-400"}>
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