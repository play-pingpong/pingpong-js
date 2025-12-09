import React, { useState, useEffect } from 'react';
import { Activity, Clock, Globe, ChevronDown } from 'lucide-react';
import { Button } from './ui/button';
import { cn } from '@/lib/utils';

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
          <Button
            onClick={() => setShowEnvDropdown(!showEnvDropdown)}
            variant="ghost"
            size="sm"
            className={cn(
              "flex items-center gap-1.5 h-7 text-xs px-2",
              showEnvDropdown && 'bg-muted',
              !hasPulsed && isFirstLoad && 'animate-pulse'
            )}
            title="Switch Environment (⌘E)"
          >
            <Globe className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="opacity-60">Environment:</span>
            <span className="font-medium opacity-90">
              {activeEnvironment.charAt(0).toUpperCase() + activeEnvironment.slice(1)}
            </span>
            <ChevronDown 
              className={cn(
                "w-2.5 h-2.5 transition-transform duration-150 text-muted-foreground",
                showEnvDropdown && 'rotate-180'
              )}
            />
          </Button>
          
          {/* Dropdown Menu - Same as before, anchored above */}
          {showEnvDropdown && (
            <>
              <div 
                className="fixed inset-0 z-40"
                onClick={() => setShowEnvDropdown(false)}
              />
              <div className="absolute bottom-full left-0 mb-1 rounded-md shadow-lg z-50 bg-secondary border max-h-[200px] overflow-y-auto min-w-[160px]">
                <div className="py-1">
                  {environments.map((env) => (
                    <Button
                      key={env.name}
                      onClick={() => handleEnvironmentSwitch(env.name)}
                      variant="ghost"
                      className={cn(
                        "w-full justify-between text-left px-3 py-2 h-auto text-xs font-normal",
                        env.name === activeEnvironment 
                          ? 'text-foreground bg-background' 
                          : 'text-muted-foreground'
                      )}
                    >
                      <span className="capitalize">{env.name}</span>
                      {env.name === activeEnvironment && (
                        <span className="text-blue-400">✓</span>
                      )}
                    </Button>
                  ))}
                  <div className="border-t" />
                  <Button
                    onClick={() => {
                      setShowEnvDropdown(false);
                      if (onOpenEnvironmentManager) {
                        onOpenEnvironmentManager();
                      }
                    }}
                    variant="ghost"
                    className="w-full justify-start text-left px-3 py-2 h-auto text-xs font-normal text-muted-foreground hover:text-blue-400"
                  >
                    <span>Manage Variables</span>
                    <span className="ml-auto">→</span>
                  </Button>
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
    </div>
  );
};

export default StatusBar;
