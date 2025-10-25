import React from 'react';
import { RequestData } from '../pages/App';
import { ChevronDown, Plus, X, Key, Shield, Settings, FileText, Terminal, Download } from 'lucide-react';
import CurlImportModal from './CurlImportModal';
import { ParsedCurl } from '../utils/curlParser';

interface RequestPanelProps {
  requestData: RequestData;
  setRequestData: (data: RequestData) => void;
  onSendRequest: () => void;
  isLoading: boolean;
}

type RequestTab = 'params' | 'auth' | 'headers' | 'body' | 'curl';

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
  const [showCurlImport, setShowCurlImport] = React.useState(false);
  const updatingUrl = React.useRef(false);

  const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  // Parse URL to extract query parameters
  const parseUrlParams = (url: string) => {
    try {
      const urlObj = new URL(url);
      const params: Record<string, string> = {};
      urlObj.searchParams.forEach((value, key) => {
        if (params[key]) {
          // Handle multiple values for same key (like id=3&id=5)
          params[key] = Array.isArray(params[key]) 
            ? [...params[key] as unknown as string[], value].join(',')
            : [params[key], value].join(',');
        } else {
          params[key] = value;
        }
      });
      return { baseUrl: urlObj.origin + urlObj.pathname, params };
    } catch {
      return { baseUrl: url, params: {} };
    }
  };

  // Build URL with query parameters
  const buildUrlWithParams = (baseUrl: string, params: Record<string, string>) => {
    try {
      const urlObj = new URL(baseUrl);
      urlObj.search = '';
      Object.entries(params).forEach(([key, value]) => {
        if (value.includes(',')) {
          // Handle multiple values (like id=3,5,10 -> id=3&id=5&id=10)
          value.split(',').forEach(v => urlObj.searchParams.append(key, v.trim()));
        } else {
          urlObj.searchParams.set(key, value);
        }
      });
      return urlObj.toString();
    } catch {
      return baseUrl;
    }
  };

  // Handle URL change and extract params
  const handleUrlChange = (url: string) => {
    if (updatingUrl.current) return;
    
    const { baseUrl, params } = parseUrlParams(url);
    setRequestData({ 
      ...requestData, 
      url,
      params: { ...params }
    });
  };

  // Handle curl import
  const handleCurlImport = (parsed: ParsedCurl) => {
    const { baseUrl, params: urlParams } = parseUrlParams(parsed.url);
    
    setRequestData({
      ...requestData,
      url: baseUrl,
      method: parsed.method as any,
      headers: { ...parsed.headers },
      params: { ...urlParams, ...parsed.params },
      body: parsed.body
    });
  };

  // Update URL when params change
  React.useEffect(() => {
    if (!updatingUrl.current) {
      const { baseUrl } = parseUrlParams(requestData.url);
      const newUrl = buildUrlWithParams(baseUrl, requestData.params);
      
      if (newUrl !== requestData.url) {
        updatingUrl.current = true;
        setRequestData({ ...requestData, url: newUrl });
        setTimeout(() => { updatingUrl.current = false; }, 0);
      }
    }
  }, [requestData.params]);

  const handleAddParam = () => {
    if (newParamKey && newParamValue) {
      const newParams = { ...requestData.params, [newParamKey]: newParamValue };
      setRequestData({
        ...requestData,
        params: newParams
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

  const handleParamChange = (oldKey: string, newKey: string, value: string) => {
    const newParams = { ...requestData.params };
    delete newParams[oldKey];
    if (newKey) {
      newParams[newKey] = value;
    }
    setRequestData({ ...requestData, params: newParams });
  };

  const handleParamValueChange = (key: string, value: string) => {
    setRequestData({
      ...requestData,
      params: { ...requestData.params, [key]: value }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      action();
    }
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

  // Generate curl command
  const generateCurlCommand = () => {
    const { method, url, headers, body, auth } = requestData;
    
    let curlCommand = `curl -X ${method}`;
    
    // Add URL (with params already included from our URL sync)
    if (url) {
      curlCommand += ` "${url}"`;
    }
    
    // Add headers
    Object.entries(headers).forEach(([key, value]) => {
      curlCommand += ` \\\n  -H "${key}: ${value}"`;
    });
    
    // Add authentication
    if (auth.type === 'basic' && auth.username && auth.password) {
      curlCommand += ` \\\n  -u "${auth.username}:${auth.password}"`;
    } else if (auth.type === 'bearer' && auth.token) {
      curlCommand += ` \\\n  -H "Authorization: Bearer ${auth.token}"`;
    }
    
    // Add body for methods that support it
    if (body && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      curlCommand += ` \\\n  -d '${body}'`;
      
      // Add content-type header if not already specified
      const hasContentType = Object.keys(headers).some(key => 
        key.toLowerCase() === 'content-type'
      );
      if (!hasContentType) {
        curlCommand += ` \\\n  -H "Content-Type: application/json"`;
      }
    }
    
    return curlCommand;
  };

  const mainTabs = [
    { id: 'params' as RequestTab, label: 'Params', icon: Settings, count: Object.keys(requestData.params).length },
    { id: 'auth' as RequestTab, label: 'Authorization', icon: Shield, count: requestData.auth.type !== 'none' ? 1 : 0 },
    { id: 'headers' as RequestTab, label: 'Headers', icon: Key, count: Object.keys(requestData.headers).length },
    { id: 'body' as RequestTab, label: 'Body', icon: FileText, count: requestData.body.trim() ? 1 : 0 }
  ];

  const curlTab = { id: 'curl' as RequestTab, label: 'cURL', icon: Terminal, count: 0 };

  return (
    <div className="h-full flex flex-col bg-gray-800 border-r border-gray-700">
      <div className="px-6 pt-6 border-b border-gray-700">
        {/* <h2 className="text-lg font-semibold mb-4">Request</h2> */}
        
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
            onChange={(e) => handleUrlChange(e.target.value)}
            className="input-field flex-1"
          />
        </div>

        {/* Send Button */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={onSendRequest}
            disabled={!requestData.url || isLoading}
            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Sending...' : 'Send Request'}
          </button>
          <button
            onClick={() => setShowCurlImport(true)}
            title="Import curl command"
            className="btn-secondary px-4 py-2 flex items-center gap-2 hover:bg-gray-600"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Import</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex justify-between items-center mb-4">
          <div className="flex">
            {mainTabs.map((tab) => {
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
                    <span className="bg-gray-600 text-xs px-2 py-0.5 rounded-full text-white">
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          
          {/* Curl Tab - Float Right */}
          <div>
            <button
              onClick={() => setActiveTab(curlTab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                activeTab === curlTab.id 
                  ? 'text-0xdps-400 border-0xdps-400' 
                  : 'text-gray-400 hover:text-gray-200 border-transparent'
              }`}
            >
              <curlTab.icon className="w-4 h-4" />
              {curlTab.label}
            </button>
          </div>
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
                    onChange={(e) => handleParamChange(key, e.target.value, value)}
                    className="input-field flex-1 text-sm"
                    placeholder="Parameter name"
                  />
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => handleParamValueChange(key, e.target.value)}
                    className="input-field flex-1 text-sm"
                    placeholder="Parameter value"
                  />
                  <button
                    onClick={() => handleRemoveParam(key)}
                    className="flex items-center justify-center px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 border border-gray-600 rounded-md transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Parameter name"
                  value={newParamKey}
                  onChange={(e) => setNewParamKey(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, handleAddParam)}
                  className="input-field flex-1 text-sm"
                />
                <input
                  type="text"
                  placeholder="Parameter value"
                  value={newParamValue}
                  onChange={(e) => setNewParamValue(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, handleAddParam)}
                  className="input-field flex-1 text-sm"
                />
                <button
                  onClick={handleAddParam}
                  disabled={!newParamKey || !newParamValue}
                  className="flex items-center justify-center px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white border border-gray-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
                    className="flex items-center justify-center px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 border border-gray-600 rounded-md transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Header name"
                  value={newHeaderKey}
                  onChange={(e) => setNewHeaderKey(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, handleAddHeader)}
                  className="input-field flex-1 text-sm"
                />
                <input
                  type="text"
                  placeholder="Header value"
                  value={newHeaderValue}
                  onChange={(e) => setNewHeaderValue(e.target.value)}
                  onKeyDown={(e) => handleKeyDown(e, handleAddHeader)}
                  className="input-field flex-1 text-sm"
                />
                <button
                  onClick={handleAddHeader}
                  disabled={!newHeaderKey || !newHeaderValue}
                  className="flex items-center justify-center px-3 py-2 bg-gray-700 hover:bg-gray-600 text-white border border-gray-600 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'body' && (
          <div className="px-6 pt-6">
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

        {activeTab === 'curl' && (
          <div className="px-6 pt-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs text-gray-500">
                  Generated cURL command
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(generateCurlCommand())}
                  className="text-xs text-0xdps-400 hover:text-0xdps-300 font-medium"
                >
                  Copy to clipboard
                </button>
              </div>
              <div className="bg-gray-900 border border-gray-600 rounded-md p-4 max-h-80 overflow-auto">
                <pre className="text-green-400 font-mono text-sm whitespace-pre-wrap break-all">
                  {generateCurlCommand()}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
      
      {/* Curl Import Modal */}
      <CurlImportModal
        isOpen={showCurlImport}
        onClose={() => setShowCurlImport(false)}
        onImport={handleCurlImport}
      />
    </div>
  );
};

export default RequestPanel;