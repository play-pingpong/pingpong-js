import React from 'react';
import { RequestData } from '../pages/App';
import { ChevronDown, ChevronRight, Plus, X, Key, Shield, Settings, FileText, Terminal, Download, CheckCircle, Hash, Columns } from 'lucide-react';
import CustomSelect from './CustomSelect';
import { useTheme } from '../contexts/ThemeContext';
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import { xml } from '@codemirror/lang-xml';
import { oneDark } from '@codemirror/theme-one-dark';
import CurlImportModal from './CurlImportModal';
import { ParsedCurl } from '../utils/curlParser';
import { detectBodyType, detectRawFormat } from '../utils/bodyTypeDetector';
import { useState } from 'react';
import { Assertion } from '@pingpong/core';
import AssertionsPanel from './AssertionsPanel';

interface RequestPanelProps {
  requestData: RequestData;
  setRequestData: (data: RequestData) => void;
  onSendRequest: () => void;
  isLoading: boolean;
  enabledParams: Record<string, boolean>;
  setEnabledParams: (data: Record<string, boolean>) => void;
  enabledHeaders: Record<string, boolean>;
  setEnabledHeaders: (data: Record<string, boolean>) => void;
  enabledFormFields: Record<string, boolean>;
  setEnabledFormFields: (data: Record<string, boolean>) => void;
}

type RequestTab = 'request' | 'body' | 'curl';

// Reusable KeyValueInput component
interface KeyValueInputProps {
  keyValue: string;
  value: string;
  keyPlaceholder: string;
  valuePlaceholder: string;
  onKeyChange: (newKey: string) => void;
  onValueChange: (newValue: string) => void;
  onDelete?: () => void;
  onAdd?: () => void;
  isNew?: boolean;
  isEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  keyInputRef?: React.RefObject<HTMLInputElement>;
  showDeleteButton?: boolean;
}

const KeyValueInput: React.FC<KeyValueInputProps> = ({
  keyValue,
  value,
  keyPlaceholder,
  valuePlaceholder,
  onKeyChange,
  onValueChange,
  onDelete,
  onAdd,
  isNew = false,
  isEnabled = true,
  onEnabledChange,
  keyInputRef,
  showDeleteButton = false,
}) => {
  return (
    <div className="flex items-center gap-2">
      <input
        type="checkbox"
        checked={isEnabled}
        disabled={isNew}
        onChange={(e) => onEnabledChange?.(e.target.checked)}
        className={`w-4 h-4 ${isNew ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
        title={isNew ? 'Enable after adding' : (isEnabled ? 'Enabled - included in request' : 'Disabled - not included in request')}
      />
      <input
        ref={keyInputRef}
        type="text"
        placeholder={keyPlaceholder}
        value={keyValue}
        onChange={(e) => onKeyChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && keyValue && value && onAdd) {
            onAdd();
          }
        }}
        className="input-field flex-1 text-sm"
      />
      <input
        type="text"
        placeholder={valuePlaceholder}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && keyValue && value && onAdd) {
            onAdd();
            // After adding, focus the key input
            setTimeout(() => keyInputRef?.current?.focus(), 0);
          }
        }}
        className="input-field flex-1 text-sm"
      />
      {showDeleteButton && onDelete ? (
        <button
          onClick={onDelete}
          className="flex items-center justify-center px-3 py-2 text-red-400 hover:text-red-300 hover:bg-red-400/10 rounded-md transition-colors"
          style={{ borderColor: 'var(--border-color)', borderWidth: '1px' }}
          title="Delete"
        >
          <X className="w-4 h-4" />
        </button>
      ) : onAdd ? (
        <button
          onClick={onAdd}
          disabled={!keyValue || !value}
          className="btn-secondary flex items-center justify-center px-3 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
        </button>
      ) : null}
    </div>
  );
};

const RequestPanel: React.FC<RequestPanelProps> = ({
  requestData,
  setRequestData,
  onSendRequest,
  isLoading,
  enabledParams,
  setEnabledParams,
  enabledHeaders,
  setEnabledHeaders,
  enabledFormFields,
  setEnabledFormFields
}) => {
  const { resolvedTheme } = useTheme();
  const [activeTab, setActiveTab] = React.useState<RequestTab>('request');
  const [assertions, setAssertions] = React.useState<Assertion[]>([]);
  const [newParamKey, setNewParamKey] = React.useState('');
  const [newParamValue, setNewParamValue] = React.useState('');
  const [newHeaderKey, setNewHeaderKey] = React.useState('');
  const [newHeaderValue, setNewHeaderValue] = React.useState('');
  const [showCurlImport, setShowCurlImport] = React.useState(false);
  const [bodyContentType, setBodyContentType] = React.useState<'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary'>('none');
  const [rawFormat, setRawFormat] = React.useState<'text' | 'json' | 'xml' | 'html'>('json');
  const [formDataFields, setFormDataFields] = React.useState<Record<string, string>>({});
  const [xwwwFormFields, setXwwwFormFields] = React.useState<Record<string, string>>({});
  const [newFormKey, setNewFormKey] = React.useState('');
  const [newFormValue, setNewFormValue] = React.useState('');
  // Store body state when switching to GET/HEAD
  const [savedBodyState, setSavedBodyState] = React.useState<{
    contentType: typeof bodyContentType;
    body: string;
    rawFormat: typeof rawFormat;
    formDataFields: Record<string, string>;
    xwwwFormFields: Record<string, string>;
  } | null>(null);
  // Request settings - initialize from requestData with fallback to defaults
  const [userAgent, setUserAgent] = React.useState(requestData.requestSettings?.userAgent || 'Mozilla/5.0 (PingPong API Client)');
  const [followRedirects, setFollowRedirects] = React.useState(requestData.requestSettings?.followRedirects ?? true);
  const [httpVersion, setHttpVersion] = React.useState<'1.1' | '2'>(requestData.requestSettings?.httpVersion || '1.1');
  const [requestTimeout, setRequestTimeout] = React.useState(requestData.requestSettings?.timeout || 30000);
  const [autoSaveHistory, setAutoSaveHistory] = React.useState(requestData.requestSettings?.autoSaveHistory ?? true);
  
  // Update requestData when settings change
  React.useEffect(() => {
    setRequestData({
      ...requestData,
      requestSettings: {
        userAgent,
        followRedirects,
        httpVersion,
        timeout: requestTimeout,
        autoSaveHistory
      }
    });
  }, [userAgent, followRedirects, httpVersion, requestTimeout, autoSaveHistory]);
  
  // Collapse states for request tab sections
  const [expandedSections, setExpandedSections] = useState({
    params: true,
    headers: true,
    auth: false, // Collapsed by default
    settings: false, // Collapsed by default
    assertions: false, // Collapsed by default
  });
  const updatingUrl = React.useRef(false);
  const newParamKeyRef = React.useRef<HTMLInputElement>(null);
  const newHeaderKeyRef = React.useRef<HTMLInputElement>(null);
  const newFormKeyRef = React.useRef<HTMLInputElement>(null);
  const urlInputRef = React.useRef<HTMLInputElement>(null);

  const httpMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'];

  // Keyboard shortcuts: Cmd/Ctrl+Enter to send, Cmd/Ctrl+K to focus URL
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd/Ctrl + Enter - Send Request
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        if (requestData.url && !isLoading) {
          onSendRequest();
        }
      }
      
      // Cmd/Ctrl + K - Focus URL Input
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        urlInputRef.current?.focus();
        urlInputRef.current?.select();
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [requestData.url, isLoading, onSendRequest]);

  // Determine Monaco language based on content type
  const getMonacoLanguage = (): 'json' | 'xml' | 'html' | 'plaintext' => {
    switch (rawFormat) {
      case 'json': return 'json';
      case 'xml': return 'xml';
      case 'html': return 'html';
      default: return 'plaintext';
    }
  };

  // Update Content-Type header based on body type
  const updateContentTypeHeader = (type: typeof bodyContentType, format?: typeof rawFormat) => {
    const contentTypeMap: Record<string, string> = {
      'none': '',
      'form-data': 'multipart/form-data',
      'x-www-form-urlencoded': 'application/x-www-form-urlencoded',
      'raw-text': 'text/plain',
      'raw-json': 'application/json',
      'raw-xml': 'application/xml',
      'raw-html': 'text/html',
      'binary': 'application/octet-stream'
    };

    const key = format ? `${type}-${format}` : type;
    const contentType = contentTypeMap[key];

    const newHeaders = { ...requestData.headers };
    
    // Remove existing Content-Type header
    Object.keys(newHeaders).forEach(k => {
      if (k.toLowerCase() === 'content-type') {
        delete newHeaders[k];
      }
    });

    // Add new Content-Type if not empty
    if (contentType) {
      newHeaders['Content-Type'] = contentType;
    }

    setRequestData({ ...requestData, headers: newHeaders });
  };

  // Get the appropriate language extension based on content type
  const getBodyExtension = () => {
    if (bodyContentType === 'raw') {
      switch (rawFormat) {
        case 'json':
          return [json()];
        case 'xml':
          return [xml()];
        case 'html':
          // For HTML, we can use xml() or just return empty
          return [];
        case 'text':
        default:
          return [];
      }
    }
    return [json()];
  };

  // Get only enabled params for URL building
  const getEnabledParams = () => {
    return Object.fromEntries(
      Object.entries(requestData.params).filter(([key]) => enabledParams[key] !== false)
    );
  };

  // Get only enabled headers for request
  const getEnabledHeaders = () => {
    return Object.fromEntries(
      Object.entries(requestData.headers).filter(([key]) => enabledHeaders[key] !== false)
    );
  };

  // Get only enabled form fields
  const getEnabledFormFields = () => {
    return Object.fromEntries(
      Object.entries(formDataFields).filter(([key]) => enabledFormFields[key] !== false)
    );
  };

  // Parse URL to extract query parameters
  const parseUrlParams = (url: string) => {
    try {
      // Only parse if URL looks complete enough
      if (!url.includes('://')) {
        return { baseUrl: url, params: {} };
      }
      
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
      // If URL is incomplete, return it as-is without parsing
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

  // Handle URL change - extract params from URL
  const handleUrlChange = (url: string) => {
    const { baseUrl, params } = parseUrlParams(url);
    updatingUrl.current = true;  // Mark that we're updating URL from user input
    
    // Create enabled state for new params - mark them as enabled by default
    const newEnabledParams = { ...enabledParams };
    Object.keys(params).forEach(key => {
      if (!(key in newEnabledParams)) {
        newEnabledParams[key] = true; // New params are enabled
      }
    });
    
    setRequestData({ 
      ...requestData, 
      url: url,  // Keep the full URL with params
      params
    });
    setEnabledParams(newEnabledParams);
    setTimeout(() => { updatingUrl.current = false; }, 0);
  };

  // Handle curl import
  const handleCurlImport = (parsed: ParsedCurl) => {
    // Keep the full URL as-is from curl
    const { baseUrl, params: urlParams } = parseUrlParams(parsed.url);
    
    const allParams = { ...urlParams, ...parsed.params };
    
    // Auto-enable all imported params
    const newEnabledParams: Record<string, boolean> = {};
    Object.keys(allParams).forEach(key => {
      newEnabledParams[key] = true;
    });
    
    // Auto-enable all imported headers
    const newEnabledHeaders: Record<string, boolean> = {};
    Object.keys(parsed.headers).forEach(key => {
      newEnabledHeaders[key] = true;
    });
    
    // Detect body type and format from Content-Type header
    const newBodyContentType = detectBodyType(parsed.body, parsed.headers['Content-Type']);
    const newRawFormat = detectRawFormat(parsed.headers['Content-Type']);
    
    setRequestData({
      ...requestData,
      url: parsed.url,  // Keep full URL with params
      method: parsed.method as any,
      headers: { ...parsed.headers },
      params: allParams,
      body: parsed.body
    });
    setBodyContentType(newBodyContentType);
    setRawFormat(newRawFormat);
    setEnabledParams(newEnabledParams);
    setEnabledHeaders(newEnabledHeaders);
  };

  // Update URL when params change
  React.useEffect(() => {
    if (updatingUrl.current) return;
    
    // Build URL with only enabled params
      const { baseUrl } = parseUrlParams(requestData.url);
    const enabledParams = getEnabledParams();
    const newUrl = buildUrlWithParams(baseUrl, enabledParams);
      
      if (newUrl !== requestData.url) {
        updatingUrl.current = true;
        setRequestData({ ...requestData, url: newUrl });
        setTimeout(() => { updatingUrl.current = false; }, 0);
      }
  }, [requestData.params, enabledParams]);

  // Auto-detect body type when body is loaded (e.g., from history)
  React.useEffect(() => {
    // Only auto-detect if body changed externally (not from curl import)
    const contentType = requestData.headers['Content-Type'];
    if (requestData.body && bodyContentType === 'none') {
      const detectedType = detectBodyType(requestData.body, contentType);
      const detectedFormat = detectRawFormat(contentType);
      setBodyContentType(detectedType);
      if (detectedType === 'raw') {
        setRawFormat(detectedFormat);
      }
    }
  }, [requestData.body]);

  const handleAddParam = () => {
    if (newParamKey && newParamValue) {
      const newParams = { ...requestData.params, [newParamKey]: newParamValue };
      setRequestData({
        ...requestData,
        params: newParams
      });
      // Auto-enable the new param
      setEnabledParams({
        ...enabledParams,
        [newParamKey]: true
      });
      setNewParamKey('');
      setNewParamValue('');
    }
  };

  const handleRemoveParam = (key: string) => {
    const newParams = { ...requestData.params };
    delete newParams[key];
    setRequestData({ ...requestData, params: newParams });
    
    // Also remove from enabled params
    const newEnabledParams = { ...enabledParams };
    delete newEnabledParams[key];
    setEnabledParams(newEnabledParams);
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

  const handleBodyKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newBody = requestData.body.substring(0, start) + '\t' + requestData.body.substring(end);
      setRequestData({ ...requestData, body: newBody });
      // Move cursor after the inserted tab
      setTimeout(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 1;
      }, 0);
    }
  };

  const handleAddHeader = () => {
    if (newHeaderKey && newHeaderValue) {
      setRequestData({
        ...requestData,
        headers: { ...requestData.headers, [newHeaderKey]: newHeaderValue }
      });
      // Auto-enable the new header
      setEnabledHeaders({
        ...enabledHeaders,
        [newHeaderKey]: true
      });
      setNewHeaderKey('');
      setNewHeaderValue('');
    }
  };

  const handleRemoveHeader = (key: string) => {
    const newHeaders = { ...requestData.headers };
    delete newHeaders[key];
    setRequestData({ ...requestData, headers: newHeaders });
    
    // Also remove from enabled headers
    const newEnabledHeaders = { ...enabledHeaders };
    delete newEnabledHeaders[key];
    setEnabledHeaders(newEnabledHeaders);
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
    
    // Add body based on content type
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      if (bodyContentType === 'none' || !body) {
        // No body
      } else if (bodyContentType === 'raw') {
      curlCommand += ` \\\n  -d '${body}'`;
      const hasContentType = Object.keys(headers).some(key => 
        key.toLowerCase() === 'content-type'
      );
      if (!hasContentType) {
        curlCommand += ` \\\n  -H "Content-Type: application/json"`;
        }
      } else if (bodyContentType === 'form-data') {
        // form-data uses -F flag
        Object.entries(formDataFields).forEach(([key, value]) => {
          if (value) {
            curlCommand += ` \\\n  -F "${key}=${value}"`;
          }
        });
      } else if (bodyContentType === 'x-www-form-urlencoded') {
        // x-www-form-urlencoded uses -d with URL-encoded format
        const params = Object.entries(xwwwFormFields)
          .filter(([_, v]) => v)
          .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
          .join('&');
        if (params) {
          curlCommand += ` \\\n  -d '${params}'`;
          curlCommand += ` \\\n  -H "Content-Type: application/x-www-form-urlencoded"`;
        }
      } else if (bodyContentType === 'binary') {
        // Binary uses --data-binary
        curlCommand += ` \\\n  --data-binary '@filename'`;
      }
    }
    
    return curlCommand;
  };

  // GET and HEAD methods should not have body
  const methodsWithoutBody = ['GET', 'HEAD'];
  const shouldDisableBody = methodsWithoutBody.includes(requestData.method);
  
  const mainTabs = [
    { id: 'request' as RequestTab, label: 'Request', icon: Settings, count: 0 },
    { id: 'body' as RequestTab, label: 'Body', icon: FileText, count: requestData.body.trim() ? 1 : 0 }
  ];

  const curlTab = { id: 'curl' as RequestTab, label: 'cURL', icon: Terminal, count: 0 };

  // Save and restore body state when switching between methods
  React.useEffect(() => {
    if (shouldDisableBody) {
      // Save current body state before disabling
      if (bodyContentType !== 'none' || requestData.body.trim() || Object.keys(formDataFields).length > 0 || Object.keys(xwwwFormFields).length > 0) {
        setSavedBodyState({
          contentType: bodyContentType,
          body: requestData.body,
          rawFormat: rawFormat,
          formDataFields: { ...formDataFields },
          xwwwFormFields: { ...xwwwFormFields }
        });
      }
      // Reset to none for GET/HEAD
      if (bodyContentType !== 'none') {
        setBodyContentType('none');
      }
    } else {
      // Restore saved body state when switching back to methods that support body
      if (savedBodyState) {
        setBodyContentType(savedBodyState.contentType);
        setRequestData({ ...requestData, body: savedBodyState.body });
        setRawFormat(savedBodyState.rawFormat);
        setFormDataFields(savedBodyState.formDataFields);
        setXwwwFormFields(savedBodyState.xwwwFormFields);
        updateContentTypeHeader(savedBodyState.contentType, savedBodyState.rawFormat);
        setSavedBodyState(null);
      }
    }
  }, [shouldDisableBody]);

  return (
    <div 
      className="h-full flex flex-col transition-colors" 
      style={{ 
        backgroundColor: 'var(--bg-primary)', 
        borderRightColor: 'var(--border-color)', 
        borderRightWidth: '1px',
        borderTopColor: 'var(--border-color)',
        borderTopWidth: '2px',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.05)'
      }}
    >
      <div className="px-6 pt-6" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
        {/* <h2 className="text-lg font-semibold mb-4">Request</h2> */}
        
        {/* Method and URL */}
        <div className="flex gap-3 mb-4">
          <CustomSelect
            value={requestData.method}
            onChange={(value) => setRequestData({ ...requestData, method: value })}
            options={httpMethods.map(method => ({ value: method, label: method }))}
            className="w-32"
          />
          <input
            ref={urlInputRef}
            type="text"
            placeholder="https://api.mockly.codes"
            value={requestData.url}
            onChange={(e) => handleUrlChange(e.target.value)}
            className="input-field flex-1"
            title="Focus with ⌘/Ctrl+K"
          />
        </div>

        {/* Send Button */}
        <div className="flex gap-2 mb-4">
        <button
          onClick={onSendRequest}
          disabled={!requestData.url || isLoading}
            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          title={isLoading ? '' : 'Send Request (⌘/Ctrl+Enter)'}
        >
          {isLoading ? 'Sending...' : 'Send Request'}
        </button>
          <button
            onClick={() => setShowCurlImport(true)}
            title="Import curl command"
            className="btn-secondary px-4 py-2 flex items-center gap-2"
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
                      ? 'text-primary-400 border-primary-400' 
                      : 'border-transparent'
                  }`}
                  style={activeTab !== tab.id ? { color: 'var(--text-tertiary)' } : undefined}
                >
                  <IconComponent className="w-4 h-4" />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex">
            <button
              key={curlTab.id}
              onClick={() => setActiveTab(curlTab.id)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                activeTab === curlTab.id 
                  ? 'text-primary-400 border-primary-400' 
                  : 'border-transparent'
              }`}
              style={activeTab !== curlTab.id ? { color: 'var(--text-tertiary)' } : undefined}
            >
              <Terminal className="w-4 h-4" />
              {curlTab.label}
              {curlTab.count > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                  {curlTab.count}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        {activeTab === 'request' && (
          <div className="p-6">
            <div className="space-y-2">
              {/* Params Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, params: !prev.params }))}
                className="flex items-center justify-between cursor-pointer p-2 rounded transition-colors"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.params ? 'rotate-0' : '-rotate-90'}`} style={{ color: 'var(--text-muted)' }} />
                  <Hash className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '500' }}>
                    Parameters
                    {Object.keys(requestData.params).length > 0 && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                        {Object.values(enabledParams).filter(Boolean).length}/{Object.keys(requestData.params).length}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              {expandedSections.params && (
            <div className="space-y-2">
              {Object.entries(requestData.params).map(([key, value]) => (
                <KeyValueInput
                  key={key}
                  keyValue={key}
                    value={value}
                  keyPlaceholder="Parameter name"
                  valuePlaceholder="Parameter value"
                  onKeyChange={(newKey) => handleParamChange(key, newKey, value)}
                  onValueChange={(newValue) => handleParamValueChange(key, newValue)}
                  onDelete={() => handleRemoveParam(key)}
                  isEnabled={enabledParams[key] !== false}
                  onEnabledChange={(enabled) => setEnabledParams({ ...enabledParams, [key]: enabled })}
                  showDeleteButton={true}
                />
              ))}
              
              <KeyValueInput
                keyValue={newParamKey}
                  value={newParamValue}
                keyPlaceholder="Parameter name"
                valuePlaceholder="Parameter value"
                onKeyChange={setNewParamKey}
                onValueChange={setNewParamValue}
                onAdd={handleAddParam}
                isNew={true}
                keyInputRef={newParamKeyRef}
              />
            </div>
          )}

              {/* Headers Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, headers: !prev.headers }))}
                className="flex items-center justify-between cursor-pointer p-2 rounded transition-colors"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.headers ? 'rotate-0' : '-rotate-90'}`} style={{ color: 'var(--text-muted)' }} />
                  <Columns className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '500' }}>
                    Headers
                    {Object.keys(requestData.headers).length > 0 && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                        {Object.values(enabledHeaders).filter(Boolean).length}/{Object.keys(requestData.headers).length}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              {expandedSections.headers && (
            <div className="space-y-2">
              {Object.entries(requestData.headers).map(([key, value]) => (
                <KeyValueInput
                  key={key}
                  keyValue={key}
                  value={value}
                  keyPlaceholder="Header name"
                  valuePlaceholder="Header value"
                  onKeyChange={(newKey) => {
                    const newHeaders = { ...requestData.headers };
                    delete newHeaders[key];
                    newHeaders[newKey] = value;
                    setRequestData({ ...requestData, headers: newHeaders });
                  }}
                  onValueChange={(newValue) => {
                    setRequestData({
                      ...requestData,
                      headers: { ...requestData.headers, [key]: newValue }
                    });
                  }}
                  onDelete={() => handleRemoveHeader(key)}
                  isEnabled={enabledHeaders[key] !== false}
                  onEnabledChange={(enabled) => setEnabledHeaders({ ...enabledHeaders, [key]: enabled })}
                  showDeleteButton={true}
                />
              ))}
              
              <KeyValueInput
                keyValue={newHeaderKey}
                value={newHeaderValue}
                keyPlaceholder="Header name"
                valuePlaceholder="Header value"
                onKeyChange={setNewHeaderKey}
                onValueChange={setNewHeaderValue}
                onAdd={handleAddHeader}
                isNew={true}
                keyInputRef={newHeaderKeyRef}
              />
          </div>
        )}

              {/* Authorization Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, auth: !prev.auth }))}
                className="flex items-center justify-between cursor-pointer p-2 rounded transition-colors"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.auth ? 'rotate-0' : '-rotate-90'}`} style={{ color: 'var(--text-muted)' }} />
                  <Key className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '500' }}>
                    Authorization
                    {requestData.auth.type !== 'none' && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>{requestData.auth.type}</span>
                    )}
                  </span>
                </div>
              </div>
              {expandedSections.auth && (
            <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <label style={{ fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-primary)', minWidth: '60px' }}>Type</label>
                    <CustomSelect
                      value={requestData.auth.type}
                      onChange={(value) => handleAuthChange({ type: value as 'none' | 'basic' | 'bearer' })}
                      options={[
                        { value: 'none', label: 'No Auth' },
                        { value: 'basic', label: 'Basic Auth' },
                        { value: 'bearer', label: 'Bearer Token' }
                      ]}
                      className="flex-1"
                    />
              </div>

              {requestData.auth.type === 'basic' && (
                    <div className="flex items-end gap-4">
                      <div className="flex-1">
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Username</label>
                    <input
                      type="text"
                      value={requestData.auth.username || ''}
                      onChange={(e) => handleAuthChange({ username: e.target.value })}
                          className="input-field w-full"
                      placeholder="Enter username"
                    />
                  </div>
                      <div className="flex-1">
                        <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Password</label>
                    <input
                      type="password"
                      value={requestData.auth.password || ''}
                      onChange={(e) => handleAuthChange({ password: e.target.value })}
                          className="input-field w-full"
                      placeholder="Enter password"
                    />
                  </div>
                </div>
              )}

              {requestData.auth.type === 'bearer' && (
                <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', marginBottom: '0.5rem', color: 'var(--text-primary)' }}>Token</label>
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
              )}

              {/* Settings Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, settings: !prev.settings }))}
                className="flex items-center justify-between cursor-pointer p-2 rounded transition-colors"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.settings ? 'rotate-0' : '-rotate-90'}`} style={{ color: 'var(--text-muted)' }} />
                  <Shield className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '500' }}>
                    Settings
                  </span>
                </div>
              </div>
              {expandedSections.settings && (
                <div className="space-y-6 pl-6">
                  {/* User-Agent */}
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      User-Agent
                    </label>
                    <CustomSelect
                      value={userAgent}
                      onChange={setUserAgent}
                      options={[
                        { value: 'Mozilla/5.0 (PingPong API Client)', label: 'PingPong API Client' },
                        { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', label: 'Chrome (Windows)' },
                        { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', label: 'Chrome (macOS)' },
                        { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0', label: 'Firefox (Windows)' },
                        { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15', label: 'Safari (macOS)' },
                        { value: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', label: 'Chrome (Linux)' },
                        { value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1', label: 'Mobile Safari (iOS)' },
                        { value: 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.43 Mobile Safari/537.36', label: 'Chrome Mobile (Android)' }
                      ]}
                      className="w-full"
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      User-Agent string sent with the request
                    </p>
                  </div>

                  {/* Follow Redirects */}
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Follow Redirects
                      </label>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Automatically follow HTTP 3xx redirects
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={followRedirects}
                        onChange={(e) => setFollowRedirects(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                    </label>
                  </div>

                  {/* HTTP Version */}
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      HTTP Version
                    </label>
                    <CustomSelect
                      value={httpVersion}
                      onChange={(value) => setHttpVersion(value as '1.1' | '2')}
                      options={[
                        { value: '1.1', label: 'HTTP/1.1' },
                        { value: '2', label: 'HTTP/2' }
                      ]}
                      className="w-48"
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Protocol version to use for the request
                    </p>
                  </div>

                  {/* Timeout */}
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                      Request Timeout
                    </label>
                    <input
                      type="number"
                      value={requestTimeout}
                      onChange={(e) => setRequestTimeout(Math.max(1000, parseInt(e.target.value) || 30000))}
                      min="1000"
                      step="1000"
                      className="input-field w-48"
                    />
                    <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                      Maximum time to wait for response (milliseconds)
                    </p>
                  </div>

                  {/* Auto-save to History */}
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
                        Save to History
                      </label>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Automatically save this request to history
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoSaveHistory}
                        onChange={(e) => setAutoSaveHistory(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                    </label>
                  </div>

                  {/* Info Note */}
                  <div className="p-4 rounded-md" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderWidth: '1px' }}>
                    <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--text-secondary)' }}>Note:</strong> These settings apply to the current request only. They will be saved with the request in history.
                    </p>
                  </div>
                </div>
              )}

              {/* Assertions Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, assertions: !prev.assertions }))}
                className="flex items-center justify-between cursor-pointer p-2 rounded transition-colors"
                style={{ backgroundColor: 'var(--bg-secondary)' }}
              >
                <div className="flex items-center gap-2">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.assertions ? 'rotate-0' : '-rotate-90'}`} style={{ color: 'var(--text-muted)' }} />
                  <CheckCircle className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '500' }}>
                    Assertions
                    {assertions.length > 0 && (
                      <span className="ml-2 text-xs px-2 py-0.5 rounded-full text-white" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
                        {assertions.length}
                      </span>
                    )}
                  </span>
                </div>
              </div>
              {expandedSections.assertions && (
                <div className="pl-6">
                  <AssertionsPanel 
                    assertions={assertions}
                    onChange={setAssertions}
                    isCompact={false}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'body' && (
          <div className="flex-1 flex flex-col overflow-hidden px-6 pt-6 pb-6">
            {/* Content Type Dropdown Selection */}
            <div className="mb-6 flex-shrink-0">
              <div className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                Body Content Type
                {shouldDisableBody && (
                  <span className="ml-2 text-xs" style={{ color: 'var(--text-warning)' }}>
                    ({requestData.method} requests cannot have a body)
                  </span>
                )}
              </div>
              <div className="flex items-center gap-4">
                <CustomSelect
                  value={bodyContentType}
                  onChange={(value) => {
                    const newType = value as typeof bodyContentType;
                    setBodyContentType(newType);
                    updateContentTypeHeader(newType, rawFormat);
                  }}
                  options={[
                    { value: 'none', label: 'none' },
                    { value: 'form-data', label: 'form-data' },
                    { value: 'x-www-form-urlencoded', label: 'x-www-form-urlencoded' },
                    { value: 'binary', label: 'binary' },
                    { value: 'raw', label: 'raw' }
                  ]}
                  className="w-64"
                  disabled={shouldDisableBody}
                />
                
                {/* Raw Format Selector */}
                {bodyContentType === 'raw' && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm" style={{ color: 'var(--text-primary)' }}>|</span>
                    <label className="text-sm" style={{ color: 'var(--text-primary)' }}>Format:</label>
                    <CustomSelect
                      value={rawFormat}
                      onChange={(value) => {
                        setRawFormat(value as typeof rawFormat);
                        updateContentTypeHeader('raw', value as typeof rawFormat);
                      }}
                      options={[
                        { value: 'text', label: 'Text' },
                        { value: 'json', label: 'JSON' },
                        { value: 'xml', label: 'XML' },
                        { value: 'html', label: 'HTML' }
                      ]}
                      className="w-32"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Form-Data Fields */}
            {bodyContentType === 'form-data' && (
              <div className="flex-1 overflow-auto px-6">
                <div className="space-y-2 py-4">
                  {Object.entries(formDataFields).map(([key, value]) => (
                    <KeyValueInput
                      key={key}
                      keyValue={key}
                      value={value}
                      keyPlaceholder="form-data-key"
                      valuePlaceholder="form-data-value"
                      onKeyChange={(newKey) => {
                        const newFields = { ...formDataFields };
                        delete newFields[key];
                        newFields[newKey] = value;
                        setFormDataFields(newFields);
                      }}
                      onValueChange={(newValue) => {
                        setFormDataFields({ ...formDataFields, [key]: newValue });
                      }}
                      onDelete={() => {
                        const newFields = { ...formDataFields };
                        delete newFields[key];
                        setFormDataFields(newFields);
                      }}
                      isEnabled={enabledFormFields[key] !== false}
                      onEnabledChange={(enabled) => setEnabledFormFields({ ...enabledFormFields, [key]: enabled })}
                      showDeleteButton={true}
                    />
                  ))}

                  <KeyValueInput
                    keyValue={newFormKey}
                    value={newFormValue}
                    keyPlaceholder="form-data-key"
                    valuePlaceholder="form-data-value"
                    onKeyChange={setNewFormKey}
                    onValueChange={setNewFormValue}
                    onAdd={() => {
                      if (newFormKey && newFormValue) {
                        setFormDataFields({ ...formDataFields, [newFormKey]: newFormValue });
                        setNewFormKey('');
                        setNewFormValue('');
                      }
                    }}
                    isNew={true}
                    keyInputRef={newFormKeyRef}
                  />
                </div>
              </div>
            )}

            {/* x-www-form-urlencoded Fields */}
            {bodyContentType === 'x-www-form-urlencoded' && (
              <div className="flex-1 overflow-auto px-6">
                <div className="space-y-2 py-4">
                  {Object.entries(xwwwFormFields).map(([key, value]) => (
                    <KeyValueInput
                      key={key}
                      keyValue={key}
                      value={value}
                      keyPlaceholder="x-form-key"
                      valuePlaceholder="x-form-value"
                      onKeyChange={(newKey) => {
                        const newFields = { ...xwwwFormFields };
                        delete newFields[key];
                        newFields[newKey] = value;
                        setXwwwFormFields(newFields);
                      }}
                      onValueChange={(newValue) => {
                        setXwwwFormFields({ ...xwwwFormFields, [key]: newValue });
                      }}
                      onDelete={() => {
                        const newFields = { ...xwwwFormFields };
                        delete newFields[key];
                        setXwwwFormFields(newFields);
                      }}
                      isEnabled={enabledFormFields[key] !== false}
                      onEnabledChange={(enabled) => setEnabledFormFields({ ...enabledFormFields, [key]: enabled })}
                      showDeleteButton={true}
                    />
                  ))}

                  <KeyValueInput
                    keyValue={newFormKey}
                    value={newFormValue}
                    keyPlaceholder="x-form-key"
                    valuePlaceholder="x-form-value"
                    onKeyChange={setNewFormKey}
                    onValueChange={setNewFormValue}
                    onAdd={() => {
                      if (newFormKey && newFormValue) {
                        setXwwwFormFields({ ...xwwwFormFields, [newFormKey]: newFormValue });
                        setNewFormKey('');
                        setNewFormValue('');
                      }
                    }}
                    isNew={true}
                    keyInputRef={newFormKeyRef}
                  />
                </div>
              </div>
            )}

            {/* Binary File Upload */}
            {bodyContentType === 'binary' && (
              <div className="flex-1 flex flex-col items-center justify-center">
                <div className="text-center">
                  <FileText className="w-16 h-16 mx-auto mb-4" style={{ color: 'var(--text-muted)' }} />
                  <p className="mb-2" style={{ color: 'var(--text-secondary)' }}>Select a file to upload</p>
                  <input
                    type="file"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        const file = e.target.files[0];
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          setRequestData({ ...requestData, body: event.target?.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="block mx-auto"
                  />
                </div>
              </div>
            )}

            {/* Raw Content with Format Selector */}
            {bodyContentType === 'raw' && (
              <div className="flex-1 overflow-hidden w-full" style={{ minHeight: '400px' }}>
                <CodeMirror
                  value={requestData.body}
                  height="500px"
                  extensions={rawFormat === 'json' ? [json()] : rawFormat === 'xml' ? [xml()] : []}
                  onChange={(value) => setRequestData({ ...requestData, body: value })}
                  theme={resolvedTheme === 'dark' ? oneDark : 'light'}
                  basicSetup={{
                    lineNumbers: true,
                    highlightActiveLineGutter: true,
                    highlightSpecialChars: true,
                    foldGutter: true,
                    drawSelection: true,
                    dropCursor: true,
                    allowMultipleSelections: true,
                    indentOnInput: true,
                    syntaxHighlighting: true,
                    bracketMatching: true,
                    closeBrackets: true,
                    autocompletion: true,
                    rectangularSelection: true,
                    crosshairCursor: true,
                    highlightActiveLine: true,
                    highlightSelectionMatches: true,
                    closeBracketsKeymap: true,
                    searchKeymap: true,
                    foldKeymap: true,
                    completionKeymap: true,
                    lintKeymap: true,
                  }}
                />
              </div>
            )}

            {/* None - Hide body */}
            {bodyContentType === 'none' && (
              <div className="flex-1 flex items-center justify-center" style={{ color: 'var(--text-muted)' }}>
                <p>No request body</p>
              </div>
            )}
          </div>
        )}


        {activeTab === 'curl' && (
          <div className="px-6 pt-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Generated cURL command
                </div>
                <button
                  onClick={() => navigator.clipboard.writeText(generateCurlCommand())}
                  className="text-xs text-primary-400 hover:text-primary-300 font-medium"
                >
                  Copy to clipboard
                </button>
              </div>
              <div className="rounded-md p-4 max-h-80 overflow-auto scrollbar-thin" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderWidth: '1px' }}>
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