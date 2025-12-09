import React, { useState } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { RequestData } from '../pages/App';
import toast from 'react-hot-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { cn } from '@/lib/utils';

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
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Export Code</DialogTitle>
        </DialogHeader>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col space-y-4">
          {/* Language Selector */}
          <div>
            <label className="block text-sm font-medium mb-2 text-foreground">
              Language
            </label>
            <Select
              value={selectedLanguage}
              onValueChange={(value) => setSelectedLanguage(value as ExportLanguage)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="curl">cURL</SelectItem>
                {/* Future: Add more languages here */}
                {/* <SelectItem value="javascript">JavaScript (fetch)</SelectItem> */}
                {/* <SelectItem value="python">Python (requests)</SelectItem> */}
                {/* <SelectItem value="node">Node.js (axios)</SelectItem> */}
              </SelectContent>
            </Select>
          </div>

          {/* Code Display */}
          <div className="flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground">
                Generated {selectedLanguage === 'curl' ? 'cURL' : selectedLanguage} command
              </span>
              <Button
                onClick={handleCopy}
                variant={copied ? "secondary" : "default"}
                size="sm"
                className={cn(copied && "text-green-500 dark:text-green-400")}
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 mr-2" />
                    Copy
                  </>
                )}
              </Button>
            </div>
            
            <div className="flex-1 rounded-md p-4 overflow-auto scrollbar-thin bg-background border min-h-[200px]">
              <pre className="text-green-500 dark:text-green-400 font-mono text-sm whitespace-pre-wrap break-all">
                {code}
              </pre>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CodeExportModal;

