import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { RequestData } from '../pages/App';
import toast from 'react-hot-toast';
import CustomSelect from './CustomSelect';

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  requestData: RequestData | null;
  bodyContentType?: 'none' | 'form-data' | 'x-www-form-urlencoded' | 'raw' | 'binary';
  formDataFields?: Record<string, string>;
  xwwwFormFields?: Record<string, string>;
}

type ExportLanguage = 'curl';

const CodeExportModal: React.FC<CodeExportModalProps> = ({
  isOpen,
  onClose,
  requestData,
  bodyContentType = 'none',
  formDataFields = {},
  xwwwFormFields = {}
}) => {
  const [selectedLanguage, setSelectedLanguage] = useState<ExportLanguage>('curl');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !requestData) return null;

  const generateCurlCommand = () => {
    const { method, url, headers, body, auth } = requestData;
    let curlCommand = `curl -X ${method}`;
    
    // Add URL
    if (url) {
      curlCommand += ` "${url}"`;
    }
    
    // Add headers
    Object.entries(headers).forEach(([key, value]) => {
      if (value) {
        curlCommand += ` \\\n  -H "${key}: ${value}"`;
      }
    });
    
    // Add auth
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

  const generateCode = () => {
    switch (selectedLanguage) {
      case 'curl':
        return generateCurlCommand();
      default:
        return '';
    }
  };

  const handleCopy = () => {
    const code = generateCode();
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success('Copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const code = generateCode();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center"
        onClick={onClose}
      >
        {/* Modal */}
        <div
          className="relative bg-[var(--bg-secondary)] rounded-lg shadow-xl border border-[var(--border-color)] max-w-3xl w-full mx-4 max-h-[80vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[var(--border-color)]">
            <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
              Export Code
            </h2>
            <button
              onClick={onClose}
              className="p-1 rounded hover:bg-[var(--bg-tertiary)] transition-colors"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col p-4">
            {/* Language Selector */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Language
              </label>
              <CustomSelect
                value={selectedLanguage}
                onChange={(value) => setSelectedLanguage(value as ExportLanguage)}
                options={[
                  { value: 'curl', label: 'cURL' }
                  // Future: Add more languages here
                  // { value: 'javascript', label: 'JavaScript (fetch)' },
                  // { value: 'python', label: 'Python (requests)' },
                  // { value: 'node', label: 'Node.js (axios)' },
                ]}
                className="w-full"
              />
            </div>

            {/* Code Display */}
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Generated {selectedLanguage === 'curl' ? 'cURL' : selectedLanguage} command
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors"
                  style={{
                    backgroundColor: copied ? 'var(--bg-tertiary)' : 'var(--bg-tertiary)',
                    color: copied ? '#10b981' : 'var(--text-primary)'
                  }}
                  onMouseEnter={(e) => {
                    if (!copied) {
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!copied) {
                      e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    }
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              
              <div 
                className="flex-1 rounded-md p-4 overflow-auto scrollbar-thin" 
                style={{ 
                  backgroundColor: 'var(--bg-primary)', 
                  borderColor: 'var(--border-color)', 
                  borderWidth: '1px',
                  minHeight: '200px'
                }}
              >
                <pre className="text-green-400 font-mono text-sm whitespace-pre-wrap break-all">
                  {code}
                </pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default CodeExportModal;

