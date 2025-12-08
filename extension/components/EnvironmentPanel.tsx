import React, { useState, useEffect, useRef } from 'react';
import { Globe, Plus, X, Trash2, Download, Upload, Info, AlertCircle, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import platformAPI from '../utils/platformAPI';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';
import KeyValueInput from './KeyValueInput';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { cn } from '@lib/utils';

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
  const newVariableKeyRef = useRef<HTMLInputElement>(null);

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
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Environments</h3>
          <div className="flex gap-2 flex-wrap items-center">
            {environments.map(env => (
              <button
                key={env.name}
                onClick={() => switchEnvironment(env.name)}
                className={cn(
                  "px-4 py-2 rounded-md transition-all flex items-center gap-2 border",
                  activeEnvironment === env.name
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border hover:bg-accent"
                )}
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
                  autoFocus
                />
                <Button onClick={addEnvironment} variant="default">
                  Add
                </Button>
                <Button onClick={() => { setShowNewEnvInput(false); setNewEnvName(''); }} variant="secondary">
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => setShowNewEnvInput(true)}
                variant="outline"
                className="border-dashed text-muted-foreground"
              >
                + New Environment
              </Button>
            )}
          </div>
          <p className="text-xs mt-3 text-muted-foreground">
            Switch between environments to manage different sets of variables for dev, staging, and production.
          </p>
        </div>

        {/* Variables Management */}
        <div className="space-y-6">
          <div>
            <h3 className="text-md font-medium mb-4 text-muted-foreground">Variables for {activeEnvironment}</h3>
            <p className="text-sm mb-6 text-muted-foreground">
              Define reusable variables for your API requests. Use them anywhere with{' '}
              <code className="px-2 py-1 rounded bg-muted text-primary">
                {'{{variableName}}'}
              </code>
            </p>
          </div>

          {/* Add New Variable */}
          <Card className="p-5 border-2 border-dashed">
            <KeyValueInput
              keyValue={newVariable.key}
              value={newVariable.value}
              keyPlaceholder="Variable name (e.g., API_KEY, BASE_URL)"
              valuePlaceholder="Value"
              onKeyChange={(key) => setNewVariable({ ...newVariable, key })}
              onValueChange={(value) => setNewVariable({ ...newVariable, value })}
              onAdd={() => {
                addVariable();
                setTimeout(() => newVariableKeyRef.current?.focus(), 0);
              }}
              valueType={newVariable.isSecret ? 'password' : 'text'}
              extraCheckbox={{
                checked: newVariable.isSecret,
                onChange: (checked) => setNewVariable({ ...newVariable, isSecret: checked }),
                label: 'Secret'
              }}
              keyInputRef={newVariableKeyRef}
              isNew={true}
              isEnabled={false}
              onEnabledChange={() => {}}
            />
          </Card>

          {/* Existing Variables */}
          {variables.length === 0 ? (
            <Card className="text-center py-12 px-6">
              <Globe className="w-16 h-16 mx-auto mb-4 opacity-50 text-muted-foreground" />
              <p className="text-base font-medium mb-2 text-muted-foreground">
                No Variables in This Environment
              </p>
              <p className="text-sm mb-4 text-muted-foreground">
                Add variables to reuse values across your requests
              </p>
              <div className="text-left max-w-md mx-auto text-xs p-4 rounded bg-background text-muted-foreground">
                <p className="font-semibold mb-2">💡 Example Variables:</p>
                <ul className="space-y-1 ml-4">
                  <li><code className="text-primary">BASE_URL</code> → https://api.mockly.codes</li>
                  <li><code className="text-primary">API_KEY</code> → your-secret-key (mark as secret)</li>
                  <li><code className="text-primary">USER_ID</code> → 12345</li>
                </ul>
                <p className="mt-3 text-xs opacity-75">
                  Use variables in requests: <code className="text-primary">{`{{BASE_URL}}`}/users/{`{{USER_ID}}`}</code>
                </p>
              </div>
            </Card>
          ) : (
            <div className="space-y-3 mt-6">
              {variables.map((variable, index) => (
                <Card
                  key={index}
                  className={cn(
                    "p-4 transition-all",
                    !variable.enabled && "opacity-60"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={variable.enabled}
                      onCheckedChange={(checked) => updateVariable(index, { enabled: checked as boolean })}
                    />
                    
                    <div className="flex-1">
                      <KeyValueInput
                        keyValue={variable.key}
                        value={variable.value}
                        keyPlaceholder="Variable name"
                        valuePlaceholder="Value"
                        onKeyChange={(key) => updateVariable(index, { key })}
                        onValueChange={(value) => updateVariable(index, { value })}
                        onDelete={() => deleteVariable(index)}
                        valueType={variable.isSecret ? 'password' : 'text'}
                        extraCheckbox={{
                          checked: variable.isSecret || false,
                          onChange: (checked) => updateVariable(index, { isSecret: checked }),
                          label: 'Secret'
                        }}
                        showDeleteButton={true}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Usage Examples */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Usage Guide</h3>
          <Card className="p-5 space-y-4">
            <div className="flex items-start gap-3">
              <Info className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium mb-2 text-foreground">How to use variables</p>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li>• Wrap variable names in double curly braces: <code className="px-2 py-1 rounded bg-muted text-primary">{'{{VARIABLE_NAME}}'}</code></li>
                    <li>• Use them in URLs, headers, or request body</li>
                    <li>• Disabled variables won't be replaced in requests</li>
                  </ul>
                </div>
                <div>
                  <p className="text-sm font-medium mb-2 text-foreground">Examples</p>
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs text-muted-foreground">URL:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1 bg-muted text-primary">
                        {'https://{{BASE_URL}}/api/users?key={{API_KEY}}'}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Header:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1 bg-muted text-primary">
                        {'Authorization: Bearer {{TOKEN}}'}
                      </code>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Body:</p>
                      <code className="text-xs px-3 py-2 rounded block mt-1 bg-muted text-primary">
                        {`{"userId": "{{USER_ID}}", "apiKey": "{{API_KEY}}"}`}
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* Data Management */}
        <div className="mt-8">
          <h3 className="text-md font-medium mb-4 text-muted-foreground">Data Management</h3>
          <div className="flex justify-between items-center gap-3">
            <div className="flex gap-3">
              <Button onClick={exportVariables} variant="secondary" className="flex items-center gap-2">
                <Download className="w-4 h-4" />
                Export Variables
              </Button>
              <label className="flex items-center gap-2 cursor-pointer">
                <Button variant="secondary" className="flex items-center gap-2" asChild>
                  <span>
                    <Upload className="w-4 h-4" />
                    Import Variables
                  </span>
                </Button>
                <input type="file" accept=".json" onChange={importVariables} className="hidden" />
              </label>
            </div>
            <Button 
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
              variant="destructive"
              className="flex items-center gap-2"
              disabled={variables.length === 0}
            >
              <Trash2 className="w-4 h-4" />
              Clear All
            </Button>
          </div>
          <p className="text-xs mt-3 text-muted-foreground">
            Export your variables to back them up or share across devices. Import to restore or add variables from a file.
          </p>
        </div>

        {/* Info Section */}
        <div className="pt-6 mt-6 border-t">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-primary-500 mt-0.5" />
            <div>
              <h4 className="font-medium text-foreground">About Environment Variables</h4>
              <p className="text-sm mt-1 text-muted-foreground">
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
