import React from 'react';
import { Settings, Trash2, Download, Upload, Save, RotateCcw, Info, Moon, Sun, Monitor, Shield, Key, Lock, Smartphone } from 'lucide-react';
import toast from 'react-hot-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { useTheme } from '../contexts/ThemeContext';
import { usePassphrase } from '../contexts/PassphraseContext';
import ConfirmationPopup from './ConfirmationPopup';
import PassphraseModal from './PassphraseModal';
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
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Request Defaults</h3>
          <p className="text-xs mb-4 text-muted-foreground">
            Configure default behavior for new HTTP requests
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-medium mb-2 text-muted-foreground">
                Request Timeout (ms)
              </Label>
              <Input
                type="number"
                value={defaultTimeout}
                onChange={(e) => setDefaultTimeout(Number(e.target.value))}
                min="1000"
                max="300000"
                step="1000"
                className="w-full"
              />
              <p className="text-xs mt-1 text-muted-foreground">
                Default timeout for HTTP requests (1-300 seconds)
              </p>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 text-muted-foreground">
                HTTP Version
              </Label>
              <Select
                value={defaultHttpVersion}
                onValueChange={(value) => setDefaultHttpVersion(value as '1.1' | '2')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select HTTP version" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1.1">HTTP/1.1</SelectItem>
                  <SelectItem value="2">HTTP/2</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs mt-1 text-muted-foreground">
                Default HTTP protocol version for new requests
              </p>
            </div>

            <div className="lg:col-span-2">
              <Label className="text-sm font-medium mb-2 text-muted-foreground">
                User-Agent
              </Label>
              <Select
                value={defaultUserAgent}
                onValueChange={setDefaultUserAgent}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select user agent" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Mozilla/5.0 (PingPong API Client)">PingPong API Client</SelectItem>
                  <SelectItem value="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36">Chrome (Windows)</SelectItem>
                  <SelectItem value="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36">Chrome (macOS)</SelectItem>
                  <SelectItem value="Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0">Firefox (Windows)</SelectItem>
                  <SelectItem value="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15">Safari (macOS)</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs mt-1 text-muted-foreground">
                Default User-Agent header for new requests
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <Label className="text-sm font-medium text-muted-foreground">
                  Follow Redirects
                </Label>
                <p className="text-xs text-muted-foreground">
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
          <h3 className="text-md font-medium mb-4 text-muted-foreground">History & Storage</h3>
          <p className="text-xs mb-4 text-muted-foreground">
            Manage how request history is saved and retained
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <Label className="text-sm font-medium text-muted-foreground">
                  Auto-save history
                </Label>
                <p className="text-xs text-muted-foreground">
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
              <Label className="text-sm font-medium mb-2 text-muted-foreground">
                Maximum History Items
              </Label>
              <Input
                type="number"
                value={maxHistoryItems}
                onChange={(e) => setMaxHistoryItems(Number(e.target.value))}
                min="10"
                max="1000"
                step="10"
                className="w-full"
              />
              <p className="text-xs mt-1 text-muted-foreground">
                Older requests will be automatically removed
              </p>
            </div>
          </div>
        </div>

        {/* Appearance & Display - UI and visual preferences */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Appearance & Display</h3>
          <p className="text-xs mb-4 text-muted-foreground">
            Customize the interface and visual presentation
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <Label className="text-sm font-medium mb-3 text-muted-foreground">
                Theme
              </Label>
              <Select
                value={mode}
                onValueChange={(value) => {
                  const newMode = value as 'light' | 'dark' | 'system';
                  setMode(newMode);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select theme" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dark">🌙 Dark</SelectItem>
                  <SelectItem value="light">☀️ Light</SelectItem>
                  <SelectItem value="system">🖥️ System</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs mt-2 text-muted-foreground">
                System will use your OS theme preference
              </p>
            </div>

            <div>
              <Label className="text-sm font-medium mb-2 text-muted-foreground">
                Headers View Format
              </Label>
              <Select
                value={headersViewFormat}
                onValueChange={(value) => setHeadersViewFormat(value as 'list' | 'table')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select view format" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="list">📋 List View</SelectItem>
                  <SelectItem value="table">📊 Table View</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs mt-1 text-muted-foreground">
                Choose how to display response headers
              </p>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex-1 mr-4">
                <Label className="text-sm font-medium text-muted-foreground">
                  Show response time
                </Label>
                <p className="text-xs text-muted-foreground">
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
                <Label className="text-sm font-medium text-muted-foreground">
                  Show request size
                </Label>
                <p className="text-xs text-muted-foreground">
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
          <h3 className="text-md font-medium mb-4 flex items-center gap-2 text-muted-foreground">
            <Shield className="w-5 h-5 text-green-500" />
            Security & Privacy
          </h3>
          <p className="text-xs mb-4 text-muted-foreground">
            Protect your sensitive data with encryption
          </p>
          
          {/* Passphrase Management */}
          <Card className="mb-4 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lock className={`w-5 h-5 ${isPassphraseSet ? 'text-green-500' : 'text-gray-500'}`} />
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Passphrase Encryption
                  </p>
                  <p className="text-xs mt-0.5 text-muted-foreground">
                    {isPassphraseSet ? 'Your history is encrypted with your passphrase' : 'Set a passphrase to encrypt your history'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {!isPassphraseSet ? (
                  <Button
                    onClick={() => {
                      setPassphraseMode('setup');
                      setShowPassphraseModal(true);
                    }}
                    className="text-sm px-4 py-2"
                  >
                    <Key className="w-4 h-4 inline mr-1" />
                    Set Passphrase
                  </Button>
                ) : (
                  <Button
                    onClick={handleRemovePassphrase}
                    variant="secondary"
                    className="text-sm px-4 py-2"
                  >
                    Remove
                  </Button>
                )}
              </div>
            </div>
          </Card>
          
          <Card className="space-y-3 p-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5">
                <svg className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  Your data is encrypted
                </p>
                <p className="text-xs mt-1 text-muted-foreground">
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
                <p className="text-sm font-medium text-foreground">
                  Export protection
                </p>
                <p className="text-xs mt-1 text-muted-foreground">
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
                <p className="text-sm font-medium text-foreground">
                  Local storage only
                </p>
                <p className="text-xs mt-1 text-muted-foreground">
                  All data stays in your browser's local storage. Nothing is sent to external servers or cloud services.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Developer Options */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Developer Options</h3>
          <Card className="flex items-center justify-between p-3">
            <div>
              <Label className="text-sm font-medium text-foreground">Debug Mode</Label>
              <p className="text-xs mt-0.5 text-muted-foreground">Enable detailed console logging for troubleshooting</p>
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
              className="w-4 h-4 rounded cursor-pointer accent-primary"
            />
          </Card>
        </div>

        {/* Data Management - Import, export, and clear data */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Data Management</h3>
          <p className="text-xs mb-4 text-muted-foreground">
            Import, export, or clear your data
          </p>
          <div className="flex justify-between items-center gap-3">
            <div className="flex gap-3">
              <Button
                onClick={exportData}
                variant="secondary"
                className="flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                Export Data
              </Button>
              <Label className="flex items-center justify-center gap-2 cursor-pointer">
                <Button variant="secondary" className="flex items-center gap-2">
                  <Upload className="w-4 h-4" />
                  Import Data
                </Button>
                <input
                  type="file"
                  accept=".json"
                  onChange={importData}
                  className="hidden"
                />
              </Label>
            </div>
            
            <Button
              onClick={clearAllData}
              variant="destructive"
              className="flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Clear All Data
            </Button>
          </div>
        </div>

        {/* PWA Installation - Progressive Web App (Hidden by feature flag) */}
        {FEATURES.PWA_INSTALLATION && (
          <div className="mb-8">
            <h3 className="text-md font-medium mb-4 text-muted-foreground">Progressive Web App</h3>
            <p className="text-xs mb-4 text-muted-foreground">
              Install PingPong as a standalone app that works offline and across all browsers
            </p>
            <Card className="p-4 border">
              <div className="flex items-start gap-3 mb-4">
                <Smartphone className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-sm font-medium mb-2 text-foreground">
                    Install as Standalone App
                  </h4>
                  <p className="text-xs mb-3 text-muted-foreground">
                    Get the same powerful features in a standalone app that:
                  </p>
                  <ul className="text-xs space-y-1 mb-3 text-muted-foreground">
                    <li>✅ Works offline after first visit</li>
                    <li>✅ Opens in its own window (no browser UI)</li>
                    <li>✅ Auto-updates when online</li>
                    <li>✅ Works on Chrome, Edge, Firefox, and Safari</li>
                  </ul>
                </div>
              </div>
              <div className="flex gap-3">
                <Button
                  onClick={async () => {
                    // Reset the dismissed flag and reload
                    await platformAPI.storage.set({ 'pwa-install-banner-dismissed': false });
                    window.location.reload();
                  }}
                  className="flex items-center gap-2 text-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  Show Install Banner
                </Button>
                <Button
                  onClick={() => {
                    platformAPI.tabs.create({ url: 'https://app.pingpong.codes' });
                  }}
                  variant="secondary"
                  className="flex items-center gap-2 text-sm"
                >
                  Open PWA
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 pt-6 mt-8 border-t">
          <Button
            onClick={saveSettings}
            className="flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </Button>
          <Button
            onClick={resetSettings}
            variant="secondary"
            className="flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset to Defaults
          </Button>
        </div>

        {/* About */}
        <div className="pt-6 mt-6 border-t">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium text-muted-foreground">About PingPong</h4>
              <p className="text-sm mt-1 text-muted-foreground">
                A powerful API testing tool built for developers. Test HTTP requests,
                inspect responses, and manage your API workflow efficiently.
              </p>
              <p className="text-xs mt-1 text-muted-foreground">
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