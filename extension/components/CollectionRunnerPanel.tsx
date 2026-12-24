import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Play, StopCircle, RotateCcw, Download, ChevronDown, ChevronUp, CheckCircle, AlertCircle, Clock, ChevronRight, ArrowLeft, Loader2, Pause, RefreshCw, Folder, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection } from '@pingpong-js/core';
import { CollectionRunner, CollectionRunnerOptions } from '../utils/collectionRunner';
import { v4 as uuidv4 } from 'uuid';
import { useEnvironmentsContext } from '../contexts/AppStateContext';
import { allRequests, foldersIn, requestsIn, toRequestData } from '../utils/project';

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
  onClose?: () => void;
  onLoadRequest?: (request: any, response: any, collectionId?: string, requestId?: string, requestName?: string) => void;
}

export const CollectionRunnerPanel: React.FC<CollectionRunnerPanelProps> = ({
  collection,
  onClose,
  onLoadRequest,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [result, setResult] = useState<CollectionRunnerResult | null>(null);
  const [expandedRequests, setExpandedRequests] = useState<Set<string>>(new Set());
  const [stopOnError, setStopOnError] = useState(false);
  const [delay, setDelay] = useState(0);
  const [runningIndex, setRunningIndex] = useState<number | null>(null);
  const { environments, activeEnvironment } = useEnvironmentsContext();
  const suites = useMemo(() => CollectionRunner.suitesOf(collection), [collection]);
  const [suite, setSuite] = useState('');
  const [runSettings, setRunSettings] = useState<{ stopOnError: boolean; delay: number; parallel: boolean; maxConcurrent: number } | null>(null);
  const [selectedRequests, setSelectedRequests] = useState<Set<string>>(new Set());
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [isParallel, setIsParallel] = useState(false);
  const [maxConcurrent, setMaxConcurrent] = useState(5);
  const isCancelledRef = useRef(false);
  const runnerRef = useRef<CollectionRunner | null>(null);
  const requestsRef = useRef<any[]>([]);
  const isPausedRef = useRef(false);
  const runningRequestRef = useRef<HTMLDivElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  // Initialize selected requests with all requests
  useEffect(() => {
    setSelectedRequests(new Set(allRequests(collection).map(r => r.id)));
  }, [collection]);

  // Auto-scroll to running request
  useEffect(() => {
    if (isRunning && runningIndex !== null && runningRequestRef.current) {
      setTimeout(() => {
        runningRequestRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest'
        });
      }, 100);
    }
  }, [runningIndex, isRunning]);

  /** Runs the requests at these positions of the result list, and shows each result as it arrives */
  const runRequests = async (initial: CollectionRunnerResult, positions: number[]) => {
    const runner = runnerRef.current!;
    const requests = requestsRef.current;
    const results = [...initial.results];
    const show = (changes: Partial<CollectionRunnerResult> = {}) => {
      if (isCancelledRef.current) return;
      const passedRequests = results.filter(({ passed }) => passed).length;
      const finished = results.filter(({ statusText }) => !['Pending', 'Cancelled', 'Skipped'].includes(statusText)).length;
      setResult({ ...initial, results: [...results], passedRequests, failedRequests: finished - passedRequests, ...changes });
    };
    const control = { onCancel: () => isCancelledRef.current, onPause: () => isPausedRef.current };

    setIsRunning(true);
    show();
    try {
      if (isParallel && !suite) {
        for (let i = 0; i < positions.length && !isCancelledRef.current; i += maxConcurrent) {
          if (delay > 0 && i > 0) await new Promise(resolve => setTimeout(resolve, delay));
          setRunningIndex(positions[i]);
          await Promise.all(positions.slice(i, i + maxConcurrent).map(position =>
            runner.runCollection([requests[position]], {
              ...control,
              onProgress: (progress) => {
                results[position] = progress as RequestRunResult;
                show();
              },
            })
          ));
        }
      } else {
        setRunningIndex(positions[0]);
        await runner.runCollection(positions.map(position => requests[position]), {
          ...control,
          stopOnError: suite ? suites.get(suite)?.onFailure !== 'continue' : stopOnError,
          delay,
          onProgress: (progress, done) => {
            results[positions[done - 1]] = progress as RequestRunResult;
            setRunningIndex(positions[done] ?? null);
            show();
          },
        });
      }
      if (isCancelledRef.current) return;
      results.forEach((item, i) => {
        if (item.statusText === 'Pending') results[i] = { ...item, statusText: 'Skipped' };
      });
      const endTime = Date.now();
      show({ status: 'completed', endTime, duration: endTime - initial.startTime });
      setTimeout(() => resultsContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' }), 100);
      const passed = results.filter(item => item.passed).length;
      (passed === results.length ? toast.success : toast.error)(`${passed} of ${results.length} requests passed`);
    } finally {
      setRunningIndex(null);
      setIsRunning(false);
    }
  };

  const runCollection = async () => {
    isCancelledRef.current = false;
    setRunSettings({ stopOnError, delay, parallel: isParallel, maxConcurrent });
    try {
      const runner = new CollectionRunner(collection, { environments, activeEnvironment, suite: suite || undefined });
      runnerRef.current = runner;
      requestsRef.current = suite ? runner.suiteRequests() : allRequests(collection).filter(req => selectedRequests.has(req.id));
    } catch (error) {
      toast.error(`Can't run this collection: ${error instanceof Error ? error.message : String(error)}`);
      return;
    }
    const requests = requestsRef.current;
    if (requests.length === 0) {
      toast.error('No requests selected');
      return;
    }
    await runRequests({
      id: uuidv4(),
      collectionId: collection.id,
      collectionName: collection.name,
      startTime: Date.now(),
      totalRequests: requests.length,
      passedRequests: 0,
      failedRequests: 0,
      results: requests.map((req) => ({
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
      })),
      extractedVariables: {},
      status: 'running',
    }, requests.map((_, i) => i));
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
    setRunningIndex(null);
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
    const failed = result.results.flatMap((r, i) => (!r.passed && !['Pending', 'Cancelled'].includes(r.statusText) ? [i] : []));
    if (failed.length === 0) {
      toast('No failed requests to retry');
      return;
    }
    isCancelledRef.current = false;
    isPausedRef.current = false;
    setIsPaused(false);
    // The same runner, so requests still have what earlier ones extracted
    await runRequests({
      ...result,
      startTime: Date.now(),
      status: 'running',
      results: result.results.map((r, i) => (failed.includes(i) ? { ...r, status: 0, statusText: 'Pending', error: undefined, assertions: [] } : r)),
    }, failed);
  };

  const resetResults = () => {
    setResult(null);
    setExpandedRequests(new Set());
    setRunningIndex(null);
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
        const originalRequest = allRequests(collection).find(r => r.id === reqResult.requestId);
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
    const originalRequest = allRequests(collection).find(r => r.id === reqResult.requestId);
    if (!originalRequest) return;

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

    onLoadRequest(toRequestData(originalRequest), responseData, collection.id, originalRequest.id, originalRequest.name);
  };

  // Helper to get all request IDs from a folder (recursively)
  const getFolderRequestIds = (folder: any): string[] => allRequests(folder).map(({ id }) => id);

  // Check if all requests in a folder are selected
  const isFolderFullySelected = (folder: any): boolean => {
    const folderRequestIds = getFolderRequestIds(folder);
    return folderRequestIds.length > 0 && folderRequestIds.every(id => selectedRequests.has(id));
  };

  // Check if some (but not all) requests in a folder are selected
  const isFolderPartiallySelected = (folder: any): boolean => {
    const folderRequestIds = getFolderRequestIds(folder);
    const selectedCount = folderRequestIds.filter(id => selectedRequests.has(id)).length;
    return selectedCount > 0 && selectedCount < folderRequestIds.length;
  };

  // Toggle folder selection
  const toggleFolderSelection = (folder: any) => {
    const folderRequestIds = getFolderRequestIds(folder);
    const isFullySelected = isFolderFullySelected(folder);
    
    const newSelected = new Set(selectedRequests);
    if (isFullySelected) {
      folderRequestIds.forEach(id => newSelected.delete(id));
    } else {
      folderRequestIds.forEach(id => newSelected.add(id));
    }
    setSelectedRequests(newSelected);
  };

  // Toggle folder expand/collapse
  const toggleFolderExpand = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // Helper to get method color
  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: '#10b981',
      POST: '#3b82f6',
      PUT: '#f59e0b',
      PATCH: '#8b5cf6',
      DELETE: '#ef4444',
      HEAD: '#6b7280',
      OPTIONS: '#06b6d4'
    };
    return colors[method] || '#6b7280';
  };

  // Render folder tree with checkboxes
  const renderFolderTree = (folders: any[], depth: number = 0): JSX.Element[] => {
    if (!folders || folders.length === 0) return [];

    return folders.map((folder: any) => {
      const isExpanded = expandedFolders.has(folder.id);
      const isFullySelected = isFolderFullySelected(folder);
      const isPartiallySelected = isFolderPartiallySelected(folder);
      const paddingLeft = depth * 16 + 8;

      return (
        <div key={folder.id}>
          {/* Folder Header */}
          <label
            className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors"
            style={{ 
              paddingLeft: `${paddingLeft}px`,
              backgroundColor: isFullySelected ? 'var(--bg-tertiary)' : 'transparent'
            }}
            onMouseEnter={(e) => {
              if (!isFullySelected) {
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }
            }}
            onMouseLeave={(e) => {
              if (!isFullySelected) {
                e.currentTarget.style.backgroundColor = 'transparent';
              }
            }}
          >
            <input
              type="checkbox"
              checked={isFullySelected}
              ref={(el) => {
                if (el) el.indeterminate = isPartiallySelected && !isFullySelected;
              }}
              onChange={(e) => {
                e.stopPropagation();
                toggleFolderSelection(folder);
              }}
              className="rounded cursor-pointer flex-shrink-0"
            />
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFolderExpand(folder.id);
              }}
              className="p-0 flex-shrink-0"
              type="button"
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              )}
            </button>
            {isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#f59e0b' }} />
            ) : (
              <Folder className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#f59e0b' }} />
            )}
            <span className="text-xs font-medium flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
              {folder.name}
            </span>
            <span className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>
              {getFolderRequestIds(folder).filter(id => selectedRequests.has(id)).length}/{getFolderRequestIds(folder).length}
            </span>
          </label>

          {/* Folder Contents (when expanded) */}
          {isExpanded && (
            <div>
              {/* Requests in this folder */}
              {requestsIn(folder).map((request: any) => (
                <label
                  key={request.id}
                  className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors"
                  style={{ 
                    paddingLeft: `${paddingLeft + 24}px`,
                    backgroundColor: selectedRequests.has(request.id) ? 'var(--bg-tertiary)' : 'transparent'
                  }}
                  onMouseEnter={(e) => {
                    if (!selectedRequests.has(request.id)) {
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!selectedRequests.has(request.id)) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedRequests.has(request.id)}
                    onChange={(e) => {
                      const newSelected = new Set(selectedRequests);
                      if (e.target.checked) {
                        newSelected.add(request.id);
                      } else {
                        newSelected.delete(request.id);
                      }
                      setSelectedRequests(newSelected);
                    }}
                    className="rounded cursor-pointer flex-shrink-0"
                  />
                  <span 
                    className="text-xs font-medium flex-shrink-0" 
                    style={{ color: getMethodColor(request.method) }}
                  >
                    {request.method}
                  </span>
                  <span className="text-xs truncate flex-1" style={{ color: 'var(--text-primary)' }}>
                    {request.name}
                  </span>
                </label>
              ))}

              {/* Nested folders */}
              {renderFolderTree(foldersIn(folder), depth + 1)}
            </div>
          )}
        </div>
      );
    });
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
      {/* Header */}
      <div
        className="px-6 py-4 border-b flex-shrink-0"
        style={{ borderColor: 'var(--border-color)' }}
      >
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
          <h2 className="text-base font-semibold truncate flex-1">{collection.name}</h2>
          <div 
            className="text-xs px-2 py-1 rounded flex-shrink-0" 
            style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}
          >
            {!result && !isRunning ? `${selectedRequests.size}/${allRequests(collection).length} Selected` : `${allRequests(collection).length} ${allRequests(collection).length !== 1 ? 'Requests' : 'Request'}`}
          </div>
        </div>
      </div>

      {/* Summary Section - Sticky at top when results exist */}
      {result && (
        <div 
          className="sticky top-0 z-10 px-6 pt-4 pb-3 border-b"
          style={{
            backgroundColor: 'var(--bg-primary)',
            borderColor: 'var(--border-color)',
          }}
        >
          <div
            className="p-4 rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
            }}
          >
            <h3 className="text-sm font-semibold mb-3">Summary</h3>
            <div className="grid grid-cols-4 gap-4">
              <div className="flex flex-col">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Total Requests
                </p>
                <p className="text-2xl font-bold">{result.totalRequests}</p>
              </div>
              <div className="flex flex-col">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Passed
                </p>
                <p className="text-2xl font-bold" style={{ color: '#10b981' }}>
                  {result.passedRequests}
                </p>
              </div>
              <div className="flex flex-col">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Failed
                </p>
                <p className="text-2xl font-bold" style={{ color: '#ef4444' }}>
                  {result.failedRequests}
                </p>
              </div>
              <div className="flex flex-col">
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                  Duration
                </p>
                <p className="text-2xl font-bold">
                  {result.duration ? `${(result.duration / 1000).toFixed(2)}s` : '-'}
                </p>
              </div>
            </div>

            {/* Assertions Summary */}
            {(() => {
              const totalAssertions = result.results.reduce((sum, req) => 
                sum + (req.assertions?.length || 0), 0
              );
              const passedAssertions = result.results.reduce((sum, req) => 
                sum + (req.assertions?.filter((a: any) => a.passed).length || 0), 0
              );
              const failedAssertions = totalAssertions - passedAssertions;
              
              if (totalAssertions > 0) {
                return (
                  <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
                    <h4 className="text-xs font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>
                      Assertions
                    </h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="flex flex-col">
                        <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                          Total
                        </p>
                        <p className="text-xl font-bold">{totalAssertions}</p>
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                          Passed
                        </p>
                        <div className="flex items-center gap-2">
                          <CheckCircle className="w-4 h-4" style={{ color: '#10b981' }} />
                          <p className="text-xl font-bold" style={{ color: '#10b981' }}>
                            {passedAssertions}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-col">
                        <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>
                          Failed
                        </p>
                        <div className="flex items-center gap-2">
                          <AlertCircle className="w-4 h-4" style={{ color: '#ef4444' }} />
                          <p className="text-xl font-bold" style={{ color: '#ef4444' }}>
                            {failedAssertions}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            })()}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="flex-1 overflow-y-auto scrollbar-thin" style={{ paddingBottom: '80px' }}>
        {!result && !isRunning && (
          <div className="px-6 py-4">
            {/* Options Section */}
            <div
              className="p-4 rounded-md border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <h3 className="text-sm font-semibold mb-3">Options</h3>
              <div className="space-y-3">
                {suites.size > 0 && (
                  <div className="flex items-center gap-3">
                    <label htmlFor="run-suite" className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)', width: '100px' }}>
                      Run:
                    </label>
                    <select
                      id="run-suite"
                      value={suite}
                      onChange={(e) => setSuite(e.target.value)}
                      className="px-3 py-2 text-xs rounded-md border flex-1 max-w-xs"
                      style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                    >
                      <option value="">Selected requests</option>
                      {[...suites].map(([path, { info }]) => <option key={path} value={path}>Suite: {info.name}</option>)}
                    </select>
                  </div>
                )}

                {/* Delay Input */}
                <div className="flex items-center gap-3">
                  <label className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)', width: '100px' }}>
                    Delay (ms):
                  </label>
                  <div className="flex items-center border rounded-md flex-1 max-w-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-primary)' }}>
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
                      className="px-3 py-1.5 text-xs flex-1 border-0 outline-none"
                      style={{ 
                        backgroundColor: 'transparent', 
                        color: 'var(--text-primary)',
                      }}
                    />
                    <div className="flex flex-col border-l" style={{ borderColor: 'var(--border-color)' }}>
                      <button
                        type="button"
                        onClick={() => setDelay(Math.min(5000, delay + 50))}
                        className="p-1 hover:bg-opacity-50 transition-colors"
                        style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }}
                      >
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDelay(Math.max(0, delay - 50))}
                        className="p-1 hover:bg-opacity-50 transition-colors border-t"
                        style={{ 
                          color: 'var(--text-muted)',
                          borderColor: 'var(--border-color)',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-muted)';
                        }}
                      >
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>

                {!suite && (<>
                {/* Run in Parallel */}
                <div className="flex items-center gap-3">
                  <label className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)', width: '100px' }}>
                    Run in parallel:
                  </label>
                  <input
                    type="checkbox"
                    id="run-parallel"
                    checked={isParallel}
                    onChange={(e) => setIsParallel(e.target.checked)}
                    className="rounded cursor-pointer"
                  />
                </div>

                {/* Max Concurrent Requests - Only show when parallel is enabled */}
                {isParallel && (
                  <div className="flex items-center gap-3">
                    <label className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)', width: '100px' }}>
                      Max concurrent:
                    </label>
                    <div className="flex items-center border rounded-md flex-1 max-w-xs" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-primary)' }}>
                      <input
                        type="number"
                        min="1"
                        max="20"
                        value={maxConcurrent}
                        onChange={(e) => {
                          const val = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                          setMaxConcurrent(val);
                        }}
                        className="px-3 py-1.5 text-xs flex-1 border-0 outline-none"
                        style={{ 
                          backgroundColor: 'transparent', 
                          color: 'var(--text-primary)',
                        }}
                      />
                      <div className="flex flex-col border-l" style={{ borderColor: 'var(--border-color)' }}>
                        <button
                          type="button"
                          onClick={() => setMaxConcurrent(Math.min(20, maxConcurrent + 1))}
                          className="p-1 hover:bg-opacity-50 transition-colors"
                          style={{ color: 'var(--text-muted)' }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                            e.currentTarget.style.color = 'var(--text-primary)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'var(--text-muted)';
                          }}
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMaxConcurrent(Math.max(1, maxConcurrent - 1))}
                          className="p-1 hover:bg-opacity-50 transition-colors border-t"
                          style={{ 
                            color: 'var(--text-muted)',
                            borderColor: 'var(--border-color)',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                            e.currentTarget.style.color = 'var(--text-primary)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'var(--text-muted)';
                          }}
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Stop on Error - Disable in parallel mode */}
                <div className="flex items-center gap-3">
                  <label className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)', width: '100px' }}>
                    Stop on error:
                  </label>
                  <input
                    type="checkbox"
                    id="stop-on-error"
                    checked={stopOnError}
                    onChange={(e) => setStopOnError(e.target.checked)}
                    disabled={isParallel}
                    className="rounded cursor-pointer disabled:opacity-50"
                  />
                  {isParallel && (
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      (disabled in parallel mode)
                    </span>
                  )}
                </div>
                </>)}
              </div>
            </div>

            {!suite && (<>
            {/* Request Selection */}
            <div
              className="p-4 rounded-md border mt-4"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">
                  Requests ({selectedRequests.size}/{allRequests(collection).length})
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setSelectedRequests(new Set(allRequests(collection).map(r => r.id)));
                    }}
                    className="text-xs px-2 py-1 rounded transition-colors"
                    style={{ 
                      color: 'var(--text-muted)',
                      backgroundColor: 'var(--bg-tertiary)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--text-primary)';
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--text-muted)';
                      e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    }}
                  >
                    Select All
                  </button>
                  <button
                    onClick={() => setSelectedRequests(new Set())}
                    className="text-xs px-2 py-1 rounded transition-colors"
                    style={{ 
                      color: 'var(--text-muted)',
                      backgroundColor: 'var(--bg-tertiary)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.color = 'var(--text-primary)';
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.color = 'var(--text-muted)';
                      e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    }}
                  >
                    Deselect All
                  </button>
                </div>
              </div>
              <div className="space-y-1 max-h-64 overflow-y-auto scrollbar-thin">
                {/* Root level folders */}
                {renderFolderTree(foldersIn(collection), 0)}
                
                {/* Root level requests (not in folders) */}
                {requestsIn(collection).map((req) => (
                  <label
                    key={req.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors"
                    style={{ backgroundColor: selectedRequests.has(req.id) ? 'var(--bg-tertiary)' : 'transparent' }}
                    onMouseEnter={(e) => {
                      if (!selectedRequests.has(req.id)) {
                        e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!selectedRequests.has(req.id)) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={selectedRequests.has(req.id)}
                      onChange={(e) => {
                        const newSelected = new Set(selectedRequests);
                        if (e.target.checked) {
                          newSelected.add(req.id);
                        } else {
                          newSelected.delete(req.id);
                        }
                        setSelectedRequests(newSelected);
                      }}
                      className="rounded cursor-pointer flex-shrink-0"
                    />
                    <span className="text-xs font-medium" style={{ color: getMethodColor(req.method) }}>
                      {req.method}
                    </span>
                    <span className="text-xs truncate flex-1" style={{ color: 'var(--text-primary)' }}>
                      {req.name}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            </>)}

            {/* Empty State Message */}
            <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <p className="text-sm">Click "Run" to execute all requests in this collection</p>
              <p className="text-xs mt-2">Results will be displayed here</p>
            </div>
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="px-6 py-4">
            {/* Requests Results */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Request Results</h3>
              {result.results.map((reqResult, index) => {
                const isPending = reqResult.status === 0 && reqResult.statusText === 'Pending';
                const isCancelled = reqResult.status === 0 && ['Cancelled', 'Skipped'].includes(reqResult.statusText);
                const isCurrentlyRunning = isRunning && runningIndex === index;
                const isCompleted = !isPending && !isCancelled;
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
                    key={index}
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
                          toggleExpanded(reqResult.requestId);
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
                                  {reqResult.status || reqResult.statusText}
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
                                {reqResult.statusText}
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
                        expandedRequests.has(reqResult.requestId) ? (
                          <ChevronDown className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                        ) : (
                          <ChevronRight className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: 'var(--text-muted)' }} />
                        )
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

      {/* Sticky Action Footer */}
      <div 
        className="flex-shrink-0 border-t px-6 py-3" 
        style={{ 
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--bg-primary)',
          boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)'
        }}
      >
        {/* Run Button (Initial State) */}
        {!isRunning && !result && (
          <button
            onClick={runCollection}
            className="w-full px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2"
            style={{ backgroundColor: '#10b981', color: 'white' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#059669';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = '#10b981';
            }}
          >
            <Play className="w-4 h-4" />
            Run Collection
          </button>
        )}

        {/* Pause/Cancel Buttons (Running State) */}
        {isRunning && !isPaused && (
          <div className="flex gap-3">
            <button
              onClick={handlePause}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2"
              style={{ backgroundColor: '#f59e0b', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#d97706';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#f59e0b';
              }}
            >
              <Pause className="w-4 h-4" />
              Pause
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 border"
              style={{ 
                backgroundColor: 'transparent', 
                color: 'var(--text-primary)',
                borderColor: 'var(--border-color)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <StopCircle className="w-4 h-4" />
              Cancel
            </button>
          </div>
        )}

        {/* Resume/Cancel Buttons (Paused State) */}
        {isRunning && isPaused && (
          <div className="flex gap-3">
            <button
              onClick={handleResume}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2"
              style={{ backgroundColor: '#10b981', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#059669';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#10b981';
              }}
            >
              <Play className="w-4 h-4" />
              Resume
            </button>
            <button
              onClick={handleCancel}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 border"
              style={{ 
                backgroundColor: 'transparent', 
                color: 'var(--text-primary)',
                borderColor: 'var(--border-color)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <StopCircle className="w-4 h-4" />
              Cancel
            </button>
          </div>
        )}

        {/* Export/Reset Buttons (Completed State) */}
        {result && !isRunning && (
          <div className="flex gap-3">
            <button
              onClick={exportResults}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2"
              style={{ backgroundColor: '#60a5fa', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#3b82f6';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#60a5fa';
              }}
            >
              <Download className="w-4 h-4" />
              Export Results
            </button>
            <button
              onClick={resetResults}
              className="flex-1 px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 border"
              style={{ 
                backgroundColor: 'transparent', 
                color: 'var(--text-primary)',
                borderColor: 'var(--border-color)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
            {result.failedRequests > 0 && (
              <button
                onClick={retryFailed}
                className="px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2 border flex-shrink-0"
                style={{ 
                  backgroundColor: 'transparent', 
                  color: '#f59e0b',
                  borderColor: '#f59e0b'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <RefreshCw className="w-4 h-4" />
                Retry ({result.failedRequests})
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionRunnerPanel;

