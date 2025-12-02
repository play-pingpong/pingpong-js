import React from 'react';
import { Globe, Activity, Clock } from 'lucide-react';

interface StatusBarProps {
  activeEnvironment: string;
  version: string;
  requestCount?: number;
  lastRequestTime?: number;
}

const StatusBar: React.FC<StatusBarProps> = ({ 
  activeEnvironment, 
  version, 
  requestCount = 0,
  lastRequestTime 
}) => {
  return (
    <div 
      className="flex items-center justify-between px-4 select-none border-t"
      style={{ 
        backgroundColor: 'var(--bg-secondary)',
        borderTopColor: 'var(--border-color)',
        height: '24px',
        fontSize: '11px',
        color: 'var(--text-muted)'
      }}
    >
      {/* Left section */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5" title="Active Environment">
          <Globe className="w-3 h-3" />
          <span className="capitalize font-medium">{activeEnvironment}</span>
        </div>
        
        {requestCount > 0 && (
          <div className="flex items-center gap-1.5" title="Total Requests Sent">
            <Activity className="w-3 h-3" />
            <span>{requestCount} request{requestCount !== 1 ? 's' : ''}</span>
          </div>
        )}
        
        {lastRequestTime !== undefined && lastRequestTime > 0 && (
          <div className="flex items-center gap-1.5" title="Last Request Time">
            <Clock className="w-3 h-3" />
            <span>{lastRequestTime}ms</span>
          </div>
        )}
      </div>
      
      {/* Right section */}
      <div className="flex items-center gap-4">
        <span>PingPong v{version}</span>
      </div>
    </div>
  );
};

export default StatusBar;
