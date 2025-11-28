import React, { useState, useEffect } from 'react';
import { Globe, Plus, X, Trash2, Download, Upload, Info, AlertCircle, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import platformAPI from '../utils/platformAPI';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';

interface Variable {
  key: string;
  value: string;
  enabled: boolean;
  isSecret?: boolean;
}

interface Environment {
  name: string;
  variables: Variable[];
}

const EnvironmentPanel: React.FC = () => {
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const [environments, setEnvironments] = useState<Environment[]>([]);
  const [activeEnvironment, setActiveEnvironment] = useState<string>('default');
  const [variables, setVariables] = useState<Variable[]>([]);
  const [newVariable, setNewVariable] = useState({ key: '', value: '', isSecret: false });
  const [newEnvName, setNewEnvName] = useState('');
  const [showNewEnvInput, setShowNewEnvInput] = useState(false);

  useEffect(() => {
    loadEnvironments();
  }, []);

  useEffect(() => {
    if (activeEnvironment) {
      loadVariablesForEnvironment(activeEnvironment);
    }
  }, [activeEnvironment]);

  const loadEnvironments = async () => {
    try {
      const result = await platformAPI.storage.get(['environments', 'activeEnvironment']);
      const envs = result.environments || [
        { name: 'default', variables: [] },
        { name: 'dev', variables: [] },
        { name: 'stage', variables: [] },
        { name: 'prod', variables: [] }
      ];
      setEnvironments(envs);
      setActiveEnvironment(result.activeEnvironment || 'default');
    } catch (error) {
      console.error('Failed to load environments:', error);
      toast.error('Failed to load environments');
    }
  };

  const loadVariablesForEnvironment = (envName: string) => {
    const env = environments.find(e => e.name === envName);
    if (env) {
      setVariables(env.variables || []);
    } else {
      setVariables([]);
    }
  };

  const switchEnvironment = async (envName: string) => {
    setActiveEnvironment(envName);
    try {
      await platformAPI.storage.set({ activeEnvironment: envName });
      loadVariablesForEnvironment(envName);
      toast.success(`Switched to ${envName} environment`, {
        duration: 2000,
      });
    } catch (error) {
      console.error('Failed to switch environment:', error);
      toast.error('Failed to switch environment');
    }
  };

  const saveVariables = async (updatedVariables: Variable[]) => {
    try {
      const updatedEnvs = environments.map(env => 
        env.name === activeEnvironment 
          ? { ...env, variables: updatedVariables }
          : env
      );
      await platformAPI.storage.set({ environments: updatedEnvs });
      setEnvironments(updatedEnvs);
      setVariables(updatedVariables);
      toast.success('Variables saved');
    } catch (error) {
      console.error('Failed to save variables:', error);
      toast.error('Failed to save variables');
    }
  };

  const addEnvironment = async () => {
    if (!newEnvName.trim()) {
      toast.error('Environment name is required');
      return;
    }
    if (environments.find(e => e.name === newEnvName)) {
      toast.error('Environment already exists');
      return;
    }
    const newEnv: Environment = { name: newEnvName, variables: [] };
    const updatedEnvs = [...environments, newEnv];
    try {
      await platformAPI.storage.set({ environments: updatedEnvs });
      setEnvironments(updatedEnvs);
      setNewEnvName('');
      setShowNewEnvInput(false);
      toast.success(`Environment '${newEnvName}' created`);
    } catch (error) {
      console.error('Failed to add environment:', error);
      toast.error('Failed to add environment');
    }
  };

  const deleteEnvironment = async (envName: string) => {
    if (envName === 'default') {
      toast.error('Cannot delete default environment');
      return;
    }
    const updatedEnvs = environments.filter(e => e.name !== envName);
    try {
      await platformAPI.storage.set({ environments: updatedEnvs });
      setEnvironments(updatedEnvs);
      if (activeEnvironment === envName) {
        switchEnvironment('default');
      }
      toast.success(`Environment '${envName}' deleted`);
    } catch (error) {
      console.error('Failed to delete environment:', error);
      toast.error('Failed to delete environment');
    }
  };

  const addVariable = () => {
    if (!newVariable.key.trim()) {
      toast.error('Variable name is required');
      return;
    }

    const existingIndex = variables.findIndex(v => v.key === newVariable.key);
    if (existingIndex !== -1) {
      toast.error('Variable already exists');
      return;
    }

    const variable: Variable = {
      key: newVariable.key.trim(),
      value: newVariable.value,
      enabled: true,
      isSecret: newVariable.isSecret
    };

    const updatedVariables = [...variables, variable];
    saveVariables(updatedVariables);
    setNewVariable({ key: '', value: '', isSecret: false });
  };

  const updateVariable = (index: number, updates: Partial<Variable>) => {
    const updatedVariables = [...variables];
    updatedVariables[index] = { ...updatedVariables[index], ...updates };
    saveVariables(updatedVariables);
  };

  const deleteVariable = (index: number) => {
    const updatedVariables = variables.filter((_, i) => i !== index);
    saveVariables(updatedVariables);
  };

  const clearAllVariables = async () => {
    await saveVariables([]);
  };

  const exportVariables = () => {
    const env = environments.find(e => e.name === activeEnvironment);
    const dataStr = JSON.stringify(env, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `environment-${activeEnvironment}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Environment exported');
  };

  const importVariables = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target?.result as string);
        let variablesToImport: Variable[] = [];
        
        if (imported.name && imported.variables) {
          // Full environment import
          variablesToImport = imported.variables;
        } else if (Array.isArray(imported)) {
          // Variables array import
          variablesToImport = imported;
        } else {
          toast.error('Invalid file format');
          return;
        }
        
        const merged = [...variables];
        variablesToImport.forEach((newVar: Variable) => {
          const existingIndex = merged.findIndex(v => v.key === newVar.key);
          if (existingIndex !== -1) {
            merged[existingIndex] = { ...newVar, enabled: merged[existingIndex].enabled };
          } else {
            merged.push(newVar);
          }
        });
        
        await saveVariables(merged);
        toast.success('Variables imported');
      } catch (error) {
        console.error('Failed to import variables:', error);
        toast.error('Failed to import variables');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="transition-colors">
      <div className="max-w-4xl mx-auto">
        {/* Environment Selector */}
        <div className="mb-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Environments</h3>
          <div className="flex gap-2 flex-wrap items-center">
            {environments.map(env => (
              <button
                key={env.name}
                onClick={() => switchEnvironment(env.name)}
                className="px-4 py-2 rounded-md transition-all flex items-center gap-2"
                style={{
                  backgroundColor: activeEnvironment === env.name ? 'var(--color-primary)' : 'var(--bg-secondary)',
                  color: activeEnvironment === env.name ? 'white' : 'var(--text-primary)',
                  borderWidth: '1px',
                  borderColor: activeEnvironment === env.name ? 'var(--color-primary)' : 'var(--border-color)'
                }}
              >
                {activeEnvironment === env.name && <Check className="w-4 h-4" />}
                <span className="capitalize">{env.name}</span>
                {env.name !== 'default' && (
                  <X
                    className="w-4 h-4 ml-1 hover:text-red-400"
                    onClick={(e) => {
                      e.stopPropagation();
                      showConfirmation(
                        {
                          title: `Delete ${env.name} environment`,
                          message: `Are you sure you want to delete the '${env.name}' environment? All its variables will be lost.`,
                          confirmText: 'Delete',
                          type: 'danger'
                        },
                        () => deleteEnvironment(env.name)
                      );
                    }}
                  />
                )}
              </button>
            ))}
            {showNewEnvInput ? (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newEnvName}
                  onChange={(e) => setNewEnvName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addEnvironment()}
                  placeholder="Environment name"
                  className="input text-sm px-3 py-2"
                  autoFocus
                />
                <button onClick={addEnvironment} className="btn-primary px-3 py-2 text-sm">
                  Add
                </button>
                <button onClick={() => { setShowNewEnvInput(false); setNewEnvName(''); }} className="btn-secondary px-3 py-2 text-sm">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowNewEnvInput(true)}
                className="px-4 py-2 rounded-md transition-all text-sm"
                style={{
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-muted)',
                  borderWidth: '1px',
                  borderStyle: 'dashed',
                  borderColor: 'var(--border-color)'
                }}
              >
                + New Environment
              </button>
            )}
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
            Switch between environments to manage different sets of variables for dev, staging, and production.
          </p>
        </div>

        {/* Variables Management */}
        <div className="space-y-6">
          <div>
            <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Variables for {activeEnvironment}</h3>
            <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
              Define reusable variables for your API requests. Use them anywhere with{' '}
              <code className="px-2 py-1 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--color-primary)' }}>
                {'{{variableName}}'}
              </code>
            </p>
          </div>

          {/* Add New Variable */}
          <div className="p-5 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border-color)', borderWidth: '2px', borderStyle: 'dashed' }}>
            <div className="flex gap-3 items-center">
              <div className="flex-1">
                <input
                  type="text"
                  value={newVariable.key}
                  onChange={(e) => setNewVariable({ ...newVariable, key: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && newVariable.key && newVariable.value && addVariable()}
                  placeholder="Variable name (e.g., API_KEY, BASE_URL)"
                  className="input w-full"
                />
              </div>
              <div className="flex-1">
                <input
                  type={newVariable.isSecret ? "password" : "text"}
                  value={newVariable.value}
                  onChange={(e) => setNewVariable({ ...newVariable, value: e.target.value })}
                  onKeyDown={(e) => e.key === 'Enter' && newVariable.key && newVariable.value && addVariable()}
                  placeholder="Value"
                  className="input w-full"
                />
              </div>
              <label className="flex items-center gap-2 text-sm whitespace-nowrap cursor-pointer" style={{ color: 'var(--text-muted)' }}>
                <input
                  type="checkbox"
                  checked={newVariable.isSecret}
                  onChange={(e) => setNewVariable({ ...newVariable, isSecret: e.target.checked })}
                  className="w-4 h-4"
                />
                Secret
              </label>
              <button
                onClick={addVariable}
                disabled={!newVariable.key || !newVariable.value}
                className="btn-primary px-6 whitespace-nowrap"
              >
                <Plus className="w-4 h-4 mr-2 inline" />
                Add
              </button>
            </div>
          </div>

          {/* Existing Variables */}
          {variables.length === 0 ? (
            <div className="text-center py-12 px-6 rounded-lg" style={{ backgroundColor: 'var(--bg-secondary)' }}>
              <Globe className="w-16 h-16 mx-auto mb-4 opacity-50" style={{ color: 'var(--text-muted)' }} />
              <p className="text-base font-medium mb-2" style={{ color: 'var(--text-secondary)' }}>
                No Variables in This Environment
              </p>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                Add variables to reuse values across your requests
              </p>
              <div className="text-left max-w-md mx-auto text-xs p-4 rounded" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-muted)' }}>
                <p className="font-semibold mb-2">💡 Example Variables:</p>
                <ul className="space-y-1 ml-4">
                  <li><code className="text-primary-400">BASE_URL</code> → https://api.mockly.codes</li>
                  <li><code className="text-primary-400">API_KEY</code> → your-secret-key (mark as secret)</li>
                  <li><code className="text-primary-400">USER_ID</code> → 12345</li>
                </ul>
                <p className="mt-3 text-xs opacity-75">
                  Use variables in requests: <code className="text-primary-400">{`{{BASE_URL}}`}/users/{`{{USER_ID}}`}</code>
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3 mt-6">
              {variables.map((variable, index) => (
                <div
                  key={index}
                  className="p-4 rounded-lg flex items-center gap-4 transition-all"
                  style={{ 
                    backgroundColor: 'var(--bg-secondary)', 
                    borderColor: variable.enabled ? 'var(--border-color)' : 'transparent',
                    borderWidth: '1px',
                    opacity: variable.enabled ? 1 : 0.6
                  }}
                >
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={variable.enabled}
                      onChange={(e) => updateVariable(index, { enabled: e.target.checked })}
                    />
                    <span className="slider"></span>
                  </label>

                  <div className="flex-1">
                    <input
                      type="text"
                      value={variable.key}
                      onChange={(e) => updateVariable(index, { key: e.target.value })}
                      className="input w-full font-mono text-sm"
                      style={{ fontWeight: 500 }}
                    />
                  </div>

                  <div className="flex-1">
                    <input
                      type={variable.isSecret ? "password" : "text"}
                      value={variable.value}
                      onChange={(e) => updateVariable(index, { value: e.target.value })}
                      className="input w-full font-mono text-sm"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs whitespace-nowrap cursor-pointer" style={{ color: 'var(--text-muted)' }} title="Mark as secret to hide value">
                    <input
                      type="checkbox"
                      checked={variable.isSecret || false}
                      onChange={(e) => updateVariable(index, { isSecret: e.target.checked })}
                      className="w-4 h-4"
                    />
                    Secret
                  </label>

                  <button
                    onClick={() => deleteVariable(index)}
                    className="p-2 hover:bg-red-500/20 rounded transition-colors"
                    title="Delete variable"
                  >
                    <X className="w-4 h-4 text-red-400" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Usage Examples */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Usage Guide</h3>
          <div className="p-5 rounded-lg space-y-4" style={{ backgroundColor: 'var(--bg-secondary)' }}>
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-primary-500 mt-0.5 flex-shrink-0" />
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>How to use variables</p>
                  <ul className="space-y-2 text-sm" style={{ color: 'var(--text-muted)' }}>
                    <li>• Wrap variable names in double curly braces: <code className="px-2 py-1 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--color-primary)' }}>{'{{VARIABLE_NAME}}'}</code></li>
                    <li>• Use them in URLs, headers, or request body</li>
                    <li>• Disabled variables won't be replaced in requests</li>
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2" style={{ color: 'var(--text-primary)' }}>Examples</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>URL:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--color-primary)' }}>
                        {'https://{{BASE_URL}}/api/users?key={{API_KEY}}'}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Header:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--color-primary)' }}>
                        {'Authorization: Bearer {{TOKEN}}'}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Body:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--color-primary)' }}>
                        {`{"userId": "{{USER_ID}}", "apiKey": "{{API_KEY}}"}`}
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4" style={{ color: 'var(--text-secondary)' }}>Data Management</h3>
          <div className="flex justify-between items-center gap-3">
            <div className="flex gap-3">
              <button onClick={exportVariables} className="flex items-center gap-2 btn-secondary">
                <Download className="w-4 h-4" />
                Export Variables
              </button>
              <label className="flex items-center gap-2 btn-secondary cursor-pointer">
                <Upload className="w-4 h-4" />
                Import Variables
                <input type="file" accept=".json" onChange={importVariables} className="hidden" />
              </label>
            </div>
            <button 
              onClick={() => {
                showConfirmation(
                  {
                    title: 'Clear All Variables',
                    message: 'Are you sure you want to delete all environment variables? This action cannot be undone.',
                    confirmText: 'Clear All',
                    type: 'danger'
                  },
                  clearAllVariables
                );
              }} 
              className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md transition-colors"
              disabled={variables.length === 0}
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </button>
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
            Export your variables to back them up or share across devices. Import to restore or add variables from a file.
          </p>
        </div>

        {/* Info Section */}
        <div className="pt-6 mt-6" style={{ borderTopColor: 'var(--border-color)', borderTopWidth: '1px' }}>
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium" style={{ color: 'var(--text-secondary)' }}>About Environment Variables</h4>
              <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                Environment variables help you reuse common values across your API requests. Perfect for API keys, base URLs, tokens, and other frequently used values. Variables are automatically replaced when you send requests.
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

export default EnvironmentPanel;
