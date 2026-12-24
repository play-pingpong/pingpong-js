import React, { useState, useEffect, useRef } from 'react';
import { Play, Download, Settings, Globe, CheckCircle, FileText, Save, X, Plus as PlusIcon } from 'lucide-react';
import type { Collection, ProjectAssertion } from '@pingpong-js/core';
import platformAPI from '../utils/platformAPI';
import toast from 'react-hot-toast';
import { CollectionImportExport } from '../utils/collectionImportExport';
import KeyValueInput from './KeyValueInput';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';
import { AssertionsPanel } from './AssertionsPanel';
import { useEnvironmentsContext } from '../contexts/AppStateContext';
import { toProjectAssertion } from '../utils/assertions';
import { allRequests, collectionToFiles, slug } from '../utils/project';
import { zipProject } from '../utils/projectZip';

interface CollectionPropertiesPanelProps {
  collection: Collection;
  onRunCollection?: (collection: Collection) => void;
  onUpdate?: () => void;
}

const CollectionPropertiesPanel: React.FC<CollectionPropertiesPanelProps> = ({
  collection,
  onRunCollection,
  onUpdate
}) => {
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const { environments } = useEnvironmentsContext();
  const [collectionName, setCollectionName] = useState(collection.name || '');
  const [description, setDescription] = useState(collection.description || '');
  const [variables, setVariables] = useState<Array<{ key: string; value: string; enabled: boolean }>>([]);
  const [assertions, setAssertions] = useState<ProjectAssertion[]>([]);
  const [boundEnvironment, setBoundEnvironment] = useState<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [newVariableKey, setNewVariableKey] = useState('');
  const [newVariableValue, setNewVariableValue] = useState('');
  const newVariableKeyRef = useRef<HTMLInputElement>(null);
  
  // Track initial values for comparison
  const initialValuesRef = useRef<{
    name: string;
    description: string;
    variables: typeof variables;
    assertions: typeof assertions;
    boundEnvironment: string;
  }>({ name: collection.name || '', description: collection.description || '', variables: [], assertions: [], boundEnvironment: '' });

  useEffect(() => {
    loadCollectionSettings();
  }, [collection.id]);

  const loadCollectionSettings = async () => {
    // Load collection-specific settings from storage
    try {
      const result = await platformAPI.storage.get(`collection_settings_${collection.id}`);
      // Older versions saved these apart from the collection, where nothing used them
      const older = result[`collection_settings_${collection.id}`] ?? {};
      const vars = (collection as any).variables ?? older.variables ?? [];
      const env = collection.environment ?? (older.boundEnvironment === 'default' ? '' : older.boundEnvironment ?? '');
      
      setVariables(vars);
      // Load assertions from collection object first, then fall back to settings
      const checks = (collection.assertions ?? older.assertions ?? []).map(toProjectAssertion);
      setAssertions(checks);
      setBoundEnvironment(env);
      
      // Store initial values
      initialValuesRef.current = {
        name: collection.name || '',
        description: collection.description || '',
        variables: JSON.parse(JSON.stringify(vars)),
        assertions: checks,
        boundEnvironment: env,
      };
    } catch (error) {
      console.error('Failed to load collection settings:', error);
    }
  };

  const saveAll = async () => {
    setIsSaving(true);
    try {
      // Save collection name, description, and assertions
      const result = await platformAPI.storage.get('collections');
      const collections = result.collections || [];
      const updated = collections.map((c: Collection) =>
        c.id === collection.id ? { ...c, name: collectionName, description, assertions, variables, environment: boundEnvironment || undefined } : c
      );
      await platformAPI.storage.set({ collections: updated });
      
      // Update initial values
      initialValuesRef.current = {
        name: collectionName,
        description,
        variables: JSON.parse(JSON.stringify(variables)),
        assertions,
        boundEnvironment,
      };
      
      setHasUnsavedChanges(false);
      toast.success('Collection saved');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to save collection:', error);
      toast.error('Failed to save collection');
    } finally {
      setIsSaving(false);
    }
  };
  
  // Check for changes
  const checkForChanges = () => {
    const initial = initialValuesRef.current;
    const hasChanges = 
      collectionName !== initial.name ||
      description !== initial.description ||
      boundEnvironment !== initial.boundEnvironment ||
      JSON.stringify(assertions) !== JSON.stringify(initial.assertions) ||
      JSON.stringify(variables) !== JSON.stringify(initial.variables);
    setHasUnsavedChanges(hasChanges);
  };
  
  // Check for changes whenever any field changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    checkForChanges();
  }, [collectionName, description, variables, assertions, boundEnvironment]);
  
  // Keyboard shortcut for save (Cmd+S / Ctrl+S)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (hasUnsavedChanges && !isSaving) {
          saveAll();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }); // Runs on every render, so it saves what is on screen now
  
  const discardChanges = () => {
    const initial = initialValuesRef.current;
    setCollectionName(initial.name);
    setDescription(initial.description);
    setVariables(JSON.parse(JSON.stringify(initial.variables)));
    setAssertions(initial.assertions);
    setBoundEnvironment(initial.boundEnvironment);
    setHasUnsavedChanges(false);
    toast('Changes discarded');
  };

  const exportProject = () => {
    try {
      const { files, leftOut } = collectionToFiles(collection, environments);
      const folder = slug(collection.name);
      const url = URL.createObjectURL(new Blob([zipProject(folder, files)], { type: 'application/zip' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${folder}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Project exported. It has the values of its variables, except secret ones.');
      if (leftOut.length) toast(`Not in the project, because only this extension supports it:\n${leftOut.join('\n')}`, { duration: 10000 });
    } catch (error) {
      console.error('Failed to export project:', error);
      toast.error(`Failed to export project: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return (
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Header */}
      <div 
        className="flex-shrink-0 px-6 py-4 border-b flex items-center gap-3"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <Settings className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
          Collection Properties
        </h2>
        {hasUnsavedChanges && (
          <span className="px-2 py-0.5 text-xs rounded" style={{ backgroundColor: '#f59e0b', color: 'white' }}>
            Unsaved
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        {/* Collection Name */}
        <div>
          <label className="text-sm font-medium mb-2 block" style={{ color: 'var(--text-primary)' }}>
            Collection Name
          </label>
          <input
            type="text"
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            placeholder="Collection name"
            className="w-full px-3 py-2 text-sm rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
          />
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            {allRequests(collection).length} request{allRequests(collection).length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Description */}
        <div>
          <label className="text-sm font-medium mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <FileText className="w-4 h-4" />
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description for this collection..."
            className="w-full px-3 py-2 text-sm rounded-md border resize-none"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)',
              minHeight: '80px'
            }}
          />
        </div>

        {/* Environment Binding */}
        <div>
          <label className="text-sm font-medium mb-2 flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Globe className="w-4 h-4" />
            Environment Binding
          </label>
          <select
            value={boundEnvironment}
            onChange={(e) => setBoundEnvironment(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
          >
            <option value="">Active environment</option>
            {environments.map((env) => (
              <option key={env.name} value={env.name}>
                {env.name}
              </option>
            ))}
          </select>
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            Requests in this collection will use variables from this environment
          </p>
        </div>

        {/* Collection Variables */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              Collection Variables
            </label>
          </div>
          <div className="space-y-2">
            {variables.map((variable, index) => (
              <KeyValueInput
                key={index}
                keyValue={variable.key}
                value={variable.value}
                keyPlaceholder="Variable name"
                valuePlaceholder="Value"
                onKeyChange={(newKey) => {
                  const updated = [...variables];
                  updated[index].key = newKey;
                  setVariables(updated);
                }}
                onValueChange={(newValue) => {
                  const updated = [...variables];
                  updated[index].value = newValue;
                  setVariables(updated);
                }}
                onDelete={() => setVariables(variables.filter((_, i) => i !== index))}
                isEnabled={variable.enabled}
                onEnabledChange={(enabled) => {
                  const updated = [...variables];
                  updated[index].enabled = enabled;
                  setVariables(updated);
                }}
                showDeleteButton={true}
              />
            ))}
            
            <KeyValueInput
              keyValue={newVariableKey}
              value={newVariableValue}
              keyPlaceholder="Variable name"
              valuePlaceholder="Value"
              onKeyChange={setNewVariableKey}
              onValueChange={setNewVariableValue}
              onAdd={() => {
                if (newVariableKey && newVariableValue) {
                  setVariables([...variables, { key: newVariableKey, value: newVariableValue, enabled: true }]);
                  setNewVariableKey('');
                  setNewVariableValue('');
                  setTimeout(() => newVariableKeyRef.current?.focus(), 0);
                }
              }}
              isNew={true}
              isEnabled={false}
              onEnabledChange={() => {}}
              keyInputRef={newVariableKeyRef}
            />
            
            {variables.length === 0 && !newVariableKey && !newVariableValue && (
              <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>
                No collection variables defined
              </p>
            )}
          </div>
        </div>

        {/* Collection-Level Assertions */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <CheckCircle className="w-4 h-4" />
              Collection Assertions
            </label>
          </div>
          <p className="text-xs mb-3" style={{ color: 'var(--text-muted)' }}>
            Global assertions that apply to all requests in this collection when running the collection runner
          </p>
          <AssertionsPanel
            assertions={assertions}
            onChange={(newAssertions) => {
              setAssertions(newAssertions);
              setHasUnsavedChanges(true);
            }}
            isCompact={true}
          />
        </div>

      </div>
      
      {/* Sticky Footer with Actions */}
      <div 
        className="flex-shrink-0 px-6 py-3 border-t"
        style={{ 
          borderColor: 'var(--border-color)',
          backgroundColor: 'var(--bg-primary)',
          boxShadow: '0 -2px 8px rgba(0, 0, 0, 0.1)'
        }}
      >
        <div className="flex items-center gap-3">
          {/* Primary Actions */}
          <div className="flex-1 flex gap-2">
            {hasUnsavedChanges && (
              <>
                <button
                  onClick={discardChanges}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors text-sm font-medium"
                  style={{ 
                    backgroundColor: 'var(--bg-tertiary)', 
                    color: 'var(--text-muted)',
                    opacity: isSaving ? 0.5 : 1,
                    cursor: isSaving ? 'not-allowed' : 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSaving) {
                      e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    e.currentTarget.style.color = 'var(--text-muted)';
                  }}
                  title="Discard changes"
                >
                  <X className="w-4 h-4" />
                  Discard
                </button>
                <button
                  onClick={saveAll}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-5 py-2 rounded-md transition-colors text-sm font-medium"
                  style={{ 
                    backgroundColor: '#60a5fa', 
                    color: 'white',
                    opacity: isSaving ? 0.7 : 1,
                    cursor: isSaving ? 'wait' : 'pointer'
                  }}
                  onMouseEnter={(e) => {
                    if (!isSaving) {
                      e.currentTarget.style.backgroundColor = '#3b82f6';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#60a5fa';
                  }}
                  title="Save changes (Cmd+S)"
                >
                  <Save className="w-4 h-4" />
                  {isSaving ? 'Saving...' : 'Save'}
                </button>
              </>
            )}
            <button
              onClick={() => onRunCollection?.(collection)}
              className="flex items-center gap-2 px-5 py-2 rounded-md transition-colors text-sm font-medium"
              style={{ backgroundColor: '#10b981', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#059669';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#10b981';
              }}
              title="Run collection"
            >
              <Play className="w-4 h-4" />
              Run
            </button>
          </div>
          
          {/* Secondary Actions */}
          <div className="flex gap-2 border-l pl-3" style={{ borderColor: 'var(--border-color)' }}>
            <button
              onClick={exportProject}
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors text-sm font-medium hover:bg-[var(--bg-tertiary)]"
              style={{ color: 'var(--text-secondary)', border: '1px solid var(--border-color)' }}
              title="Export as project files, which every PingPong client can use"
            >
              <Download className="w-4 h-4" />
              Project
            </button>
            <button
              onClick={() => {
                try {
                  CollectionImportExport.exportCollection(collection);
                  toast.success('Collection exported successfully');
                } catch (error) {
                  console.error('Failed to export collection:', error);
                  toast.error('Failed to export collection');
                }
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors text-sm font-medium"
              style={{ 
                backgroundColor: 'transparent',
                color: 'var(--text-secondary)',
                border: '1px solid var(--border-color)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                e.currentTarget.style.color = 'var(--text-primary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
              title="Export as a Postman collection"
            >
              <FileText className="w-4 h-4" />
              JSON
            </button>
            
            <button
              onClick={() => {
                showConfirmation(
                  {
                    title: 'Delete Collection',
                    message: `Delete "${collection.name}"? This cannot be undone.`,
                    confirmText: 'Delete',
                    type: 'danger'
                  },
                  async () => {
                    try {
                      const result = await platformAPI.storage.get('collections');
                      const collections = result.collections || [];
                      const updated = collections.filter((c: Collection) => c.id !== collection.id);
                      await platformAPI.storage.set({ collections: updated });
                      
                      toast.success('Collection deleted');
                      if (onUpdate) onUpdate();
                    } catch (error) {
                      console.error('Failed to delete collection:', error);
                      toast.error('Failed to delete collection');
                    }
                  }
                );
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors text-sm font-medium"
              style={{ 
                backgroundColor: 'transparent',
                color: '#ef4444',
                border: '1px solid var(--border-color)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                e.currentTarget.style.borderColor = '#ef4444';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.borderColor = 'var(--border-color)';
              }}
              title="Delete this collection"
            >
              <X className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      </div>
      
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

export default CollectionPropertiesPanel;
