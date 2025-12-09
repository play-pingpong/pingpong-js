import React, { useState, useEffect, useRef } from 'react';
import { Play, Settings, Globe, CheckCircle, FileText, Save, X, Plus as PlusIcon } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from './ui/card';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Collection, Assertion } from 'pingpong-core';
import platformAPI from '../utils/platformAPI';
import toast from 'react-hot-toast';
import { CollectionImportExport } from '../utils/collectionImportExport';
import KeyValueInput from './KeyValueInput';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';
import { AssertionsPanel } from './AssertionsPanel';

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
  const [collectionName, setCollectionName] = useState(collection.name || '');
  const [description, setDescription] = useState(collection.description || '');
  const [variables, setVariables] = useState<Array<{ key: string; value: string; enabled: boolean }>>([]);
  const [assertions, setAssertions] = useState<Assertion[]>([]);
  const [boundEnvironment, setBoundEnvironment] = useState<string>('default');
  const [environments, setEnvironments] = useState<Array<{ name: string }>>([]);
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
    boundEnvironment: string;
  }>({ name: '', description: '', variables: [], boundEnvironment: 'default' });

  useEffect(() => {
    loadEnvironments();
    loadCollectionSettings();
  }, [collection.id]);

  const loadEnvironments = async () => {
    try {
      const result = await platformAPI.storage.get('environments');
      const envs = result.environments || [];
      setEnvironments(envs);
    } catch (error) {
      console.error('Failed to load environments:', error);
    }
  };

  const loadCollectionSettings = async () => {
    // Load collection-specific settings from storage
    try {
      const result = await platformAPI.storage.get(`collection_settings_${collection.id}`);
      const vars = result[`collection_settings_${collection.id}`]?.variables || [];
      const env = result[`collection_settings_${collection.id}`]?.boundEnvironment || 'default';
      
      setVariables(vars);
      // Load assertions from collection object first, then fall back to settings
      setAssertions(collection.assertions || result[`collection_settings_${collection.id}`]?.assertions || []);
      setBoundEnvironment(env);
      
      // Store initial values
      initialValuesRef.current = {
        name: collection.name || '',
        description: collection.description || '',
        variables: JSON.parse(JSON.stringify(vars)),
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
        c.id === collection.id ? { ...c, name: collectionName, description, assertions } : c
      );
      await platformAPI.storage.set({ collections: updated });
      
      // Save collection settings (variables, environment)
      await platformAPI.storage.set({
        [`collection_settings_${collection.id}`]: {
          variables,
          assertions,
          boundEnvironment
        }
      });
      
      // Update initial values
      initialValuesRef.current = {
        name: collectionName,
        description,
        variables: JSON.parse(JSON.stringify(variables)),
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
      JSON.stringify(variables) !== JSON.stringify(initial.variables);
    setHasUnsavedChanges(hasChanges);
  };
  
  // Check for changes whenever any field changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    checkForChanges();
  }, [collectionName, description, variables, boundEnvironment]);
  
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUnsavedChanges, isSaving]);
  
  const discardChanges = () => {
    const initial = initialValuesRef.current;
    setCollectionName(initial.name);
    setDescription(initial.description);
    setVariables(JSON.parse(JSON.stringify(initial.variables)));
    setBoundEnvironment(initial.boundEnvironment);
    setHasUnsavedChanges(false);
    toast('Changes discarded');
  };

  const flattenRequests = (coll: Collection) => {
    const requests = [...coll.requests];
    if (coll.folders) {
      coll.folders.forEach((folder: any) => {
        const flattenFolder = (f: any) => {
          requests.push(...f.requests);
          if (f.folders) {
            f.folders.forEach(flattenFolder);
          }
        };
        flattenFolder(folder);
      });
    }
    return requests;
  };

  return (
    <Card className="h-full flex flex-col overflow-hidden bg-background">
      <CardHeader className="flex flex-row items-center gap-3 border-b px-6 py-4">
        <Settings className="w-5 h-5 text-foreground" />
        <CardTitle className="text-lg font-semibold text-foreground">
          Collection Properties
        </CardTitle>
        {hasUnsavedChanges && (
          <span className="px-2 py-0.5 text-xs rounded bg-amber-500 dark:bg-amber-600 text-white">
            Unsaved
          </span>
        )}
      </CardHeader>
      <CardContent className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
        {/* Collection Name */}
        <div className="pb-4 border-b border-slate-700/40">
          <Label className="mb-2 block font-semibold text-sm">Collection Name</Label>
          <Input
            type="text"
            value={collectionName}
            onChange={(e) => setCollectionName(e.target.value)}
            placeholder="Collection name"
            className="bg-slate-800/40 border-slate-700/40 focus:border-blue-500"
          />
          <p className="text-xs mt-2 text-slate-400">
            {flattenRequests(collection).length} request{flattenRequests(collection).length !== 1 ? 's' : ''}
          </p>
        </div>
        {/* Description */}
        <div className="pb-4 border-b border-slate-700/40">
          <Label className="mb-2 flex items-center gap-2 font-semibold text-sm"><FileText className="w-4 h-4" />Description</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add a description for this collection..."
            className="min-h-[80px] resize-none bg-slate-800/40 border-slate-700/40 focus:border-blue-500"
          />
        </div>
        {/* Environment Binding */}
        <div className="pb-4 border-b border-slate-700/40">
          <Label className="mb-3 flex items-center gap-2 font-semibold text-sm"><Globe className="w-4 h-4" />Environment Binding</Label>
          <Select value={boundEnvironment} onValueChange={setBoundEnvironment}>
            <SelectTrigger className="bg-slate-800/40 border-slate-700/40 focus:border-blue-500">
              <SelectValue placeholder="Select environment" />
            </SelectTrigger>
            <SelectContent>
              {environments.map((env) => (
                <SelectItem key={env.name} value={env.name}>
                  {env.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs mt-2 text-slate-400">
            Requests in this collection will use variables from this environment
          </p>
        </div>
        {/* Collection Variables */}
        <div className="pb-4 border-b border-slate-700/40">
          <div className="flex items-center justify-between mb-3">
            <Label className="font-semibold text-sm">Collection Variables</Label>
          </div>
          <div className="bg-slate-800/20 rounded-lg p-3 space-y-2">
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
              <p className="text-xs text-center py-4 text-slate-500">
                No collection variables defined
              </p>
            )}
          </div>
        </div>
        {/* Collection-Level Assertions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <Label className="flex items-center gap-2 font-semibold text-sm"><CheckCircle className="w-4 h-4" />Collection Assertions</Label>
          </div>
          <p className="text-xs mb-3 text-slate-400">
            Global assertions that apply to all requests in this collection when running the collection runner
          </p>
          <div className="bg-slate-800/20 rounded-lg p-3">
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
      </CardContent>
      <CardFooter className="flex-shrink-0 px-6 py-3 border-t bg-background shadow-sm flex items-center gap-3">
        <div className="flex-1 flex gap-2">
          {hasUnsavedChanges && (
            <>
              <Button
                variant="secondary"
                onClick={discardChanges}
                disabled={isSaving}
                title="Discard changes"
              >
                <X className="w-4 h-4" />
                Discard
              </Button>
              <Button
                onClick={saveAll}
                disabled={isSaving}
                title="Save changes (Cmd+S)"
              >
                <Save className="w-4 h-4" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </>
          )}
          <Button
            onClick={() => onRunCollection?.(collection)}
            className="bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white"
            title="Run collection"
          >
            <Play className="w-4 h-4" />
            Run
          </Button>
        </div>
        <div className="flex gap-2 border-l border-border pl-3">
          <Button
            variant="outline"
            onClick={() => {
              try {
                CollectionImportExport.exportCollection(collection);
                toast.success('Collection exported successfully');
              } catch (error) {
                console.error('Failed to export collection:', error);
                toast.error('Failed to export collection');
              }
            }}
            title="Export collection as JSON"
          >
            <FileText className="w-4 h-4" />
            Export
          </Button>
          <Button
            variant="outline"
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
            title="Delete this collection"
          >
            <X className="w-4 h-4" />
            Delete
          </Button>
        </div>
      </CardFooter>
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
    </Card>
  );
};

export default CollectionPropertiesPanel;
