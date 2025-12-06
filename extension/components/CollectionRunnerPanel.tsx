import React, { useState, useEffect, useRef } from 'react';
import { Play, StopCircle, RotateCcw, Download, ChevronDown, ChevronUp, CheckCircle, AlertCircle, Clock, ChevronRight, ArrowLeft, Loader2, Pause, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection } from '@pingpong/core';
import { CollectionRunner, CollectionRunnerOptions } from '../utils/collectionRunner';
import { VariableResolver, CookieJar } from '@pingpong/core';
import { v4 as uuidv4 } from 'uuid';

interface CollectionRunnerResult {
  id: string;
  collectionId: string;
  collectionName: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  totalRequests: number;
  passedRequests: number;
  failedRequests: number;
  results: RequestRunResult[];
  extractedVariables: Record<string, any>;
  status: 'running' | 'completed' | 'failed' | 'cancelled';
}

interface RequestRunResult {
  requestId: string;
  requestName: string;
  method: string;
  url: string;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number;
  size: number;
  passed: boolean;
  assertions: any[];
  extractedVariables?: Record<string, any>;
  error?: string;
}

interface CollectionRunnerPanelProps {
  collection: Collection;
  environment?: Record<string, any>;
  onClose?: () => void;
  onLoadRequest?: (request: any, response: any) => void;
}

export const CollectionRunnerPanel: React.FC<CollectionRunnerPanelProps> = ({
  collection,
  environment = {},
  onClose,
  onLoadRequest,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [result, setResult] = useState<CollectionRunnerResult | null>(null);
  const [expandedRequests, setExpandedRequests] = useState<Set<string>>(new Set());
  const [stopOnError, setStopOnError] = useState(false);
  const [delay, setDelay] = useState(0);
  const [currentRunningRequestId, setCurrentRunningRequestId] = useState<string | null>(null);
  const [runSettings, setRunSettings] = useState<{ stopOnError: boolean; delay: number } | null>(null);
  const [selectedRequests, setSelectedRequests] = useState<Set<string>>(new Set());
  const [showRequestSelection, setShowRequestSelection] = useState(false);
  const isCancelledRef = useRef(false);
  const isPausedRef = useRef(false);
  const runningRequestRef = useRef<HTMLDivElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to running request
  useEffect(() => {
    if (isRunning && currentRunningRequestId && runningRequestRef.current) {
      setTimeout(() => {
        runningRequestRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
      }, 100);
    }
  }, [currentRunningRequestId, isRunning]);

  const runCollection = async () => {
    setIsRunning(true);
    isCancelledRef.current = false;
    setRunSettings({ stopOnError, delay });
    
    // Initialize all requests in pending state
    const allRequests = flattenRequests(collection);
    const initialResults: RequestRunResult[] = allRequests.map((req) => ({
      requestId: req.id,
      requestName: req.name,
      method: req.method,
      url: req.url,
      status: 0,
      statusText: 'Pending',
      headers: {},
      body: '',
      time: 0,
      size: 0,
      passed: false,
      assertions: [],
    }));

    const initialResult: CollectionRunnerResult = {
      id: uuidv4(),
      collectionId: collection.id,
      collectionName: collection.name,
      startTime: Date.now(),
      totalRequests: allRequests.length,
      passedRequests: 0,
      failedRequests: 0,
      results: initialResults,
      extractedVariables: {},
      status: 'running',
    };

    setResult(initialResult);
    setCurrentRunningRequestId(allRequests.length > 0 ? allRequests[0].id : null);

    try {
      const runner = new CollectionRunner();
      const options: CollectionRunnerOptions = {
        stopOnError,
        environment,
        timeout: 30000,
        delay,
        onProgress: (result: any, index: number, total: number) => {
          // Check if cancelled
          if (isCancelledRef.current) {
            return;
          }
          
          // index is 1-based (number of completed requests)
          // The next request to run is at index (0-based)
          const nextRequestIndex = index < total ? index : null;
          const nextRequestId = nextRequestIndex !== null && allRequests[nextRequestIndex] 
            ? allRequests[nextRequestIndex].id 
            : null;
          setCurrentRunningRequestId(nextRequestId);
          
          // Update UI with progress
          setResult((prev: any) => {
            if (!prev) return null;
            const updatedResults = prev.results.map((r: any) =>
              r.requestId === result.requestId ? result : r
            );
            const passedCount = updatedResults.filter((r: any) => r.passed && r.status !== 0).length;
            const failedCount = updatedResults.filter((r: any) => !r.passed && r.status !== 0).length;
            return {
              ...prev,
              results: updatedResults,
              passedRequests: passedCount,
              failedRequests: failedCount,
            };
          });
        },
        onCancel: () => isCancelledRef.current,
      };

      const runResult = await runner.runCollection(collection, options);
      
      // Check if cancelled before updating result
      if (isCancelledRef.current) {
        setResult((prev: any) => {
          if (!prev) return null;
          // Mark all pending requests as cancelled
          const updatedResults = prev.results.map((reqResult: any) => {
            if (reqResult.status === 0 && reqResult.statusText === 'Pending') {
              return {
                ...reqResult,
                status: 0,
                statusText: 'Cancelled',
              };
            }
            return reqResult;
          });
          
          return {
            ...prev,
            status: 'cancelled',
            endTime: Date.now(),
            duration: Date.now() - prev.startTime,
            results: updatedResults,
          };
        });
        setCurrentRunningRequestId(null);
        // Don't show toast here - handleCancel already shows it
        return;
      }
      
      setResult({
        ...runResult as any,
        endTime: Date.now(),
        duration: Date.now() - initialResult.startTime,
        status: 'completed',
      });
      setCurrentRunningRequestId(null);
      
      // Scroll to top to show summary
      setTimeout(() => {
        resultsContainerRef.current?.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }, 100);
      
      toast.success(
        `Collection run completed: ${runResult.passedRequests}/${runResult.totalRequests} passed`
      );
    } catch (error) {
      console.error('Collection run failed:', error);
      setCurrentRunningRequestId(null);
      if (result && !isCancelledRef.current) {
        setResult({
          ...result,
          status: 'failed',
          endTime: Date.now(),
          duration: Date.now() - result.startTime,
        });
        toast.error(
          `Collection run failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handlePause = () => {
    isPausedRef.current = true;
    setIsPaused(true);
    toast('Collection run paused', {
      icon: '⏸️',
    });
  };

  const handleResume = () => {
    isPausedRef.current = false;
    setIsPaused(false);
    toast('Collection run resumed', {
      icon: '▶️',
    });
  };

  const handleCancel = () => {
    isCancelledRef.current = true;
    isPausedRef.current = false;
    setIsRunning(false);
    setIsPaused(false);
    setCurrentRunningRequestId(null);
    if (result) {
      // Mark all pending requests as cancelled
      const updatedResults = result.results.map((reqResult) => {
        if (reqResult.status === 0 && reqResult.statusText === 'Pending') {
          return {
            ...reqResult,
            status: 0,
            statusText: 'Cancelled',
          };
        }
        return reqResult;
      });
      
      setResult({
        ...result,
        status: 'cancelled',
        endTime: Date.now(),
        duration: Date.now() - result.startTime,
        results: updatedResults,
      });
    }
    toast('Collection run cancelled', {
      icon: '⚠️',
      style: {
        background: '#f59e0b',
        color: '#fff',
      },
    });
  };

  const retryFailed = async () => {
    if (!result) return;
    
    const failedRequests = result.results.filter(r => !r.passed && r.status !== 0);
    if (failedRequests.length === 0) {
      toast('No failed requests to retry');
      return;
    }
    
    // Reset only failed requests to pending
    const updatedResults = result.results.map((reqResult) => {
      if (!reqResult.passed && reqResult.status !== 0) {
        return {
          ...reqResult,
          status: 0,
          statusText: 'Pending',
          error: undefined,
        };
      }
      return reqResult;
    });
    
    setResult({
      ...result,
      results: updatedResults,
      status: 'running',
    });
    
    // Re-run the collection (it will skip already passed requests)
    runCollection();
  };

  const resetResults = () => {
    setResult(null);
    setExpandedRequests(new Set());
    setCurrentRunningRequestId(null);
    setRunSettings(null);
  };

  const exportResults = () => {
    if (!result || !runSettings) return;

    // Generate metadata-only export
    const exportData = {
      collectionName: collection.name,
      settings: {
        stopOnError: runSettings.stopOnError,
        delay: runSettings.delay,
        timeout: 30000,
      },
      requests: result.results.map((reqResult) => {
        const originalRequest = flattenRequests(collection).find(r => r.id === reqResult.requestId);
        return {
          name: reqResult.requestName,
          method: reqResult.method,
          url: reqResult.url,
          request: {
            headers: originalRequest?.headers || {},
            body: originalRequest?.body || undefined,
          },
          response: {
            status: reqResult.status,
            statusText: reqResult.statusText,
            headers: reqResult.headers,
            time: reqResult.time,
            size: reqResult.size,
            passed: reqResult.passed,
            error: reqResult.error || undefined,
          },
        };
      }),
    };

    const json = JSON.stringify(exportData, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${collection.name}-results-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Results exported');
  };


  const loadRequestResult = (reqResult: RequestRunResult) => {
    if (!onLoadRequest) return;
    
    // Find the original request from collection
    const originalRequest = flattenRequests(collection).find(r => r.id === reqResult.requestId);
    if (!originalRequest) return;

    const headersObj: Record<string, string> = {};
    if (reqResult.headers) {
      Object.entries(reqResult.headers).forEach(([key, val]) => {
        headersObj[key] = Array.isArray(val) ? val[0] : val;
      });
    }

    const requestData = {
      method: reqResult.method,
      url: reqResult.url,
      headers: headersObj,
      params: {},
      auth: { type: 'none' as const },
      body: originalRequest.body || '',
      requestSettings: {
        userAgent: 'Mozilla/5.0 (PingPong API Client)',
        followRedirects: true,
        httpVersion: '1.1' as const,
        timeout: 30000,
        autoSaveHistory: false, // Don't save to history
      }
    };

    // Only create responseData if the request has been executed (status > 0)
    // If status is 0, it means the request hasn't been executed yet (pending/cancelled)
    const responseData = reqResult.status > 0 ? {
      status: reqResult.status,
      statusText: reqResult.statusText,
      headers: reqResult.headers,
      body: reqResult.body,
      size: reqResult.size,
      time: reqResult.time,
    } : null;

    onLoadRequest(requestData, responseData);
  };

  const flattenRequests = (coll: Collection): any[] => {
    const requests: any[] = [...coll.requests];
    if (coll.folders) {
      coll.folders.forEach((folder) => {
        const flattenFolder = (f: any) => {
          requests.push(...f.requests);
          if (f.folders) {
            f.folders.forEach(flattenFolder);
          }
        };
        flattenFolder(folder);
      });
    }
    return requests;
  };

  const toggleExpanded = (requestId: string) => {
    const newExpanded = new Set(expandedRequests);
    if (newExpanded.has(requestId)) {
      newExpanded.delete(requestId);
    } else {
      newExpanded.add(requestId);
    }
    setExpandedRequests(newExpanded);
  };

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Header - Aligned with sidebar tabs */}
      <div
        className="flex-shrink-0 border-b"
        style={{ 
          borderColor: 'var(--border-color)',
          padding: '8px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        {/* Collection Name */}
        <div className="flex items-center gap-3">
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-md transition-colors flex-shrink-0"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
              title="Back to Collections"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <h2 className="text-lg font-semibold">{collection.name}</h2>
        </div>

        {/* Options */}
        {(!result || isRunning) && (
          <>
            <div>
              <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Options</span>
            </div>
            <div className="flex items-center gap-3">
              {/* Delay Input */}
              <div className="flex items-center gap-1">
                <label className="text-xs" style={{ color: 'var(--text-muted)' }}>Delay (ms):</label>
                <div className="flex items-center border rounded-md" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
                  <input
                    type="number"
                    min="0"
                    max="5000"
                    step="50"
                    value={delay}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(5000, Number(e.target.value) || 0));
                      setDelay(val);
                    }}
                    disabled={isRunning}
                    className="px-2 py-1 text-xs w-20 text-right border-0 outline-none"
                    style={{ 
                      backgroundColor: 'transparent', 
                      color: isRunning ? 'var(--text-muted)' : 'var(--text-primary)',
                      opacity: isRunning ? 0.5 : 1,
                      cursor: isRunning ? 'not-allowed' : 'text'
                    }}
                  />
                  <div className="flex flex-col border-l" style={{ borderColor: 'var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => setDelay(Math.min(5000, delay + 50))}
                      disabled={isRunning}
                      className="p-0.5 hover:bg-opacity-50 transition-colors"
                      style={{ 
                        color: isRunning ? 'var(--text-muted)' : 'var(--text-muted)',
                        opacity: isRunning ? 0.5 : 1,
                        cursor: isRunning ? 'not-allowed' : 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        if (!isRunning) {
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isRunning) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }
                      }}
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDelay(Math.max(0, delay - 50))}
                      disabled={isRunning}
                      className="p-0.5 hover:bg-opacity-50 transition-colors"
                      style={{ 
                        color: isRunning ? 'var(--text-muted)' : 'var(--text-muted)',
                        opacity: isRunning ? 0.5 : 1,
                        cursor: isRunning ? 'not-allowed' : 'pointer'
                      }}
                      onMouseEnter={(e) => {
                        if (!isRunning) {
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isRunning) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }
                      }}
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Stop on Error Checkbox */}
              <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ opacity: isRunning ? 0.5 : 1, cursor: isRunning ? 'not-allowed' : 'pointer' }}>
                <input
                  type="checkbox"
                  checked={stopOnError}
                  onChange={(e) => setStopOnError(e.target.checked)}
                  disabled={isRunning}
                  className="w-4 h-4 rounded"
                />
                <span>Stop on error</span>
              </label>
            </div>

            {/* Run/Pause/Resume/Cancel Buttons - Full Width */}
            <div className="w-full flex gap-2">
              {!isRunning && (
                <button
                  onClick={runCollection}
                  className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                  style={{ backgroundColor: '#10b981', color: 'white' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#059669';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#10b981';
                  }}
                >
                  <Play className="w-3 h-3" />
                  Run
                </button>
              )}

              {isRunning && !isPaused && (
                <>
                  <button
                    onClick={handlePause}
                    className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                    style={{ backgroundColor: '#f59e0b', color: 'white' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#d97706';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#f59e0b';
                    }}
                  >
                    <Pause className="w-3 h-3" />
                    Pause
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                    style={{ backgroundColor: '#ef4444', color: 'white' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#dc2626';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ef4444';
                    }}
                  >
                    <StopCircle className="w-3 h-3" />
                    Cancel
                  </button>
                </>
              )}

              {isRunning && isPaused && (
                <>
                  <button
                    onClick={handleResume}
                    className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                    style={{ backgroundColor: '#10b981', color: 'white' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#059669';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#10b981';
                    }}
                  >
                    <Play className="w-3 h-3" />
                    Resume
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                    style={{ backgroundColor: '#ef4444', color: 'white' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = '#dc2626';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = '#ef4444';
                    }}
                  >
                    <StopCircle className="w-3 h-3" />
                    Cancel
                  </button>
                </>
              )}
            </div>
          </>
        )}

        {/* Results Actions */}
        {result && !isRunning && (
          <div className="space-y-2 w-full">
            <div className="flex items-center gap-2">
              <button
                onClick={exportResults}
                className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                style={{ backgroundColor: '#60a5fa', color: 'white' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#3b82f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#60a5fa';
                }}
              >
                <Download className="w-3 h-3" />
                Export
              </button>
              <button
                onClick={resetResults}
                className="flex-1 px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>
            {result.failedRequests > 0 && (
              <button
                onClick={retryFailed}
                className="w-full px-3 py-1.5 text-xs rounded-md transition-colors flex items-center justify-center gap-1"
                style={{ backgroundColor: '#f59e0b', color: 'white' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#d97706';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#f59e0b';
                }}
              >
                <RefreshCw className="w-3 h-3" />
                Retry {result.failedRequests} Failed Request{result.failedRequests !== 1 ? 's' : ''}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results */}
      <div ref={resultsContainerRef} className="flex-1 overflow-y-auto scrollbar-thin">
        {!result && !isRunning && (
          <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <p className="text-sm">Click "Run" to execute the collection</p>
            <p className="text-xs mt-2">All requests will be executed in order</p>
          </div>
        )}


        {result && (
          <div className="p-6 space-y-4">
            {/* Summary */}
            <div
              className="p-4 rounded-md border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="grid grid-cols-4 gap-4">
                <div className="flex flex-col">
                  <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    Total
                  </p>
                  <p className="text-lg font-bold">{result.totalRequests}</p>
                </div>
                <div className="flex flex-col">
                  <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    Passed
                  </p>
                  <p className="text-lg font-bold" style={{ color: '#10b981' }}>
                    {result.passedRequests}
                  </p>
                </div>
                <div className="flex flex-col">
                  <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    Failed
                  </p>
                  <p className="text-lg font-bold" style={{ color: '#ef4444' }}>
                    {result.failedRequests}
                  </p>
                </div>
                <div className="flex flex-col">
                  <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                    Duration
                  </p>
                  <p className="text-lg font-bold">
                    {result.duration ? `${(result.duration / 1000).toFixed(2)}s` : '-'}
                  </p>
                </div>
              </div>
            </div>


            {/* Requests Results */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Request Results</h3>
              {result.results.map((reqResult, index) => {
                const isPending = reqResult.status === 0 && reqResult.statusText === 'Pending';
                const isCancelled = reqResult.status === 0 && reqResult.statusText === 'Cancelled';
                const isCurrentlyRunning = isRunning && currentRunningRequestId === reqResult.requestId;
                const isCompleted = reqResult.status !== 0 && reqResult.statusText !== 'Pending' && reqResult.statusText !== 'Cancelled';
                const borderColor = isPending 
                  ? 'var(--border-color)' 
                  : isCancelled
                    ? '#f59e0b'
                    : reqResult.passed 
                      ? '#10b981' 
                      : '#ef4444';
                const bgColor = isPending
                  ? 'var(--bg-secondary)'
                  : isCancelled
                    ? 'rgba(245, 158, 11, 0.1)'
                    : reqResult.passed
                      ? 'rgba(16, 185, 129, 0.1)'
                      : 'rgba(239, 68, 68, 0.1)';

                return (
                  <div
                    key={reqResult.requestId}
                    ref={isCurrentlyRunning ? runningRequestRef : null}
                    className="rounded-md border overflow-hidden"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor,
                    }}
                  >
                    {/* Request Header */}
                    <div
                      className="px-4 py-3 flex items-start gap-2 cursor-pointer hover:opacity-75 transition-opacity"
                      onClick={() => {
                        if (isCompleted) {
                          loadRequestResult(reqResult);
                        }
                      }}
                      style={{
                        backgroundColor: bgColor,
                      }}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        {isCurrentlyRunning ? (
                          <Loader2 className="w-4 h-4 flex-shrink-0 mt-0.5 animate-spin" style={{ color: '#60a5fa' }} />
                        ) : isPending ? (
                          <Clock className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                        ) : isCancelled ? (
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#f59e0b' }} />
                        ) : reqResult.passed ? (
                          <CheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
                        ) : (
                          <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#ef4444' }} />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                              {reqResult.method}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--text-primary)' }}>
                              {reqResult.requestName}
                            </p>
                            {isCompleted && (
                              <>
                                <p className="text-xs" style={{ color: reqResult.passed ? '#10b981' : '#ef4444' }}>
                                  {reqResult.status}
                                </p>
                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                  {reqResult.time}ms
                                </p>
                              </>
                            )}
                            {isPending && (
                              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                Pending
                              </p>
                            )}
                            {isCancelled && (
                              <p className="text-xs" style={{ color: '#f59e0b' }}>
                                Cancelled
                              </p>
                            )}
                            {isCurrentlyRunning && (
                              <p className="text-xs" style={{ color: '#60a5fa' }}>
                                Running...
                              </p>
                            )}
                          </div>
                          <p className="text-xs truncate pr-6" style={{ color: 'var(--text-muted)' }}>
                            {reqResult.url}
                          </p>
                        </div>
                      </div>

                      {isCompleted && (
                        <ChevronRight className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                      )}
                    </div>

                  {/* Request Details */}
                  {expandedRequests.has(reqResult.requestId) && (
                    <div
                      className="px-4 py-3 space-y-3 border-t"
                      style={{ borderColor: 'var(--border-color)' }}
                    >
                      {/* Status */}
                      <div>
                        <p className="text-xs font-semibold mb-1">Status</p>
                        <p className="text-xs font-mono">{reqResult.status} {reqResult.statusText}</p>
                      </div>

                      {/* Response Time */}
                      <div>
                        <p className="text-xs font-semibold mb-1 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Response Time
                        </p>
                        <p className="text-xs font-mono">{reqResult.time}ms</p>
                      </div>

                      {/* Size */}
                      <div>
                        <p className="text-xs font-semibold mb-1">Size</p>
                        <p className="text-xs font-mono">{(reqResult.size / 1024).toFixed(2)} KB</p>
                      </div>

                      {/* Assertions */}
                      {reqResult.assertions && reqResult.assertions.length > 0 && (
                        <div>
                          <p className="text-xs font-semibold mb-1">Assertions</p>
                          <div className="space-y-1">
                            {reqResult.assertions.map((assertion: any, idx: number) => (
                              <div
                                key={idx}
                                className="text-xs flex items-start gap-2 p-2 rounded"
                                style={{
                                  backgroundColor: assertion.passed
                                    ? 'rgba(16, 185, 129, 0.1)'
                                    : 'rgba(239, 68, 68, 0.1)',
                                }}
                              >
                                {assertion.passed ? (
                                  <CheckCircle className="w-3 h-3 mt-0.5" style={{ color: '#10b981' }} />
                                ) : (
                                  <AlertCircle className="w-3 h-3 mt-0.5" style={{ color: '#ef4444' }} />
                                )}
                                <span>{assertion.message}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Extracted Variables */}
                      {reqResult.extractedVariables && Object.keys(reqResult.extractedVariables).length > 0 && (
                        <div>
                          <p className="text-xs font-semibold mb-1">Extracted Variables</p>
                          <div className="space-y-1">
                            {Object.entries(reqResult.extractedVariables).map(([key, value]) => (
                              <div key={key} className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                                ${key} = {String(value)}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Error */}
                      {reqResult.error && (
                        <div>
                          <p className="text-xs font-semibold mb-1" style={{ color: '#ef4444' }}>
                            Error
                          </p>
                          <p className="text-xs" style={{ color: '#fca5a5' }}>
                            {reqResult.error}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionRunnerPanel;

