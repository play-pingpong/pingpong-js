import React, { useState, useEffect } from 'react';
import { Activity, Clock, Globe, ChevronDown } from 'lucide-react';

interface StatusBarProps {
  version: string;
  requestCount?: number;
  lastRequestTime?: number;
  activeEnvironment?: string;
  environments?: Array<{ name: string; variables: any[] }>;
  onEnvironmentSwitch?: (envName: string) => void;
  onOpenEnvironmentManager?: () => void;
}

const StatusBar: React.FC<StatusBarProps> = ({ 
  version, 
  requestCount = 0,
  lastRequestTime,
  activeEnvironment = 'default',
  environments = [],
  onEnvironmentSwitch,
  onOpenEnvironmentManager
}) => {
  const [showEnvDropdown, setShowEnvDropdown] = useState(false);
  const [hasPulsed, setHasPulsed] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);

  // First-load pulse animation
  useEffect(() => {
    if (isFirstLoad) {
      const timer = setTimeout(() => {
        setHasPulsed(true);
        setIsFirstLoad(false);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isFirstLoad]);

  const handleEnvironmentSwitch = async (envName: string) => {
    if (onEnvironmentSwitch) {
      onEnvironmentSwitch(envName);
    }
    setShowEnvDropdown(false);
  };

  return (
    <div 
      className="flex items-center justify-between px-4 select-none border-t bg-secondary h-7 text-[11px] text-muted-foreground"
    >
      {/* Left section - Status items */}
      <div className="flex items-center gap-4">
        {/* Environment Selector - Compact Status Bar Variant */}
        <div className="relative">
          <button
            onClick={() => setShowEnvDropdown(!showEnvDropdown)}
            className={`flex items-center gap-1.5 transition-all duration-150 px-2 h-7 text-xs rounded ${
              showEnvDropdown ? 'bg-muted' : 'hover:bg-muted/50'
            }`}
            style={{
              animation: !hasPulsed && isFirstLoad ? 'pulse-glow 1s ease-in-out' : 'none',
            }}
            title="Switch Environment (⌘E)"
          >
            <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="opacity-60">Environment:</span>
            <span className="font-medium opacity-90">
              {activeEnvironment.charAt(0).toUpperCase() + activeEnvironment.slice(1)}
            </span>
            <ChevronDown 
              className={`w-2.5 h-2.5 transition-transform duration-150 text-muted-foreground ${
                showEnvDropdown ? 'rotate-180' : ''
              }`}
            />
          </button>
          
          {/* Dropdown Menu - Same as before, anchored above */}
          {showEnvDropdown && (
            <>
              <div 
                className="fixed inset-0 z-40"
                onClick={() => setShowEnvDropdown(false)}
              />
              <div 
                className="absolute bottom-full left-0 mb-1 rounded-md shadow-lg z-50 bg-secondary border max-h-[200px] overflow-y-auto min-w-[160px]"
                style={{ 
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                }}
              >
                <div className="py-1">
                  {environments.map((env) => (
                    <button
                      key={env.name}
                      onClick={() => handleEnvironmentSwitch(env.name)}
                      className={`w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between ${
                        env.name === activeEnvironment 
                          ? 'text-foreground bg-background' 
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <span className="capitalize">{env.name}</span>
                      {env.name === activeEnvironment && (
                        <span className="text-blue-400">✓</span>
                      )}
                    </button>
                  ))}
                  <div className="border-t" />
                  <button
                    onClick={() => {
                      setShowEnvDropdown(false);
                      if (onOpenEnvironmentManager) {
                        onOpenEnvironmentManager();
                      }
                    }}
                    className="w-full text-left px-3 py-2 text-xs transition-colors flex items-center gap-1 text-muted-foreground hover:bg-muted hover:text-blue-400"
                  >
                    <span>Manage Variables</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            </>
          )}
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

      <style>{`
        @keyframes pulse-glow {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(96, 165, 250, 0);
          }
          50% {
            box-shadow: 0 0 8px 2px rgba(96, 165, 250, 0.4);
          }
        }
      `}</style>
    </div>
  );
};

export default StatusBar;
