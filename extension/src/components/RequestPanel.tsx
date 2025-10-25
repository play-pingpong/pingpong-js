import React from 'react';
import { RequestData } from '../pages/App';
import { ChevronDown, Plus, X, Key, Shield, Settings, FileText } from 'lucide-react';

interface RequestPanelProps {
  requestData: RequestData;
  setRequestData: (data: RequestData) => void;
  onSendRequest: () => void;
  isLoading: boolean;
}

type RequestTab = 'params' | 'auth' | 'headers' | 'body';

const RequestPanel: React.FC<RequestPanelProps> = ({
  requestData,
  setRequestData,
  onSendRequest,
  isLoading
}) => {
  const [activeTab, setActiveTab] = React.useState<RequestTab>('params');
  const [newParamKey, setNewParamKey] = React.useState('');
  const [newParamValue, setNewParamValue] = React.useState('');
  const [newHeaderKey, setNewHeaderKey] = React.useState('');
  const [newHeaderValue, setNewHeaderValue] = React.useState('');

  const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  const handleAddParam = () => {
    if (newParamKey && newParamValue) {
      setRequestData({
        ...requestData,
        params: { ...requestData.params, [newParamKey]: newParamValue }
      });
      setNewParamKey('');
      setNewParamValue('');
    }
  };

  const handleRemoveParam = (key: string) => {
    const newParams = { ...requestData.params };
    delete newParams[key];
    setRequestData({ ...requestData, params: newParams });
  };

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

  const handleAuthChange = (authData: Partial<RequestData['auth']>) => {
    setRequestData({
      ...requestData,
      auth: { ...requestData.auth, ...authData }
    });
  };

  const tabs = [
    { id: 'params' as RequestTab, label: 'Params', icon: Settings, count: Object.keys(requestData.params).length },
    { id: 'auth' as RequestTab, label: 'Authorization', icon: Shield, count: requestData.auth.type !== 'none' ? 1 : 0 },
    { id: 'headers' as RequestTab, label: 'Headers', icon: Key, count: Object.keys(requestData.headers).length },
    { id: 'body' as RequestTab, label: 'Body', icon: FileText, count: requestData.body.trim() ? 1 : 0 }
  ];

  return (
    <div className="h-full flex flex-col bg-gray-800 border-r border-gray-700">
      <div className="px-6 pt-6 border-b border-gray-700">
        <h2 className="text-lg font-semibold mb-4">Request</h2>
        
        {/* Method and URL */}
        <div className="flex gap-3 mb-4">
          <div className="custom-select w-32">
            <select
              value={requestData.method}
              onChange={(e) => setRequestData({ ...requestData, method: e.target.value })}
            >
              {httpMethods.map(method => (
                <option key={method} value={method}>{method}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            placeholder="https://api.example.com/endpoint"
            value={requestData.url}
            onChange={(e) => setRequestData({ ...requestData, url: e.target.value })}
            className="input-field flex-1"
          />
        </div>

        {/* Send Button */}
        <button
          onClick={onSendRequest}
          disabled={!requestData.url || isLoading}
          className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed mb-4"
        >
          {isLoading ? 'Sending...' : 'Send Request'}
        </button>

        {/* Tabs */}
        <div className="flex mb-4">
          {tabs.map((tab) => {
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                  activeTab === tab.id 
                    ? 'text-0xdps-400 border-0xdps-400' 
                    : 'text-gray-400 hover:text-gray-200 border-transparent'
                }`}
              >
                <IconComponent className="w-4 h-4" />
                {tab.label}
                {tab.count > 0 && (
                  <span className="bg-gray-600 text-xs px-2 py-0.5 rounded-full">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === 'params' && (
          <div className="p-6">
            <div className="space-y-2">
              {Object.entries(requestData.params).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={key}
                    onChange={(e) => {
                      const newParams = { ...requestData.params };
                      delete newParams[key];
                      newParams[e.target.value] = value;
                      setRequestData({ ...requestData, params: newParams });
                    }}
                    className="input-field flex-1 text-sm"
                    placeholder="Parameter name"
                  />
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => {
                      setRequestData({
                        ...requestData,
                        params: { ...requestData.params, [key]: e.target.value }
                      });
                    }}
                    className="input-field flex-1 text-sm"
                    placeholder="Parameter value"
                  />
                  <button
                    onClick={() => handleRemoveParam(key)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Parameter name"
                  value={newParamKey}
                  onChange={(e) => setNewParamKey(e.target.value)}
                  className="input-field flex-1 text-sm"
                />
                <input
                  type="text"
                  placeholder="Parameter value"
                  value={newParamValue}
                  onChange={(e) => setNewParamValue(e.target.value)}
                  className="input-field flex-1 text-sm"
                />
                <button
                  onClick={handleAddParam}
                  disabled={!newParamKey || !newParamValue}
                  className="btn-secondary px-3 py-2 disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'auth' && (
          <div className="p-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Type</label>
                <div className="custom-select max-w-xs">
                  <select
                    value={requestData.auth.type}
                    onChange={(e) => handleAuthChange({ type: e.target.value as 'none' | 'basic' | 'bearer' })}
                  >
                    <option value="none">No Auth</option>
                    <option value="basic">Basic Auth</option>
                    <option value="bearer">Bearer Token</option>
                  </select>
                </div>
              </div>

              {requestData.auth.type === 'basic' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Username</label>
                    <input
                      type="text"
                      value={requestData.auth.username || ''}
                      onChange={(e) => handleAuthChange({ username: e.target.value })}
                      className="input-field max-w-xs"
                      placeholder="Enter username"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-400 mb-2">Password</label>
                    <input
                      type="password"
                      value={requestData.auth.password || ''}
                      onChange={(e) => handleAuthChange({ password: e.target.value })}
                      className="input-field max-w-xs"
                      placeholder="Enter password"
                    />
                  </div>
                </div>
              )}

              {requestData.auth.type === 'bearer' && (
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Token</label>
                  <input
                    type="text"
                    value={requestData.auth.token || ''}
                    onChange={(e) => handleAuthChange({ token: e.target.value })}
                    className="input-field"
                    placeholder="Enter bearer token"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'headers' && (
          <div className="p-6">
            <div className="space-y-2">
              {Object.entries(requestData.headers).map(([key, value]) => (
                <div key={key} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={key}
                    onChange={(e) => {
                      const newHeaders = { ...requestData.headers };
                      delete newHeaders[key];
                      newHeaders[e.target.value] = value;
                      setRequestData({ ...requestData, headers: newHeaders });
                    }}
                    className="input-field flex-1 text-sm"
                    placeholder="Header name"
                  />
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => {
                      setRequestData({
                        ...requestData,
                        headers: { ...requestData.headers, [key]: e.target.value }
                      });
                    }}
                    className="input-field flex-1 text-sm"
                    placeholder="Header value"
                  />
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
          </div>
        )}

        {activeTab === 'body' && (
          <div className="p-6">
            <div className="space-y-3">
              <div className="text-xs text-gray-500">
                Add request body content (JSON, XML, text, etc.)
              </div>
              <textarea
                placeholder="Enter request body content..."
                value={requestData.body}
                onChange={(e) => setRequestData({ ...requestData, body: e.target.value })}
                className="input-field w-full h-64 resize-none font-mono text-sm"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RequestPanel;