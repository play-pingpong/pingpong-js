import React from 'react';
import { Settings, Trash2, Download, Upload, Save, RotateCcw, Info, Moon, Sun, Monitor, Shield, Key, Lock, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import CustomSelect from './CustomSelect';
import { useTheme } from '../contexts/ThemeContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import ConfirmationPopup from './ConfirmationPopup';
import PassphraseModal from './PassphraseModal';
import PermissionsManager from './PermissionsManager';
import { useConfirmation } from '../hooks/useConfirmation';
import { maskSensitiveData, decryptData } from '../utils/encryption';
import platformAPI from '../utils/platformAPI';
import { setDebugMode as setGlobalDebugMode } from '../utils/debug';
import FEATURES from '../config/features';

const SettingsPanel: React.FC = () => {
  const { mode, setMode } = useTheme();
  const { isPassphraseSet, setPassphrase, clearPassphrase } = usePassphrase();
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const [autoSaveHistory, setAutoSaveHistory] = React.useState(true);
  const [showPassphraseModal, setShowPassphraseModal] = React.useState(false);
  const [passphraseMode, setPassphraseMode] = React.useState<'setup' | 'enter' | 'change'>('setup');
  const [passphraseAction, setPassphraseAction] = React.useState<((passphrase: string) => Promise<void>) | null>(null);
  const [maxHistoryItems, setMaxHistoryItems] = React.useState(100);
  const [defaultTimeout, setDefaultTimeout] = React.useState(30000);
  const [showResponseTime, setShowResponseTime] = React.useState(true);
  const [showRequestSize, setShowRequestSize] = React.useState(true);
  const [headersViewFormat, setHeadersViewFormat] = React.useState<'list' | 'table'>('table');
  // New default request settings
  const [defaultUserAgent, setDefaultUserAgent] = React.useState('Mozilla/5.0 (PingPong API Client)');
  const [defaultFollowRedirects, setDefaultFollowRedirects] = React.useState(true);
  const [defaultHttpVersion, setDefaultHttpVersion] = React.useState<'1.1' | '2'>('1.1');
  const [debugMode, setDebugMode] = React.useState(false);

  React.useEffect(() => {
    loadSettings();
  }, []);

  const handleSetupPassphrase = async (passphrase: string) => {
    await setPassphrase(passphrase);
    toast.success('Passphrase set successfully!');
    setShowPassphraseModal(false);
  };

  const handleRemovePassphrase = () => {
    showConfirmation(
      {
        title: 'Remove Passphrase',
        message: 'This will decrypt all your history and store it unencrypted. Are you sure?',
        confirmText: 'Remove Passphrase',
        type: 'danger'
      },
      async () => {
        await clearPassphrase();
        toast.success('Passphrase removed!');
      }
    );
  };

  const loadSettings = async () => {
    try {
      const result = await platformAPI.storage.get(['appSettings', 'themeMode']);
      
      // Load theme
      if (result.themeMode) {
        setMode(result.themeMode);
      }
      
      // Load settings (defaults/migration handled by background.ts)
      if (result.appSettings) {
        const s = result.appSettings;
        setAutoSaveHistory(s.autoSaveHistory ?? true);
        setMaxHistoryItems(s.maxHistoryItems ?? 100);
        setDefaultTimeout(s.defaultTimeout ?? 30000);
        setShowResponseTime(s.showResponseTime ?? true);
        setShowRequestSize(s.showRequestSize ?? true);
        setHeadersViewFormat(s.headersViewFormat ?? 'table');
        setDefaultUserAgent(s.defaultUserAgent ?? 'Mozilla/5.0 (PingPong API Client)');
        setDefaultFollowRedirects(s.defaultFollowRedirects ?? true);
        setDefaultHttpVersion(s.defaultHttpVersion ?? '1.1');
        setDebugMode(s.debugMode ?? false);
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      const settings = {
        autoSaveHistory,
        maxHistoryItems,
        defaultTimeout,
        showResponseTime,
        showRequestSize,
        headersViewFormat,
        defaultUserAgent,
        defaultFollowRedirects,
        defaultHttpVersion,
        debugMode
      };
      
      await platformAPI.storage.set({ 
        appSettings: settings,
        themeMode: mode 
      });
      
      toast.success('Settings saved successfully!');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    }
  };

  const exportData = async () => {
    // If passphrase is set, require it for export
    if (isPassphraseSet) {
      setPassphraseMode('enter');
      const action = async (passphrase: string) => {
        await performExport(passphrase);
      };
      setPassphraseAction(() => action);
      setShowPassphraseModal(true);
    } else {
      await performExport(null);
    }
  };

  const performExport = async (passphrase: string | null) => {
    showConfirmation(
      {
        title: '⚠️ Export Data',
        message: 'Sensitive data (API keys, tokens, passwords) will be MASKED in the export file for security.',
        confirmText: 'Export with Masked Data',
        type: 'warning'
      },
      async () => {
        try {
          const result = await platformAPI.storage.get(null);
          
          // Decrypt and mask history items if encrypted
          if (result.history) {
            const decryptedHistory = await Promise.all(
              result.history.map(async (item: any) => {
                if (item.encrypted && passphrase) {
                  try {
                    const request = JSON.parse(await decryptData(item.request, passphrase));
                    const response = JSON.parse(await decryptData(item.response, passphrase));
                    return {
                      ...item,
                      encrypted: false,
                      request: maskSensitiveData(request),
                      response
                    };
                  } catch (error) {
                    console.error('Failed to decrypt item:', error);
                    return null;
                  }
                }
                return {
                  ...item,
                  request: maskSensitiveData(item.request)
                };
              })
            );
            result.history = decryptedHistory.filter(Boolean);
          }
          
          const dataStr = JSON.stringify(result, null, 2);
          const dataBlob = new Blob([dataStr], { type: 'application/json' });
          
          const url = URL.createObjectURL(dataBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `PingPong-data-MASKED-${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          toast.success('Data exported with sensitive info masked!');
        } catch (error) {
          console.error('Failed to export data:', error);
          toast.error('Failed to export data');
        }
      }
    );
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        await platformAPI.storage.set(data);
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
          await platformAPI.storage.clear();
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
        
        // Save the reset settings
        try {
          const settings = {
            autoSaveHistory: true,
            maxHistoryItems: 100,
            defaultTimeout: 30000,
            showResponseTime: true,
            showRequestSize: true,
            headersViewFormat: 'table' as 'list' | 'table'
          };
          await platformAPI.storage.set({ 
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

        {/* Request Defaults - Core settings for API requests */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Request Defaults</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Configure default behavior for new HTTP requests
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Request Timeout (ms)
              </label>
              <input
                type="number"
                value={defaultTimeout}
                onChange={(e) => setDefaultTimeout(Number(e.target.value))}
                min="1000"
                max="300000"
                step="1000"
                className="input-field w-full"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Default timeout for HTTP requests (1-300 seconds)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                HTTP Version
              </label>
              <CustomSelect
                value={defaultHttpVersion}
                onChange={(value) => setDefaultHttpVersion(value as '1.1' | '2')}
                options={[
                  { value: '1.1', label: 'HTTP/1.1' },
                  { value: '2', label: 'HTTP/2' }
                ]}
                className="w-full"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Default HTTP protocol version for new requests
              </p>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                User-Agent
              </label>
              <CustomSelect
                value={defaultUserAgent}
                onChange={setDefaultUserAgent}
                options={[
                  { value: 'Mozilla/5.0 (PingPong API Client)', label: 'PingPong API Client' },
                  { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', label: 'Chrome (Windows)' },
                  { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36', label: 'Chrome (macOS)' },
                  { value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0', label: 'Firefox (Windows)' },
                  { value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15', label: 'Safari (macOS)' }
                ]}
                className="w-full"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Default User-Agent header for new requests
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Follow Redirects
                </label>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Automatically follow HTTP 3xx redirects by default
                </p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={defaultFollowRedirects}
                  onChange={(e) => setDefaultFollowRedirects(e.target.checked)}
                />
                <span className="slider"></span>
              </label>
            </div>
          </div>
        </div>

        {/* History & Storage - Settings related to request history */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>History & Storage</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Manage how request history is saved and retained
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  Auto-save history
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
                className="input-field w-full"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Older requests will be automatically removed
              </p>
            </div>
          </div>
        </div>

        {/* Appearance & Display - UI and visual preferences */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Appearance & Display</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Customize the interface and visual presentation
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-secondary)' }}>
                Theme
              </label>
              <CustomSelect
                value={mode}
                onChange={(value) => {
                  const newMode = value as 'light' | 'dark' | 'system';
                  setMode(newMode);
                }}
                options={[
                  { value: 'dark', label: '🌙 Dark' },
                  { value: 'light', label: '☀️ Light' },
                  { value: 'system', label: '🖥️ System' }
                ]}
                className="w-full"
              />
              <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                System will use your OS theme preference
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                Headers View Format
              </label>
              <CustomSelect
                value={headersViewFormat}
                onChange={(value) => setHeadersViewFormat(value as 'list' | 'table')}
                options={[
                  { value: 'list', label: '📋 List View' },
                  { value: 'table', label: '📊 Table View' }
                ]}
                className="w-full"
              />
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                Choose how to display response headers
              </p>
            </div>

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

          </div>
        </div>

        {/* Security & Privacy - Encryption and data protection */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
            <Shield className="w-5 h-5 text-green-500" />
            Security & Privacy
          </h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Protect your sensitive data with encryption
          </p>
          
          {/* Passphrase Management */}
          <div className="mb-4 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock className={`w-5 h-5 ${isPassphraseSet ? 'text-green-500' : 'text-gray-500'}`} />
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    Passphrase Encryption
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {isPassphraseSet ? 'Your history is encrypted with your passphrase' : 'Set a passphrase to encrypt your history'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {!isPassphraseSet ? (
                  <button
                    onClick={() => {
                      setPassphraseMode('setup');
                      setShowPassphraseModal(true);
                    }}
                    className="btn-primary text-sm px-4 py-2"
                  >
                    <Key className="w-4 h-4 inline mr-1" />
                    Set Passphrase
                  </button>
                ) : (
                  <button
                    onClick={handleRemovePassphrase}
                    className="btn-secondary text-sm px-4 py-2"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
          
          <div className="space-y-3 p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Your data is encrypted
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  All request history including API keys, tokens, and passwords are encrypted using AES-256-GCM before storage. Your data is as secure as your browser itself.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Export protection
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  When exporting data, all sensitive information (API keys, tokens, passwords) is automatically masked to prevent accidental exposure.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                  Local storage only
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  All data stays in your browser's local storage. Nothing is sent to external servers or cloud services.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Developer Options */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Developer Options</h3>
          <div className="flex items-center justify-between p-3 rounded-md" style={{ backgroundColor: 'var(--bg-tertiary)' }}>
            <div>
              <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>Debug Mode</label>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Enable detailed console logging for troubleshooting</p>
            </div>
            <input
              type="checkbox"
              checked={debugMode}
              onChange={async (e) => {
                const newValue = e.target.checked;
                setDebugMode(newValue);
                // Auto-save debug mode immediately
                try {
                  const result = await platformAPI.storage.get('appSettings');
                  const settings = result.appSettings || {};
                  await platformAPI.storage.set({ 
                    appSettings: { ...settings, debugMode: newValue } 
                  });
                  // Update global debug flag
                  setGlobalDebugMode(newValue);
                  toast.success(`Debug mode ${newValue ? 'enabled' : 'disabled'}`);
                } catch (error) {
                  console.error('Failed to save debug mode:', error);
                  toast.error('Failed to save debug mode');
                }
              }}
              className="w-4 h-4 rounded cursor-pointer"
              style={{ accentColor: 'var(--accent-color)' }}
            />
          </div>
        </div>

        {/* Data Management - Import, export, and clear data */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Data Management</h3>
          <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
            Import, export, or clear your data
          </p>
          <div className="flex justify-between items-center gap-3">
            <div className="flex gap-3">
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
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </button>
          </div>
        </div>

        {/* Permissions Management */}
        {platformAPI.permissions && (
          <div className="mb-8">
            <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Site Permissions</h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              Manage which websites PingPong can access. Permissions are requested automatically when you make requests to new domains.
            </p>
            <PermissionsManager />
          </div>
        )}

        {/* PWA Installation - Progressive Web App (Hidden by feature flag) */}
        {FEATURES.PWA_INSTALLATION && (
          <div className="mb-8">
            <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Progressive Web App</h3>
            <p className="text-xs mb-4" style={{ color: 'var(--text-muted)' }}>
              Install PingPong as a standalone app that works offline and across all browsers
            </p>
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--bg-tertiary)', borderColor: 'var(--border-color)', borderWidth: '1px' }}>
              <div className="flex items-start gap-3 mb-4">
                <Smartphone className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>
                    Install as Standalone App
                  </h4>
                  <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
                    Get the same powerful features in a standalone app that:
                  </p>
                  <ul className="text-xs space-y-1 mb-3" style={{ color: 'var(--text-muted)' }}>
                    <li>✅ Works offline after first visit</li>
                    <li>✅ Opens in its own window (no browser UI)</li>
                    <li>✅ Auto-updates when online</li>
                    <li>✅ Works on Chrome, Edge, Firefox, and Safari</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    // Reset the dismissed flag and reload
                    await platformAPI.storage.set({ 'pwa-install-banner-dismissed': false });
                    window.location.reload();
                  }}
                  className="flex items-center gap-2 btn-primary text-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  Show Install Banner
                </button>
                <button
                  onClick={() => {
                    platformAPI.tabs.create({ url: 'https://app.pingpong.codes' });
                  }}
                  className="flex items-center gap-2 btn-secondary text-sm"
                >
                  Open PWA
                </button>
              </div>
            </div>
          </div>
        )}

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
        </div>

        {/* About */}
        <div className="pt-6 mt-6" style={{ borderTopColor: 'var(--border-color)', borderTopWidth: '1px' }}>
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium" style={{ color: 'var(--text-secondary)' }}>About PingPong</h4>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                A powerful API testing tool built for developers. Test HTTP requests,
                inspect responses, and manage your API workflow efficiently.
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                © {new Date().getFullYear()} <span className="text-white font-semibold">PingPong</span> — All rights reserved. Crafted by <a href="https://0xdps.xyz" target="_blank" rel="noopener noreferrer" className="text-primary-500 underline hover:text-primary-400">0xdps</a>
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
      
      {/* Passphrase Modal */}
      <PassphraseModal
        isOpen={showPassphraseModal}
        onClose={() => setShowPassphraseModal(false)}
        onSubmit={async (passphrase: string) => {
          if (passphraseMode === 'setup') {
            await handleSetupPassphrase(passphrase);
          } else if (passphraseAction) {
            await passphraseAction(passphrase);
            setShowPassphraseModal(false);
          }
        }}
        title={passphraseMode === 'setup' ? 'Set Passphrase' : 'Enter Passphrase'}
        description={
          passphraseMode === 'setup'
            ? 'Create a passphrase to encrypt your request history. This passphrase will be required for exports and imports.'
            : 'Enter your passphrase to continue.'
        }
        mode={passphraseMode}
        showSkip={false}
      />
    </div>
  );
};

export default SettingsPanel;