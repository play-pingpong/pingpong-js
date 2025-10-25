import React from 'react';
import { RequestData } from '../pages/App';
import { ChevronDown, Plus, X } from 'lucide-react';

interface RequestPanelProps {
  requestData: RequestData;
  setRequestData: (data: RequestData) => void;
  onSendRequest: () => void;
  isLoading: boolean;
}

const RequestPanel: React.FC<RequestPanelProps> = ({
  requestData,
  setRequestData,
  onSendRequest,
  isLoading
}) => {
  const [showHeaders, setShowHeaders] = React.useState(false);
  const [newHeaderKey, setNewHeaderKey] = React.useState('');
  const [newHeaderValue, setNewHeaderValue] = React.useState('');

  const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  const handleAddHeader = () => {
    if (newHeaderKey && newHeaderValue) {
      setRequestData({
        ...requestData,
        headers: { ...requestData.headers, [newHeaderKey]: newHeaderValue }
      });
      setNewHeaderKey('');
      setNewHeaderValue('');
    }
  };

  const handleRemoveHeader = (key: string) => {
    const newHeaders = { ...requestData.headers };
    delete newHeaders[key];
    setRequestData({ ...requestData, headers: newHeaders });
  };

  return (
    <div className="h-full flex flex-col bg-gray-800 border-r border-gray-700">
      <div className="p-6 border-b border-gray-700">
        <h2 className="text-lg font-semibold mb-4">Request</h2>
        
        {/* Method and URL */}
        <div className="flex gap-3 mb-4">
          <select
            value={requestData.method}
            onChange={(e) => setRequestData({ ...requestData, method: e.target.value })}
            className="input-field w-32"
          >
            {httpMethods.map(method => (
              <option key={method} value={method}>{method}</option>
            ))}
          </select>
          <input
            type="text"
            placeholder="https://api.example.com/endpoint"
            value={requestData.url}
            onChange={(e) => setRequestData({ ...requestData, url: e.target.value })}
            className="input-field flex-1"
          />
        </div>

        {/* Headers Section */}
        <div className="mb-4">
          <button
            onClick={() => setShowHeaders(!showHeaders)}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white mb-2"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showHeaders ? 'rotate-180' : ''}`} />
            Headers ({Object.keys(requestData.headers).length})
          </button>
          
          {showHeaders && (
            <div className="space-y-2 ml-6">
              {Object.entries(requestData.headers).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="text-sm text-gray-300 w-24 truncate">{key}:</span>
                  <span className="text-sm text-gray-400 flex-1 truncate">{value}</span>
                  <button
                    onClick={() => handleRemoveHeader(key)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Header name"
                  value={newHeaderKey}
                  onChange={(e) => setNewHeaderKey(e.target.value)}
                  className="input-field flex-1 text-sm"
                />
                <input
                  type="text"
                  placeholder="Header value"
                  value={newHeaderValue}
                  onChange={(e) => setNewHeaderValue(e.target.value)}
                  className="input-field flex-1 text-sm"
                />
                <button
                  onClick={handleAddHeader}
                  disabled={!newHeaderKey || !newHeaderValue}
                  className="btn-secondary px-3 py-2 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Send Button */}
        <button
          onClick={onSendRequest}
          disabled={!requestData.url || isLoading}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Sending...' : 'Send Request'}
        </button>
      </div>

      {/* Request Body */}
      {requestData.method !== 'GET' && requestData.method !== 'HEAD' && (
        <div className="flex-1 p-6">
          <h3 className="text-sm font-medium text-gray-300 mb-2">Request Body</h3>
          <textarea
            placeholder="Enter request body (JSON, XML, text...)"
            value={requestData.body}
            onChange={(e) => setRequestData({ ...requestData, body: e.target.value })}
            className="input-field w-full h-full resize-none font-mono text-sm"
          />
        </div>
      )}
    </div>
  );
};

export default RequestPanel;