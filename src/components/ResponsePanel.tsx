import React from 'react';
import { ResponseData } from '../pages/App';
import { Copy, FileText } from 'lucide-react';

interface ResponsePanelProps {
  responseData: ResponseData | null;
  isLoading: boolean;
}

const ResponsePanel: React.FC<ResponsePanelProps> = ({ responseData, isLoading }) => {
  const [activeTab, setActiveTab] = React.useState<'body' | 'headers'>('body');
  const [bodyFormat, setBodyFormat] = React.useState<'formatted' | 'raw'>('formatted');

  const getStatusColor = (status: number) => {
    if (status >= 200 && status < 300) return 'status-success';
    if (status >= 300 && status < 400) return 'status-redirect';
    if (status >= 400 && status < 500) return 'status-client-error';
    if (status >= 500) return 'status-server-error';
    return 'text-gray-400';
  };

  const formatBody = (body: string) => {
    if (bodyFormat === 'raw') return body;
    
    try {
      const parsed = JSON.parse(body);
      return JSON.stringify(parsed, null, 2);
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
      <div className="h-full flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-0xdps-500 mx-auto mb-4"></div>
          <p className="text-gray-400">Sending request...</p>
        </div>
      </div>
    );
  }

  if (!responseData) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">No response yet</p>
          <p className="text-gray-500 text-sm">Send a request to see the response</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-900">
      {/* Response Status */}
      <div className="p-6 border-b border-gray-700">
        <h2 className="text-lg font-semibold mb-4 text-gray-100">Response</h2>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <span className={`text-xl font-bold ${getStatusColor(responseData.status)}`}>
              {responseData.status}
            </span>
            <span className="text-gray-300">{responseData.statusText}</span>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-400">
            <span>{responseData.time}ms</span>
            <span>{formatSize(responseData.size)}</span>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-700">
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
            <div className="p-4 border-b border-gray-700 bg-gray-800">
              <div className="flex items-center justify-between">
                <div className="flex gap-2">
                  <button
                    onClick={() => setBodyFormat('formatted')}
                    className={`px-3 py-1 text-xs rounded ${
                      bodyFormat === 'formatted' ? 'bg-0xdps-600 text-white' : 'bg-gray-700 text-gray-300'
                    }`}
                  >
                    Formatted
                  </button>
                  <button
                    onClick={() => setBodyFormat('raw')}
                    className={`px-3 py-1 text-xs rounded ${
                      bodyFormat === 'raw' ? 'bg-0xdps-600 text-white' : 'bg-gray-700 text-gray-300'
                    }`}
                  >
                    Raw
                  </button>
                </div>
                <button
                  onClick={() => copyToClipboard(responseData.body)}
                  className="flex items-center gap-2 text-xs text-gray-400 hover:text-white"
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </button>
              </div>
            </div>
            
            <div className="flex-1 p-4 overflow-auto bg-gray-900">
              <pre className="text-sm text-gray-200 font-mono whitespace-pre-wrap">
                {formatBody(responseData.body) || <span className="text-gray-500 italic">No response body</span>}
              </pre>
            </div>
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="h-full overflow-auto">
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-gray-300">Response Headers</h3>
                <button
                  onClick={() => copyToClipboard(
                    Object.entries(responseData.headers)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join('\n')
                  )}
                  className="flex items-center gap-2 text-xs text-gray-400 hover:text-white"
                >
                  <Copy className="w-3 h-3" />
                  Copy All
                </button>
              </div>
              
              {Object.entries(responseData.headers).length === 0 ? (
                <p className="text-gray-500 italic">No headers</p>
              ) : (
                <div className="space-y-3">
                  {Object.entries(responseData.headers).map(([key, value]) => (
                    <div key={key} className="border-b border-gray-700 pb-2">
                      <div className="text-sm font-medium text-0xdps-400">{key}</div>
                      <div className="text-sm text-gray-300 break-all">{value}</div>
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
};

export default ResponsePanel;