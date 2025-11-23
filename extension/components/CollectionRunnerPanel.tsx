import React, { useState, useEffect } from 'react';
import { Play, StopCircle, RotateCcw, Download, ChevronDown, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection } from '@pingpong/core';
import { CollectionRunner, CollectionRunnerOptions } from '../utils/collectionRunner';
import { VariableResolver, CookieJar } from '@pingpong/core';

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
  status: 'running' | 'completed' | 'failed';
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
}

export const CollectionRunnerPanel: React.FC<CollectionRunnerPanelProps> = ({
  collection,
  environment = {},
  onClose,
}) => {
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<CollectionRunnerResult | null>(null);
  const [expandedRequests, setExpandedRequests] = useState<Set<string>>(new Set());
  const [stopOnError, setStopOnError] = useState(false);
  const [delay, setDelay] = useState(0);

  const runCollection = async () => {
    setIsRunning(true);
    setResult(null);

    try {
      const runner = new CollectionRunner();
      const options: CollectionRunnerOptions = {
        stopOnError,
        environment,
        timeout: 30000,
        onProgress: (result: any, index: number, total: number) => {
          // Update UI with progress
          setResult((prev: any) =>
            prev
              ? {
                  ...prev,
                  results: prev.results.map((r: any) =>
                    r.requestId === result.requestId ? result : r
                  ),
                }
              : null
          );
        },
      };

      const runResult = await runner.runCollection(collection, options);
      setResult(runResult as any);
      toast.success(
        `Collection run completed: ${runResult.passedRequests}/${runResult.totalRequests} passed`
      );
    } catch (error) {
      console.error('Collection run failed:', error);
      toast.error(
        `Collection run failed: ${error instanceof Error ? error.message : String(error)}`
      );
    } finally {
      setIsRunning(false);
    }
  };

  const resetResults = () => {
    setResult(null);
    setExpandedRequests(new Set());
  };

  const exportResults = () => {
    if (!result) return;

    const json = JSON.stringify(result, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${collection.name}-results-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Results exported');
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
        className="px-6 py-4 flex-shrink-0 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div>
          <h2 className="text-lg font-semibold">{collection.name}</h2>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Collection Runner
          </p>
        </div>

        <div className="flex gap-2">
          {result && (
            <>
              <button
                onClick={exportResults}
                className="px-3 py-1.5 text-xs rounded-md transition-colors flex items-center gap-1"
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
                className="px-3 py-1.5 text-xs rounded-md transition-colors flex items-center gap-1"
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
            </>
          )}

          {!isRunning && !result && (
            <button
              onClick={runCollection}
              className="px-3 py-1.5 text-xs rounded-md transition-colors flex items-center gap-1"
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

          {isRunning && (
            <button
              onClick={() => setIsRunning(false)}
              className="px-3 py-1.5 text-xs rounded-md transition-colors flex items-center gap-1"
              style={{ backgroundColor: '#ef4444', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#dc2626';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#ef4444';
              }}
            >
              <StopCircle className="w-3 h-3" />
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Settings */}
      {!result && (
        <div
          className="px-6 py-3 border-b space-y-2"
          style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)' }}
        >
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={stopOnError}
              onChange={(e) => setStopOnError(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span>Stop on first error</span>
          </label>

          <div>
            <label className="text-xs block mb-1" style={{ color: 'var(--text-muted)' }}>
              Delay between requests (ms): {delay}
            </label>
            <input
              type="range"
              min="0"
              max="5000"
              step="100"
              value={delay}
              onChange={(e) => setDelay(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        {!result && !isRunning && (
          <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <p className="text-sm">Click "Run" to execute the collection</p>
            <p className="text-xs mt-2">All requests will be executed in order</p>
          </div>
        )}

        {isRunning && (
          <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <div className="animate-spin inline-block">
              <Play className="w-6 h-6" style={{ color: '#10b981' }} />
            </div>
            <p className="text-sm mt-4">Running collection...</p>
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
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Total Requests
                  </p>
                  <p className="text-lg font-bold">{result.totalRequests}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Passed
                  </p>
                  <p className="text-lg font-bold" style={{ color: '#10b981' }}>
                    {result.passedRequests}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Failed
                  </p>
                  <p className="text-lg font-bold" style={{ color: '#ef4444' }}>
                    {result.failedRequests}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Duration
                  </p>
                  <p className="text-lg font-bold">
                    {result.duration ? `${(result.duration / 1000).toFixed(2)}s` : '-'}
                  </p>
                </div>
              </div>
            </div>

            {/* Extracted Variables */}
            {Object.keys(result.extractedVariables).length > 0 && (
              <div
                className="p-4 rounded-md border"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  borderColor: 'var(--border-color)',
                }}
              >
                <h3 className="text-sm font-semibold mb-2">Extracted Variables</h3>
                <div className="space-y-1">
                  {Object.entries(result.extractedVariables).map(([key, value]) => (
                    <div key={key} className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                      <span>${key}</span>
                      <span style={{ color: 'var(--text-muted)' }}> = </span>
                      <span>{String(value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Requests Results */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">Request Results</h3>
              {result.results.map((reqResult) => (
                <div
                  key={reqResult.requestId}
                  className="rounded-md border overflow-hidden"
                  style={{
                    backgroundColor: 'var(--bg-secondary)',
                    borderColor: reqResult.passed ? '#10b981' : '#ef4444',
                  }}
                >
                  {/* Request Header */}
                  <div
                    className="px-4 py-3 flex items-center justify-between cursor-pointer hover:opacity-75 transition-opacity"
                    onClick={() => toggleExpanded(reqResult.requestId)}
                    style={{
                      backgroundColor: reqResult.passed ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    }}
                  >
                    <div className="flex items-center gap-2 flex-1">
                      {reqResult.passed ? (
                        <CheckCircle className="w-4 h-4" style={{ color: '#10b981' }} />
                      ) : (
                        <AlertCircle className="w-4 h-4" style={{ color: '#ef4444' }} />
                      )}
                      <div className="flex-1">
                        <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                          {reqResult.method} {reqResult.url}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {reqResult.requestName} • {reqResult.status} {reqResult.statusText}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {reqResult.time}ms
                      </span>
                      <ChevronDown
                        className="w-4 h-4"
                        style={{
                          color: 'var(--text-muted)',
                          transform: expandedRequests.has(reqResult.requestId)
                            ? 'rotate(0)'
                            : 'rotate(-90deg)',
                          transition: 'transform 0.2s',
                        }}
                      />
                    </div>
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
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollectionRunnerPanel;

