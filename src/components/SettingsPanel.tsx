import React from 'react';
import { Settings, Trash2, Download, Upload, Save, RotateCcw, Info, Moon, Sun, Monitor } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '../contexts/ThemeContext';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';

const SettingsPanel: React.FC = () => {
  const { mode, setMode } = useTheme();
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const [autoSaveHistory, setAutoSaveHistory] = React.useState(true);
  const [maxHistoryItems, setMaxHistoryItems] = React.useState(100);
  const [defaultTimeout, setDefaultTimeout] = React.useState(30000);
  const [showResponseTime, setShowResponseTime] = React.useState(true);
  const [showRequestSize, setShowRequestSize] = React.useState(true);
  const [headersViewFormat, setHeadersViewFormat] = React.useState<'list' | 'table'>('table');
  const [panelRatio, setPanelRatio] = React.useState<'25-75' | '30-70' | '40-60' | '50-50' | '60-40' | '70-30' | '75-25'>('40-60');

  React.useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const result = await new Promise<any>((resolve) => {
        chrome.storage.local.get(['appSettings', 'themeMode'], (result) => {
          resolve(result);
        });
      });
      
      // Load theme from standalone key (used by ThemeContext)
      if (result.themeMode) {
        setMode(result.themeMode);
      }
      
      // Load settings from appSettings (migration handled in App.tsx)
      if (result.appSettings) {
        const settings = result.appSettings;
        setAutoSaveHistory(settings.autoSaveHistory ?? true);
        setMaxHistoryItems(settings.maxHistoryItems ?? 100);
        setDefaultTimeout(settings.defaultTimeout ?? 30000);
        setShowResponseTime(settings.showResponseTime ?? true);
        setShowRequestSize(settings.showRequestSize ?? true);
        setHeadersViewFormat(settings.headersViewFormat ?? 'table');
        setPanelRatio(settings.panelRatio ?? '40-60');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const SETTINGS_VERSION = 1; // Keep in sync with App.tsx
      
      const settings = {
        autoSaveHistory: autoSaveHistory,
        maxHistoryItems: maxHistoryItems,
        defaultTimeout: defaultTimeout,
        showResponseTime: showResponseTime,
        showRequestSize: showRequestSize,
        headersViewFormat: headersViewFormat,
        panelRatio: panelRatio
      };
      
      // Save settings with version and theme separately
      // Theme is saved to standalone key so ThemeContext can access it
      await new Promise<void>((resolve, reject) => {
        chrome.storage.local.set({ 
          appSettings: settings,
          settingsVersion: SETTINGS_VERSION,
          themeMode: mode 
        }, () => {
          if (chrome.runtime.lastError) {
            reject(chrome.runtime.lastError);
          } else {
            resolve();
          }
        });
      });
      
      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    }
  };

  const exportData = async () => {
    try {
      const result = await chrome.storage.local.get(null);
      const dataStr = JSON.stringify(result, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `0xPingPong-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Data exported successfully!');
    } catch (error) {
      console.error('Failed to export data:', error);
      toast.error('Failed to export data');
    }
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        await chrome.storage.local.set(data);
        toast.success('Data imported successfully! Please reload the extension.');
        loadSettings();
      } catch (error) {
        console.error('Failed to import data:', error);
        toast.error('Failed to import data. Please check the file format.');
      }
    };
    reader.readAsText(file);
  };

  const clearAllData = () => {
    showConfirmation(
      {
        title: 'Clear All Data',
        message: 'Are you sure you want to clear all data? This action cannot be undone.',
        confirmText: 'Clear All',
        type: 'danger'
      },
      async () => {
        try {
          await chrome.storage.local.clear();
          toast.success('All data cleared successfully!');
          loadSettings();
        } catch (error) {
          console.error('Failed to clear data:', error);
          toast.error('Failed to clear data');
        }
      }
    );
  };

  const resetSettings = () => {
    showConfirmation(
      {
        title: 'Reset Settings',
        message: 'Reset all settings to default values?',
        confirmText: 'Reset',
        type: 'warning'
      },
      async () => {
        // Reset theme (this will trigger save through setMode)
        setMode('dark');
        
        // Reset other settings
        setAutoSaveHistory(true);
        setMaxHistoryItems(100);
        setDefaultTimeout(30000);
        setShowResponseTime(true);
        setShowRequestSize(true);
        setHeadersViewFormat('table');
        setPanelRatio('40-60');
        
        // Save the reset settings
        try {
          const settings = {
            autoSaveHistory: true,
            maxHistoryItems: 100,
            defaultTimeout: 30000,
            showResponseTime: true,
            showRequestSize: true,
            headersViewFormat: 'table' as 'list' | 'table',
            panelRatio: '40-60' as '25-75' | '30-70' | '40-60' | '50-50' | '60-40' | '70-30' | '75-25'
          };
          await chrome.storage.local.set({ 
            appSettings: settings,
            themeMode: 'dark'
          });
          toast.success('Settings reset to defaults!');
        } catch (error) {
          console.error('Failed to reset settings:', error);
          toast.error('Failed to reset settings');
        }
      }
    );
  };

  return (
    <div className="transition-colors">
      <div className="max-w-4xl mx-auto">

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* General Settings */}
          <div className="space-y-6">
            <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>General</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
                  Theme
                </label>
                <div className="custom-select max-w-xs">
                  <select
                    value={mode}
                    onChange={async (e) => {
                      const newMode = e.target.value as 'light' | 'dark' | 'system';
                      setMode(newMode);
                      // Auto-save theme immediately
                      try {
                        await chrome.storage.local.set({ themeMode: newMode });
                        toast.success(`Theme changed to ${newMode}!`);
                      } catch (error) {
                        console.error('Failed to save theme:', error);
                        toast.error('Failed to save theme');
                      }
                    }}
                    className="text-sm"
                  >
                    <option value="dark">🌙 Dark</option>
                    <option value="light">☀️ Light</option>
                    <option value="system">🖥️ System</option>
                  </select>
                </div>
                <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  System will use your OS theme preference
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Default Request Timeout (ms)
                </label>
                <input
                  type="number"
                  value={defaultTimeout}
                  onChange={(e) => setDefaultTimeout(Number(e.target.value))}
                  min="1000"
                  max="300000"
                  step="1000"
                  className="input w-full max-w-xs"
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Timeout for HTTP requests (1-300 seconds)
                </p>
              </div>
            </div>
          </div>

          {/* History Settings */}
          <div className="space-y-6">
            <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>History</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1 mr-4">
                  <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Auto-save request history
                  </label>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    Automatically save requests for later reference
                  </p>
                </div>
                <label className="switch">
                  <input
                    type="checkbox"
                    checked={autoSaveHistory}
                    onChange={(e) => setAutoSaveHistory(e.target.checked)}
                  />
                  <span className="slider"></span>
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                  Maximum History Items
                </label>
                <input
                  type="number"
                  value={maxHistoryItems}
                  onChange={(e) => setMaxHistoryItems(Number(e.target.value))}
                  min="10"
                  max="1000"
                  step="10"
                  className="input w-full max-w-xs"
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Older requests will be automatically removed
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Display Settings */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Display</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Show response time
                </label>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Display request duration in response panel
                </p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={showResponseTime}
                  onChange={(e) => setShowResponseTime(e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Show request size
                </label>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Display response size information
                </p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={showRequestSize}
                  onChange={(e) => setShowRequestSize(e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Response Headers View Format
              </label>
              <div className="custom-select max-w-xs">
                <select
                  value={headersViewFormat}
                  onChange={(e) => setHeadersViewFormat(e.target.value as 'list' | 'table')}
                  className="text-sm"
                >
                  <option value="list">📋 List View</option>
                  <option value="table">📊 Table View</option>
                </select>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Choose how to display response headers
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Panel Ratio (Request : Response)
              </label>
              <div className="max-w-xs">
                <input
                  type="range"
                  min="0"
                  max="6"
                  step="1"
                  value={['25-75', '30-70', '40-60', '50-50', '60-40', '70-30', '75-25'].indexOf(panelRatio)}
                  onChange={(e) => {
                    const ratios: Array<'25-75' | '30-70' | '40-60' | '50-50' | '60-40' | '70-30' | '75-25'> = 
                      ['25-75', '30-70', '40-60', '50-50', '60-40', '70-30', '75-25'];
                    setPanelRatio(ratios[parseInt(e.target.value)]);
                  }}
                  className="w-full h-2 rounded-lg cursor-pointer"
                  style={{
                    background: 'var(--bg-tertiary)',
                    accentColor: 'var(--color-primary)'
                  }}
                />
                <div className="flex justify-between text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                  <span>25:75</span>
                  <span>30:70</span>
                  <span>40:60</span>
                  <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>50:50</span>
                  <span>60:40</span>
                  <span>70:30</span>
                  <span>75:25</span>
                </div>
                <p className="text-center text-sm mt-2 font-medium" style={{ color: 'var(--color-primary)' }}>
                  {panelRatio.replace('-', ' : ')}
                </p>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Adjust the width ratio between panels
              </p>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Data Management</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-md">
              <button
                onClick={exportData}
                className="flex items-center justify-center gap-2 btn-secondary"
              >
                <Download className="w-4 h-4" />
                Export Data
              </button>
              <label className="flex items-center justify-center gap-2 btn-secondary cursor-pointer">
                <Upload className="w-4 h-4" />
                Import Data
                <input
                  type="file"
                  accept=".json"
                  onChange={importData}
                  className="hidden"
                />
              </label>
            </div>
            
            <button
              onClick={clearAllData}
              className="max-w-md flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-6 mt-8" style={{ borderTopColor: 'var(--border-color)', borderTopWidth: '1px' }}>
          <button
            onClick={saveSettings}
            className="flex items-center gap-2 btn-primary"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
          <button
            onClick={resetSettings}
            className="flex items-center gap-2 btn-secondary"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </button>
          <button
            onClick={async () => {
              const all = await chrome.storage.local.get(null);
              console.log('=== ALL STORAGE DATA ===');
              console.log('Full storage:', JSON.stringify(all, null, 2));
              console.log('appSettings:', all.appSettings);
              console.log('themeMode:', all.themeMode);
              console.log('history items:', all.history?.length || 0);
            }}
            className="flex items-center gap-2 btn-secondary"
          >
            <Info className="w-4 h-4" />
            Debug Storage
          </button>
        </div>

        {/* About */}
        <div className="pt-6 mt-6" style={{ borderTopColor: 'var(--border-color)', borderTopWidth: '1px' }}>
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-0xdps-500 mt-0.5" />
            <div>
              <h4 className="font-medium" style={{ color: 'var(--text-secondary)' }}>About 0xPingPong</h4>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                A powerful API testing tool built for developers. Test HTTP requests,
                inspect responses, and manage your API workflow efficiently.
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                © {new Date().getFullYear()} <span className="text-white font-semibold">0xPingPong</span> — All rights reserved. Powered by <a href="https://0xdps.xyz" target="_blank" rel="noopener noreferrer" className="text-0xdps-500 underline hover:text-0xdps-400">0xdps</a>
              </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Confirmation Popup */}
      <ConfirmationPopup
        isOpen={isOpen}
        onClose={hideConfirmation}
        onConfirm={handleConfirm}
        title={options?.title || ''}
        message={options?.message || ''}
        confirmText={options?.confirmText}
        cancelText={options?.cancelText}
        type={options?.type}
      />
    </div>
  );
};

export default SettingsPanel;