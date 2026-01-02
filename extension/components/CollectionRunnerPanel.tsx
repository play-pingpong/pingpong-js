import React, { useState, useEffect, useRef } from 'react';
import { Play, StopCircle, RotateCcw, Download, ChevronDown, ChevronUp, CheckCircle, AlertCircle, Clock, ChevronRight, ArrowLeft, Loader2, Pause, RefreshCw, Folder, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection } from '@pingpong-js/core';
import { CollectionRunner, CollectionRunnerOptions } from '../utils/collectionRunner';
import { VariableResolver, CookieJar } from '@pingpong-js/core';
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
  const [runSettings, setRunSettings] = useState<{ stopOnError: boolean; delay: number; parallel: boolean; maxConcurrent: number } | null>(null);
  const [selectedRequests, setSelectedRequests] = useState<Set<string>>(new Set());
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [isParallel, setIsParallel] = useState(false);
  const [maxConcurrent, setMaxConcurrent] = useState(5);
  const isCancelledRef = useRef(false);
  const isPausedRef = useRef(false);
  const runningRequestRef = useRef<HTMLDivElement | null>(null);
  const resultsContainerRef = useRef<HTMLDivElement | null>(null);

  // Initialize selected requests with all requests
  useEffect(() => {
    const allRequests = flattenRequests(collection);
    setSelectedRequests(new Set(allRequests.map(r => r.id)));
  }, [collection]);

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
    setRunSettings({ stopOnError, delay, parallel: isParallel, maxConcurrent });
    
    // Get selected requests only
    const allRequests = flattenRequests(collection);
    const requestsToRun = allRequests.filter(req => selectedRequests.has(req.id));
    
    if (requestsToRun.length === 0) {
      toast.error('No requests selected');
      setIsRunning(false);
      return;
    }
    const initialResults: RequestRunResult[] = requestsToRun.map((req) => ({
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
      totalRequests: requestsToRun.length,
      passedRequests: 0,
      failedRequests: 0,
      results: initialResults,
      extractedVariables: {},
      status: 'running',
    };

    setResult(initialResult);
    setCurrentRunningRequestId(requestsToRun.length > 0 ? requestsToRun[0].id : null);

    try {
      if (isParallel) {
        await runParallel(requestsToRun, initialResult);
      } else {
        await runSequential(requestsToRun, initialResult);
      }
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

  const runSequential = async (requestsToRun: any[], initialResult: CollectionRunnerResult) => {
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
          
          // Debug logging
          console.log('[CollectionRunner] onProgress result:', {
            requestName: result.requestName,
            assertions: result.assertions,
            assertionsLength: result.assertions?.length
          });
          
          // index is 1-based (number of completed requests)
          // The next request to run is at index (0-based)
          const nextRequestIndex = index < total ? index : null;
          const nextRequestId = nextRequestIndex !== null && requestsToRun[nextRequestIndex] 
            ? requestsToRun[nextRequestIndex].id 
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
            
            console.log('[CollectionRunner] Updated results:', {
              totalResults: updatedResults.length,
              resultsWithAssertions: updatedResults.filter((r: any) => r.assertions?.length > 0).length,
              firstResultAssertions: updatedResults[0]?.assertions
            });
            
            return {
              ...prev,
              results: updatedResults,
              passedRequests: passedCount,
              failedRequests: failedCount,
            };
          });
        },
        onCancel: () => isCancelledRef.current,
        onPause: () => isPausedRef.current,
      };

      // Create a temporary collection with only selected requests
      // Preserve collection-level assertions
      const tempCollection = {
        ...collection,
        requests: requestsToRun.filter((r: any) => !r.type || r.type !== 'folder'),
        folders: [],
        assertions: collection.assertions || [] // Preserve collection-level assertions
      };
      
      const runResult = await runner.runCollection(tempCollection, options);
      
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
      throw error;
    }
  };

  const runParallel = async (requestsToRun: any[], initialResult: CollectionRunnerResult) => {
    try {
      const runner = new CollectionRunner();
      const completedCount = { value: 0 };
      const runningRequests = new Set<string>();
      
      const executeRequest = async (request: any, index: number) => {
        if (isCancelledRef.current) return;
        
        // Wait while paused
        while (isPausedRef.current && !isCancelledRef.current) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        if (isCancelledRef.current) return;
        
        runningRequests.add(request.id);
        setCurrentRunningRequestId(request.id);
        
        try {
          const tempCollection = {
            ...collection,
            requests: [request],
            folders: [],
            assertions: collection.assertions || [] // Preserve collection-level assertions
          };
          
          const options: CollectionRunnerOptions = {
            stopOnError: false, // Don't stop on error in parallel mode
            environment,
            timeout: 30000,
            delay: 0, // No delay in parallel
            onProgress: (result: any) => {
              if (isCancelledRef.current) return;
              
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
            onPause: () => isPausedRef.current,
          };
          
          await runner.runCollection(tempCollection, options);
          completedCount.value++;
          
        } catch (error) {
          console.error(`Request ${request.name} failed:`, error);
        } finally {
          runningRequests.delete(request.id);
          if (runningRequests.size === 0) {
            setCurrentRunningRequestId(null);
          }
        }
      };
      
      // Run requests in batches
      for (let i = 0; i < requestsToRun.length; i += maxConcurrent) {
        if (isCancelledRef.current) break;
        
        const batch = requestsToRun.slice(i, i + maxConcurrent);
        await Promise.all(batch.map((req, idx) => executeRequest(req, i + idx)));
        
        // Apply delay between batches if set
        if (delay > 0 && i + maxConcurrent < requestsToRun.length && !isCancelledRef.current) {
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
      
      if (isCancelledRef.current) {
        setResult((prev: any) => {
          if (!prev) return null;
          const updatedResults = prev.results.map((reqResult: any) => {
            if (reqResult.status === 0 && reqResult.statusText === 'Pending') {
              return { ...reqResult, status: 0, statusText: 'Cancelled' };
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
        return;
      }
      
      setResult((prev: any) => {
        if (!prev) return null;
        return {
          ...prev,
          status: 'completed',
          endTime: Date.now(),
          duration: Date.now() - initialResult.startTime,
        };
      });
      setCurrentRunningRequestId(null);
      
      setTimeout(() => {
        resultsContainerRef.current?.scrollTo({
          top: 0,
          behavior: 'smooth'
        });
      }, 100);
      
      const finalResult = result as any;
      toast.success(
        `Collection run completed: ${finalResult?.passedRequests || 0}/${requestsToRun.length} passed`
      );
    } catch (error) {
      throw error;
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
    
    // Find failed requests (not passed, and not still pending or cancelled)
    const failedRequestResults = result.results.filter(r => 
      !r.passed && r.statusText !== 'Pending' && r.statusText !== 'Cancelled'
    );
    
    if (failedRequestResults.length === 0) {
      toast('No failed requests to retry');
      return;
    }
    
    setIsRunning(true);
    isCancelledRef.current = false;
    setIsPaused(false);
    isPausedRef.current = false;
    
    // Get the actual failed request objects from collection
    const allRequests = flattenRequests(collection);
    const failedRequestIds = new Set(failedRequestResults.map(r => r.requestId));
    const requestsToRetry = allRequests.filter(req => failedRequestIds.has(req.id));
    
    if (requestsToRetry.length === 0) {
      toast.error('Failed requests not found in collection');
      setIsRunning(false);
      return;
    }
    
    // Reset only failed requests to pending, keep passed ones
    const updatedResults = result.results.map((reqResult) => {
      if (!reqResult.passed && reqResult.statusText !== 'Pending' && reqResult.statusText !== 'Cancelled') {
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
    
    setCurrentRunningRequestId(requestsToRetry.length > 0 ? requestsToRetry[0].id : null);
    
    try {
      const runner = new CollectionRunner();
      const options: CollectionRunnerOptions = {
        stopOnError,
        environment,
        timeout: 30000,
        delay,
        onProgress: (progressResult: any, index: number, total: number) => {
          if (isCancelledRef.current) {
            return;
          }
          
          const nextRequestIndex = index < total ? index : null;
          const nextRequestId = nextRequestIndex !== null && requestsToRetry[nextRequestIndex] 
            ? requestsToRetry[nextRequestIndex].id 
            : null;
          setCurrentRunningRequestId(nextRequestId);
          
          setResult((prev: any) => {
            if (!prev) return null;
            const updatedResultsList = prev.results.map((r: any) =>
              r.requestId === progressResult.requestId ? progressResult : r
            );
            const passedCount = updatedResultsList.filter((r: any) => r.passed && r.status !== 0).length;
            const failedCount = updatedResultsList.filter((r: any) => !r.passed && r.status !== 0).length;
            return {
              ...prev,
              results: updatedResultsList,
              passedRequests: passedCount,
              failedRequests: failedCount,
            };
          });
        },
        onCancel: () => isCancelledRef.current,
        onPause: () => isPausedRef.current,
      };
      
      // Create a temporary collection with only failed requests
      const retryCollection = {
        ...collection,
        requests: requestsToRetry,
        folders: [], // Clear folders for simplicity
      };
      
      await runner.runCollection(retryCollection, options);
      
      if (isCancelledRef.current) {
        setResult((prev: any) => {
          if (!prev) return null;
          return {
            ...prev,
            status: 'cancelled',
            endTime: Date.now(),
          };
        });
        setCurrentRunningRequestId(null);
        return;
      }
      
      setResult((prev: any) => {
        if (!prev) return null;
        return {
          ...prev,
          status: 'completed',
          endTime: Date.now(),
        };
      });
      setCurrentRunningRequestId(null);
      
      const finalResult = result as any;
      const finalPassedCount = finalResult.results.filter((r: any) => r.passed && r.status !== 0).length;
      const finalFailedCount = finalResult.results.filter((r: any) => !r.passed && r.status !== 0).length;
      
      toast.success(
        `Retry completed: ${finalPassedCount}/${finalResult.totalRequests} passed`
      );
    } catch (error) {
      console.error('Retry failed:', error);
      setCurrentRunningRequestId(null);
      if (!isCancelledRef.current) {
        toast.error(
          `Retry failed: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    } finally {
      setIsRunning(false);
    }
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

  // Helper to get all request IDs from a folder (recursively)
  const getFolderRequestIds = (folder: any): string[] => {
    const ids: string[] = [];
    folder.requests?.forEach((req: any) => {
      if (req.type !== 'folder') {
        ids.push(req.id);
      }
    });
    folder.folders?.forEach((subFolder: any) => {
      ids.push(...getFolderRequestIds(subFolder));
    });
    return ids;
  };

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
              {folder.requests?.filter((req: any) => req.type !== 'folder').map((request: any) => (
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
              {folder.folders && renderFolderTree(folder.folders, depth + 1)}
            </div>
          )}
        </div>
      );
    });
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
      console.log('[CollectionRunner] Collapsed request:', requestId);
    } else {
      newExpanded.add(requestId);
      console.log('[CollectionRunner] Expanded request:', requestId, 'Total expanded:', newExpanded.size);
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
            {!result && !isRunning ? `${selectedRequests.size}/${flattenRequests(collection).length} Selected` : `${flattenRequests(collection).length} ${flattenRequests(collection).length !== 1 ? 'Requests' : 'Request'}`}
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
              </div>
            </div>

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
                  Requests ({selectedRequests.size}/{flattenRequests(collection).length})
                </h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      const allRequests = flattenRequests(collection);
                      setSelectedRequests(new Set(allRequests.map(r => r.id)));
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
                {collection.folders && collection.folders.length > 0 && renderFolderTree(collection.folders, 0)}
                
                {/* Root level requests (not in folders) */}
                {collection.requests?.filter(req => (req as any).type !== 'folder').map((req) => (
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
                          console.log('[CollectionRunner] Expanding request:', {
                            requestName: reqResult.requestName,
                            assertions: reqResult.assertions,
                            assertionsLength: reqResult.assertions?.length
                          });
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

