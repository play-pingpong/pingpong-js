import React, { useState } from 'react';
import { X, Play, CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import { Collection } from '@pingpong/core';

interface CollectionRunnerModalProps {
  isOpen: boolean;
  collection: Collection;
  onClose: () => void;
  onRunCollection: (options: RunOptions) => Promise<void>;
}

interface RunOptions {
  environment: string;
  delay: number;
  stopOnError: boolean;
  requestFilter: 'all' | 'selected';
  selectedRequests?: string[];
}

interface RunResult {
  requestId: string;
  requestName: string;
  status: 'pending' | 'running' | 'success' | 'failed';
  statusCode?: number;
  responseTime?: number;
  error?: string;
  assertionsPassed?: number;
  assertionsFailed?: number;
}

type RunnerStep = 'configure' | 'running' | 'results';

const CollectionRunnerModal: React.FC<CollectionRunnerModalProps> = ({
  isOpen,
  collection,
  onClose,
  onRunCollection
}) => {
  const [step, setStep] = useState<RunnerStep>('configure');
  const [environment, setEnvironment] = useState('default');
  const [delay, setDelay] = useState(0);
  const [stopOnError, setStopOnError] = useState(false);
  const [results, setResults] = useState<RunResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  if (!isOpen) return null;

  const handleClose = () => {
    if (!isRunning) {
      setStep('configure');
      setResults([]);
      setProgress(0);
      onClose();
    }
  };

  const handleStartRun = async () => {
    setStep('running');
    setIsRunning(true);
    setProgress(0);

    const options: RunOptions = {
      environment,
      delay,
      stopOnError,
      requestFilter: 'all'
    };

    try {
      await onRunCollection(options);
      setStep('results');
    } catch (error) {
      console.error('Collection run failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const totalRequests = results.length;
  const completedRequests = results.filter(r => r.status === 'success' || r.status === 'failed').length;
  const successRequests = results.filter(r => r.status === 'success').length;
  const failedRequests = results.filter(r => r.status === 'failed').length;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 z-50"
        onClick={handleClose}
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
      />
      
      {/* Modal */}
      <div
        className="fixed z-50 rounded-lg shadow-2xl"
        style={{
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: '90%',
          maxWidth: '800px',
          maxHeight: '80vh',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-3">
            <Play className="w-5 h-5 text-primary-500" />
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Run Collection: {collection.name}
            </h2>
          </div>
          <button
            onClick={handleClose}
            disabled={isRunning}
            className="p-2 rounded hover:bg-[var(--bg-hover)] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto" style={{ maxHeight: 'calc(80vh - 160px)' }}>
          {step === 'configure' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Environment
                </label>
                <select
                  value={environment}
                  onChange={(e) => setEnvironment(e.target.value)}
                  className="w-full px-3 py-2 rounded text-sm"
                  style={{
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <option value="default">Default</option>
                  <option value="dev">Development</option>
                  <option value="stage">Staging</option>
                  <option value="prod">Production</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Delay between requests (ms)
                </label>
                <input
                  type="number"
                  min="0"
                  step="100"
                  value={delay}
                  onChange={(e) => setDelay(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded text-sm"
                  style={{
                    backgroundColor: 'var(--bg-primary)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-color)'
                  }}
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Add delay between consecutive requests to avoid rate limiting
                </p>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="stopOnError"
                  checked={stopOnError}
                  onChange={(e) => setStopOnError(e.target.checked)}
                  className="w-4 h-4 cursor-pointer"
                />
                <label htmlFor="stopOnError" className="text-sm cursor-pointer" style={{ color: 'var(--text-primary)' }}>
                  Stop on first error
                </label>
              </div>

              <div 
                className="p-4 rounded"
                style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}
              >
                <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                  Collection Summary
                </p>
                <div className="space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
                  <p>• Total requests: {collection.requests?.length || 0}</p>
                  <p>• Environment: {environment}</p>
                  <p>• Delay: {delay}ms</p>
                </div>
              </div>
            </div>
          )}

          {step === 'running' && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Running collection...
                  </span>
                  <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {completedRequests} / {totalRequests}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
                  <div 
                    className="h-full bg-primary-500 transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                {results.map((result) => (
                  <div
                    key={result.requestId}
                    className="flex items-center gap-3 p-3 rounded"
                    style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}
                  >
                    {result.status === 'pending' && (
                      <Clock className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                    )}
                    {result.status === 'running' && (
                      <div className="w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
                    )}
                    {result.status === 'success' && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}
                    {result.status === 'failed' && (
                      <XCircle className="w-4 h-4 text-red-500" />
                    )}
                    <span className="flex-1 text-sm" style={{ color: 'var(--text-primary)' }}>
                      {result.requestName}
                    </span>
                    {result.responseTime && (
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        {result.responseTime}ms
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 'results' && (
            <div className="space-y-6">
              <div 
                className="grid grid-cols-3 gap-4 p-4 rounded"
                style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}
              >
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary-500">{totalRequests}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Total</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-500">{successRequests}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Passed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-red-500">{failedRequests}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Failed</div>
                </div>
              </div>

              <div className="space-y-2">
                {results.map((result) => (
                  <div
                    key={result.requestId}
                    className="p-4 rounded"
                    style={{ 
                      backgroundColor: 'var(--bg-primary)', 
                      border: `1px solid ${result.status === 'success' ? '#10b981' : '#ef4444'}` 
                    }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {result.status === 'success' ? (
                          <CheckCircle className="w-5 h-5 text-green-500" />
                        ) : (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                        <span className="font-medium" style={{ color: 'var(--text-primary)' }}>
                          {result.requestName}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm" style={{ color: 'var(--text-muted)' }}>
                        {result.statusCode && <span>{result.statusCode}</span>}
                        {result.responseTime && <span>{result.responseTime}ms</span>}
                      </div>
                    </div>
                    
                    {result.error && (
                      <div className="flex items-start gap-2 mt-2 p-2 rounded" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                        <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                        <span className="text-sm text-red-500">{result.error}</span>
                      </div>
                    )}
                    
                    {(result.assertionsPassed !== undefined || result.assertionsFailed !== undefined) && (
                      <div className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
                        Assertions: {result.assertionsPassed || 0} passed, {result.assertionsFailed || 0} failed
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div 
          className="flex items-center justify-between px-6 py-4"
          style={{ borderTop: '1px solid var(--border-color)' }}
        >
          {step === 'configure' && (
            <>
              <button
                onClick={handleClose}
                className="px-4 py-2 rounded text-sm transition-colors"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleStartRun}
                disabled={!collection.requests?.length}
                className="px-6 py-2 rounded text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                style={{
                  backgroundColor: '#60a5fa',
                  color: '#ffffff'
                }}
              >
                <Play className="w-4 h-4" />
                Start Run
              </button>
            </>
          )}
          
          {step === 'running' && (
            <div className="flex-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Running collection... Please wait.
            </div>
          )}
          
          {step === 'results' && (
            <>
              <button
                onClick={() => {
                  setStep('configure');
                  setResults([]);
                  setProgress(0);
                }}
                className="px-4 py-2 rounded text-sm transition-colors"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                Run Again
              </button>
              <button
                onClick={handleClose}
                className="px-6 py-2 rounded text-sm transition-colors"
                style={{
                  backgroundColor: '#60a5fa',
                  color: '#ffffff'
                }}
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
};

export default CollectionRunnerModal;
