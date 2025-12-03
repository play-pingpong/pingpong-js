import React, { useState } from 'react';
import { 
  Copy, 
  Download, 
  HelpCircle, 
  FileText, 
  Maximize2,
  Link as LinkIcon,
  Code,
  MessageSquare,
  Settings,
  Globe,
  LifeBuoy
} from 'lucide-react';
import { RequestData, ResponseData } from '../pages/App';
import platformAPI from '../utils/platformAPI';
import toast from 'react-hot-toast';

interface UtilityToolbarProps {
  requestData: RequestData | null;
  responseData: ResponseData | null;
  onOpenHelp?: () => void;
  onOpenSettings?: () => void;
  onOpenWebsite?: () => void;
  onOpenSupport?: () => void;
}

const UtilityToolbar: React.FC<UtilityToolbarProps> = ({ 
  requestData, 
  responseData,
  onOpenHelp,
  onOpenSettings,
  onOpenWebsite,
  onOpenSupport
}) => {
  const [hoveredButton, setHoveredButton] = useState<string | null>(null);

  const copyAsCurl = () => {
    if (!requestData) {
      toast.error('No request data available');
      return;
    }

    const { method, url, headers, body } = requestData;
    let curl = `curl -X ${method} '${url}'`;
    
    Object.entries(headers).forEach(([key, value]) => {
      curl += ` -H '${key}: ${value}'`;
    });
    
    if (body && method !== 'GET' && method !== 'HEAD') {
      curl += ` -d '${body.replace(/'/g, "'\\''")}' `;
    }
    
    navigator.clipboard.writeText(curl);
    toast.success('Copied as cURL');
  };

  const copyUrl = () => {
    if (!requestData?.url) {
      toast.error('No URL available');
      return;
    }
    navigator.clipboard.writeText(requestData.url);
    toast.success('URL copied');
  };

  const copyJson = () => {
    if (!responseData?.body) {
      toast.error('No response body available');
      return;
    }
    
    try {
      // Try to parse and format JSON
      const parsed = JSON.parse(responseData.body);
      const formatted = JSON.stringify(parsed, null, 2);
      navigator.clipboard.writeText(formatted);
      toast.success('JSON copied');
    } catch {
      // If not JSON, just copy raw
      navigator.clipboard.writeText(responseData.body);
      toast.success('Response copied');
    }
  };

  const exportResponse = () => {
    if (!responseData) {
      toast.error('No response to export');
      return;
    }

    try {
      const dataStr = JSON.stringify({
        request: requestData,
        response: responseData,
        timestamp: new Date().toISOString()
      }, null, 2);
      
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pingpong-response-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success('Response exported');
    } catch (error) {
      toast.error('Failed to export response');
    }
  };

  const openFullscreen = () => {
    if (!responseData) {
      toast.error('No response to view');
      return;
    }

    // Open response in a new window/tab
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      let formattedBody = responseData.body || '';
      
      // Try to format as JSON if possible
      try {
        const parsed = JSON.parse(formattedBody);
        formattedBody = JSON.stringify(parsed, null, 2);
      } catch {
        // Keep as-is if not JSON
      }
      
      // Escape HTML
      const escapedBody = formattedBody
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
      
      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>PingPong Response</title>
            <style>
              body {
                margin: 0;
                padding: 20px;
                background: #111827;
                color: #ffffff;
                font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
                font-size: 14px;
                line-height: 1.6;
              }
              pre {
                margin: 0;
                white-space: pre-wrap;
                word-wrap: break-word;
              }
            </style>
          </head>
          <body>
            <pre>${escapedBody}</pre>
          </body>
        </html>
      `);
      newWindow.document.close();
    }
  };

  const openHelp = () => {
    if (onOpenHelp) {
      onOpenHelp();
    } else {
      platformAPI.tabs.create({ url: 'https://pingpong.codes/docs' });
    }
  };

  const openDocs = () => {
    platformAPI.tabs.create({ url: 'https://pingpong.codes/docs' });
  };

  const openFeedback = () => {
    platformAPI.tabs.create({ url: 'https://github.com/0xdps/pingpong-extension/issues' });
  };

  const ToolbarButton: React.FC<{
    icon: React.ReactNode;
    tooltip: string;
    onClick: () => void;
    disabled?: boolean;
    id: string;
  }> = ({ icon, tooltip, onClick, disabled = false, id }) => {
    const isHovered = hoveredButton === id;
    
    return (
      <div className="relative" style={{ width: '56px' }}>
        <button
          onClick={onClick}
          disabled={disabled}
          onMouseEnter={() => setHoveredButton(id)}
          onMouseLeave={() => setHoveredButton(null)}
          className="w-full flex items-center justify-center transition-all duration-200"
          style={{
            height: '40px',
            width: '56px',
            color: disabled ? 'var(--text-muted)' : 'var(--text-secondary)',
            backgroundColor: isHovered && !disabled ? 'var(--bg-hover)' : 'transparent',
            opacity: disabled ? 0.4 : 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
            borderRadius: '4px',
            margin: '2px 4px',
          }}
        >
          <div style={{ 
            transform: isHovered && !disabled ? 'scale(1.05)' : 'scale(1)',
            transition: 'transform 0.15s ease',
            opacity: isHovered && !disabled ? 0.9 : 0.7,
            filter: isHovered && !disabled ? 'drop-shadow(0 0 4px rgba(96, 165, 250, 0.4))' : 'none'
          }}>
            {icon}
          </div>
        </button>
        
        {/* Tooltip - appears on the left */}
        {isHovered && !disabled && (
          <div
            className="absolute right-full mr-2 px-2 py-1 rounded text-xs whitespace-nowrap z-50"
            style={{
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-color)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
              pointerEvents: 'none',
              top: '50%',
              transform: 'translateY(-50%)',
            }}
          >
            {tooltip}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="flex flex-col items-center border-l flex-shrink-0"
      style={{
        width: '56px',
        backgroundColor: '#0E1117',
        borderLeftColor: 'var(--border-color)',
        borderLeftWidth: '1px',
        boxShadow: '-2px 0 8px rgba(0, 0, 0, 0.3)',
        height: '100%',
      }}
    >
      {/* Top Section - Response Actions */}
      <div 
        className="flex flex-col items-center py-2 border-b" 
        style={{ 
          borderBottomColor: 'var(--border-color)', 
          borderBottomWidth: '1px', 
          width: '100%',
          paddingTop: '8px'
        }}
      >
        <ToolbarButton
          id="copy-curl"
          icon={<Code className="w-4 h-4" />}
          tooltip="Copy as cURL"
          onClick={copyAsCurl}
          disabled={!requestData}
        />
        <ToolbarButton
          id="copy-url"
          icon={<LinkIcon className="w-4 h-4" />}
          tooltip="Copy URL"
          onClick={copyUrl}
          disabled={!requestData?.url}
        />
        <ToolbarButton
          id="copy-json"
          icon={<Copy className="w-4 h-4" />}
          tooltip="Copy JSON"
          onClick={copyJson}
          disabled={!responseData?.body}
        />
        <ToolbarButton
          id="export"
          icon={<Download className="w-4 h-4" />}
          tooltip="Export Response"
          onClick={exportResponse}
          disabled={!responseData}
        />
        <ToolbarButton
          id="fullscreen"
          icon={<Maximize2 className="w-4 h-4" />}
          tooltip="Open in Fullscreen"
          onClick={openFullscreen}
          disabled={!responseData}
        />
      </div>

      {/* Spacer */}
      <div className="flex-1" style={{ minHeight: '20px' }} />

      {/* Bottom Section - App Utilities */}
      <div 
        className="flex flex-col items-center py-2 border-t" 
        style={{ 
          borderTopColor: 'var(--border-color)', 
          borderTopWidth: '1px', 
          width: '100%',
          paddingBottom: '8px'
        }}
      >
        {/* Settings */}
        <ToolbarButton
          id="settings"
          icon={<Settings className="w-[18px] h-[18px]" />}
          tooltip="Settings (⌘⇧S)"
          onClick={() => {
            if (onOpenSettings) {
              onOpenSettings();
            }
          }}
        />
        
        {/* Help */}
        <ToolbarButton
          id="help"
          icon={<HelpCircle className="w-[18px] h-[18px]" />}
          tooltip="Help (⌘⇧H)"
          onClick={openHelp}
        />
        
        {/* Separator */}
        <div style={{ 
          width: '80%', 
          height: '1px', 
          backgroundColor: 'var(--border-color)', 
          margin: '8px 0' 
        }} />
        
        {/* Website */}
        <ToolbarButton
          id="website"
          icon={<Globe className="w-[18px] h-[18px]" />}
          tooltip="Website"
          onClick={() => {
            if (onOpenWebsite) {
              onOpenWebsite();
            } else {
              platformAPI.tabs.create({ url: 'https://pingpong.codes' });
            }
          }}
        />
        
        {/* Support */}
        <ToolbarButton
          id="support"
          icon={<LifeBuoy className="w-[18px] h-[18px]" />}
          tooltip="Support"
          onClick={() => {
            if (onOpenSupport) {
              onOpenSupport();
            } else {
              platformAPI.tabs.create({ url: 'https://www.buymeacoffee.com/0xdps' });
            }
          }}
        />
      </div>
    </div>
  );
};

export default UtilityToolbar;

