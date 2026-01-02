import React from 'react';
import { RequestData } from '../pages/App';
import { ChevronDown, ChevronRight, Plus, X, Key, Shield, Settings, FileText, Download, CheckCircle, Hash, Columns } from 'lucide-react';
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
import { Assertion } from '@pingpong-js/core';
import AssertionsPanel from './AssertionsPanel';
import KeyValueInput from './KeyValueInput';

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
  onBodyStateChange?: (state: {
    bodyContentType: 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';
    formDataFields: Record<string, string>;
    xwwwFormFields: Record<string, string>;
  }) => void;
  collectionId?: string | null;
  requestId?: string | null;
  onSaveToCollection?: () => Promise<void>;
  hasUnsavedChanges?: boolean;
  requestName?: string;
  onRequestNameChange?: (name: string) => void;
}

type RequestTab = 'request' | 'body' | 'assertions';

const RequestPanel: React.FC<RequestPanelProps> = React.memo(({
  requestData,
  setRequestData,
  onSendRequest,
  isLoading,
  enabledParams,
  setEnabledParams,
  enabledHeaders,
  setEnabledHeaders,
  enabledFormFields,
  setEnabledFormFields,
  onBodyStateChange,
  collectionId,
  requestId,
  onSaveToCollection,
  hasUnsavedChanges = false,
  requestName = '',
  onRequestNameChange
}) => {
  const { resolvedTheme } = useTheme();
  const [activeTab, setActiveTab] = React.useState<RequestTab>('request');
  const [assertions, setAssertions] = React.useState<Assertion[]>(requestData.assertions || []);
  const [newParamKey, setNewParamKey] = React.useState('');
  const [newParamValue, setNewParamValue] = React.useState('');
  const [newHeaderKey, setNewHeaderKey] = React.useState('');
  const [newHeaderValue, setNewHeaderValue] = React.useState('');
  const [showCurlImport, setShowCurlImport] = React.useState(false);

  // Initialize assertions from requestData when it changes (e.g., loading from collection)
  React.useEffect(() => {
    if (requestData.assertions) {
      setAssertions(requestData.assertions);
    }
  }, [requestData.assertions]);
  const [bodyContentType, setBodyContentType] = React.useState<'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary'>('none');
  const [rawFormat, setRawFormat] = React.useState<'text' | 'json' | 'xml' | 'html'>('json');
  const [formDataFields, setFormDataFields] = React.useState<Record<string, string>>({});
  const [xwwwFormFields, setXwwwFormFields] = React.useState<Record<string, string>>({});

  // Notify parent of body state changes
  React.useEffect(() => {
    if (onBodyStateChange) {
      onBodyStateChange({
        bodyContentType,
        formDataFields,
        xwwwFormFields
      });
    }
  }, [bodyContentType, formDataFields, xwwwFormFields, onBodyStateChange]);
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
  
  // Handler to update requestData with local settings and assertions before sending
  const handleSendRequest = React.useCallback(() => {
    // Update parent requestData with current settings and assertions
    setRequestData({
      ...requestData,
      requestSettings: {
        userAgent,
        followRedirects,
        httpVersion,
        timeout: requestTimeout,
        autoSaveHistory
      },
      assertions: assertions.length > 0 ? assertions : undefined
    });
    
    // Small delay to ensure state is updated before sending
    setTimeout(() => {
      onSendRequest();
    }, 0);
  }, [requestData, userAgent, followRedirects, httpVersion, requestTimeout, autoSaveHistory, assertions, onSendRequest]);
  
  // Collapse states for request tab sections
  const [expandedSections, setExpandedSections] = useState({
    params: false,
    headers: false,
    auth: false,
    settings: false,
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
          handleSendRequest();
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
  const handleUrlChange = React.useCallback((url: string) => {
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
  }, [requestData, enabledParams]);

  // Handle curl import
  const handleCurlImport = React.useCallback((parsed: ParsedCurl) => {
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
  }, [requestData]);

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

  const handleAddParam = React.useCallback(() => {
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
  }, [newParamKey, newParamValue, requestData, enabledParams]);

  const handleRemoveParam = React.useCallback((key: string) => {
    const newParams = { ...requestData.params };
    delete newParams[key];
    setRequestData({ ...requestData, params: newParams });
    
    // Also remove from enabled params
    const newEnabledParams = { ...enabledParams };
    delete newEnabledParams[key];
    setEnabledParams(newEnabledParams);
  }, [requestData, enabledParams]);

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

  const handleAddHeader = React.useCallback(() => {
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
  }, [newHeaderKey, newHeaderValue, requestData, enabledHeaders]);

  const handleRemoveHeader = React.useCallback((key: string) => {
    const newHeaders = { ...requestData.headers };
    delete newHeaders[key];
    setRequestData({ ...requestData, headers: newHeaders });
    
    // Also remove from enabled headers
    const newEnabledHeaders = { ...enabledHeaders };
    delete newEnabledHeaders[key];
    setEnabledHeaders(newEnabledHeaders);
  }, [requestData, enabledHeaders]);

  const handleAuthChange = React.useCallback((authData: Partial<RequestData['auth']>) => {
    setRequestData({
      ...requestData,
      auth: { ...requestData.auth, ...authData }
    });
  }, [requestData]);

  // GET and HEAD methods should not have body
  const methodsWithoutBody = ['GET', 'HEAD'];
  const shouldDisableBody = methodsWithoutBody.includes(requestData.method);
  
  const mainTabs = [
    { id: 'request' as RequestTab, label: 'Request', icon: Settings, count: 0 },
    { id: 'body' as RequestTab, label: 'Body', icon: FileText, count: requestData.body.trim() ? 1 : 0 },
    { id: 'assertions' as RequestTab, label: 'Assertions', icon: CheckCircle, count: assertions.length }
  ];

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
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.05)'
      }}
    >
      <div className="px-4 pt-4 pb-0" style={{ borderBottomColor: 'var(--border-color)', borderBottomWidth: '1px' }}>
        {/* Collection Context Breadcrumb */}
        {collectionId && requestId && (
          <div 
            className="mb-2 px-2.5 py-1.5 rounded flex items-center gap-2 text-xs"
            style={{ 
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)'
            }}
          >
            <span style={{ color: 'var(--text-muted)' }}>Collection Mode</span>
            <span style={{ color: 'var(--text-muted)' }}>•</span>
            <span style={{ color: 'var(--text-secondary)' }}>Editing collection request</span>
            {hasUnsavedChanges && (
              <>
                <span style={{ color: 'var(--text-muted)' }}>•</span>
                <span className="font-medium" style={{ color: '#f59e0b' }}>Unsaved changes</span>
              </>
            )}
          </div>
        )}
        
        {/* Request Name Input - Only in Collection Mode */}
        {collectionId && (
          <div className="mb-2.5">
            <input
              type="text"
              placeholder="Request Name"
              value={requestName}
              onChange={(e) => onRequestNameChange?.(e.target.value)}
              className="input-field w-full font-medium"
              style={{ fontSize: '15px' }}
            />
          </div>
        )}
        
        {/* Method and URL */}
        <div className="flex gap-2 mb-3">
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
        <div className="flex gap-2 mb-3">
        <button
          onClick={handleSendRequest}
          disabled={!requestData.url || isLoading}
            className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
          title={isLoading ? '' : 'Send Request (⌘/Ctrl+Enter)'}
        >
          {isLoading ? 'Sending...' : 'Send Request'}
        </button>
          {collectionId && onSaveToCollection && (
            <button
              onClick={onSaveToCollection}
              className="btn-secondary px-3 py-1.5 flex items-center gap-2"
              title={hasUnsavedChanges ? 'Save changes to collection (Cmd+S)' : 'No unsaved changes'}
            >
              <CheckCircle className="w-4 h-4" />
              <span>Save</span>
            </button>
          )}
          <button
            onClick={() => setShowCurlImport(true)}
            title="Import curl command"
            className="btn-secondary px-3 py-1.5 flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Import</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex justify-between items-center">
          <div className="flex">
            {mainTabs.map((tab) => {
              const IconComponent = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-all relative`}
                  style={{
                    color: activeTab === tab.id ? '#60a5fa' : 'var(--text-tertiary)',
                    borderBottom: activeTab === tab.id ? '2px solid #60a5fa' : '2px solid transparent'
                  }}
                  onMouseEnter={(e) => {
                    if (activeTab !== tab.id) {
                      e.currentTarget.style.color = 'var(--text-secondary)';
                      e.currentTarget.style.borderBottomColor = 'var(--border-color)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (activeTab !== tab.id) {
                      e.currentTarget.style.color = 'var(--text-tertiary)';
                      e.currentTarget.style.borderBottomColor = 'transparent';
                    }
                  }}
                >
                  <IconComponent className="w-4 h-4" />
                  {tab.label}
                  {tab.count > 0 && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        {activeTab === 'request' && (
          <div className="p-4">
            <div className="space-y-2.5">
              {/* Params Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, params: !prev.params }))}
                className="flex items-center justify-between cursor-pointer px-3 py-2.5 rounded-md transition-all hover:bg-slate-800/40"
                style={{ 
                  backgroundColor: expandedSections.params ? 'var(--bg-secondary)' : 'transparent',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div className="flex items-center gap-2.5">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.params ? 'rotate-0' : '-rotate-90'}`} style={{ color: '#60a5fa' }} />
                  <Hash className="w-4 h-4" style={{ color: '#60a5fa' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '600' }}>
                    Parameters
                    {Object.keys(requestData.params).length > 0 && (
                      <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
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
                isEnabled={false}
                onEnabledChange={() => {}}
                keyInputRef={newParamKeyRef}
              />
            </div>
          )}

              {/* Headers Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, headers: !prev.headers }))}
                className="flex items-center justify-between cursor-pointer px-3 py-2.5 rounded-md transition-all hover:bg-slate-800/40"
                style={{ 
                  backgroundColor: expandedSections.headers ? 'var(--bg-secondary)' : 'transparent',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div className="flex items-center gap-2.5">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.headers ? 'rotate-0' : '-rotate-90'}`} style={{ color: '#fbbf24' }} />
                  <Columns className="w-4 h-4" style={{ color: '#fbbf24' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '600' }}>
                    Headers
                    {Object.keys(requestData.headers).length > 0 && (
                      <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>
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
                isEnabled={false}
                onEnabledChange={() => {}}
                keyInputRef={newHeaderKeyRef}
              />
          </div>
        )}

              {/* Authorization Section */}
              <div 
                onClick={() => setExpandedSections(prev => ({ ...prev, auth: !prev.auth }))}
                className="flex items-center justify-between cursor-pointer px-3 py-2.5 rounded-md transition-all hover:bg-slate-800/40"
                style={{ 
                  backgroundColor: expandedSections.auth ? 'var(--bg-secondary)' : 'transparent',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div className="flex items-center gap-2.5">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.auth ? 'rotate-0' : '-rotate-90'}`} style={{ color: '#a78bfa' }} />
                  <Key className="w-4 h-4" style={{ color: '#a78bfa' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '600' }}>
                    Authorization
                    {requestData.auth.type !== 'none' && (
                      <span className="ml-2 text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-tertiary)' }}>{requestData.auth.type}</span>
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
                className="flex items-center justify-between cursor-pointer px-3 py-2.5 rounded-md transition-all hover:bg-slate-800/40"
                style={{ 
                  backgroundColor: expandedSections.settings ? 'var(--bg-secondary)' : 'transparent',
                  border: '1px solid var(--border-color)'
                }}
              >
                <div className="flex items-center gap-2.5">
                  <ChevronDown className={`w-4 h-4 transition-transform ${expandedSections.settings ? 'rotate-0' : '-rotate-90'}`} style={{ color: '#14b8a6' }} />
                  <Shield className="w-4 h-4" style={{ color: '#14b8a6' }} />
                  <span style={{ color: 'var(--text-primary)', fontSize: '0.875rem', fontWeight: '600' }}>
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
            </div>
          </div>
        )}

        {activeTab === 'body' && (
          <div className="flex-1 flex flex-col overflow-hidden px-4 pt-4 pb-4">
            {/* Content Type Dropdown Selection */}
            <div className="mb-4 flex-shrink-0">
              <div className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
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
              <div className="flex-1 overflow-auto">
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
                    isEnabled={false}
                    onEnabledChange={() => {}}
                    keyInputRef={newFormKeyRef}
                  />
                </div>
              </div>
            )}

            {/* x-www-form-urlencoded Fields */}
            {bodyContentType === 'x-www-form-urlencoded' && (
              <div className="flex-1 overflow-auto">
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
                    isEnabled={false}
                    onEnabledChange={() => {}}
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

        {activeTab === 'assertions' && (
          <div className="flex-1 flex flex-col overflow-hidden px-4 pt-4 pb-4">
            <AssertionsPanel 
              assertions={assertions}
              onChange={setAssertions}
              isCompact={false}
            />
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
});

RequestPanel.displayName = 'RequestPanel';

export default RequestPanel;