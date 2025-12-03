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
      className="flex items-center justify-between px-4 select-none border-t"
      style={{ 
        backgroundColor: 'var(--bg-secondary)',
        borderTopColor: 'var(--border-color)',
        height: '28px',
        fontSize: '11px',
        color: 'var(--text-muted)'
      }}
    >
      {/* Left section - Status items */}
      <div className="flex items-center gap-4">
        {/* Environment Selector - Compact Status Bar Variant */}
        <div className="relative">
          <button
            onClick={() => setShowEnvDropdown(!showEnvDropdown)}
            className="flex items-center gap-1.5 transition-all duration-150"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0 0.5rem',
              height: '1.75rem',
              fontSize: '0.75rem',
              color: 'rgba(255, 255, 255, 0.75)',
              cursor: 'pointer',
              background: 'transparent',
              borderRadius: showEnvDropdown ? '0.25rem' : '0.25rem',
              backgroundColor: showEnvDropdown 
                ? 'rgba(255, 255, 255, 0.12)' 
                : 'transparent',
              animation: !hasPulsed && isFirstLoad ? 'pulse-glow 1s ease-in-out' : 'none',
            }}
            onMouseEnter={(e) => {
              if (!showEnvDropdown) {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
                e.currentTarget.style.color = 'rgba(255, 255, 255, 0.9)';
              }
            }}
            onMouseLeave={(e) => {
              if (!showEnvDropdown) {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'rgba(255, 255, 255, 0.75)';
              }
            }}
            onMouseDown={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
            }}
            onMouseUp={(e) => {
              if (!showEnvDropdown) {
                e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
              }
            }}
            title="Switch Environment (⌘E)"
          >
            <Globe className="w-3.5 h-3.5" style={{ color: 'rgba(255, 255, 255, 0.75)', flexShrink: 0 }} />
            <span style={{ opacity: 0.6 }}>Environment:</span>
            <span style={{ fontWeight: 500, opacity: 0.9 }}>
              {activeEnvironment.charAt(0).toUpperCase() + activeEnvironment.slice(1)}
            </span>
            <ChevronDown 
              className="w-2.5 h-2.5 transition-transform duration-150" 
              style={{ 
                color: 'rgba(255, 255, 255, 0.75)',
                transform: showEnvDropdown ? 'rotate(180deg)' : 'rotate(0deg)'
              }} 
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
                className="absolute bottom-full left-0 mb-1 rounded-md shadow-lg z-50"
                style={{ 
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  maxHeight: '200px',
                  overflowY: 'auto',
                  minWidth: '160px',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
                }}
              >
                <div className="py-1">
                  {environments.map((env) => (
                    <button
                      key={env.name}
                      onClick={() => handleEnvironmentSwitch(env.name)}
                      className="w-full text-left px-3 py-2 text-xs transition-colors flex items-center justify-between"
                      style={{ 
                        color: env.name === activeEnvironment ? 'var(--text-primary)' : 'var(--text-secondary)',
                        backgroundColor: env.name === activeEnvironment ? 'var(--bg-tertiary)' : 'transparent'
                      }}
                      onMouseEnter={(e) => {
                        if (env.name !== activeEnvironment) {
                          e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                          e.currentTarget.style.color = 'var(--text-primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (env.name !== activeEnvironment) {
                          e.currentTarget.style.backgroundColor = 'transparent';
                          e.currentTarget.style.color = 'var(--text-secondary)';
                        }
                      }}
                    >
                      <span className="capitalize">{env.name}</span>
                      {env.name === activeEnvironment && (
                        <span style={{ color: '#60a5fa' }}>✓</span>
                      )}
                    </button>
                  ))}
                  <div className="border-t" style={{ borderColor: 'var(--border-color)' }} />
                  <button
                    onClick={() => {
                      setShowEnvDropdown(false);
                      if (onOpenEnvironmentManager) {
                        onOpenEnvironmentManager();
                      }
                    }}
                    className="w-full text-left px-3 py-2 text-xs transition-colors flex items-center gap-1"
                    style={{ color: 'var(--text-secondary)' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                      e.currentTarget.style.color = '#60a5fa';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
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
