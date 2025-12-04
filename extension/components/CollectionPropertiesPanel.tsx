import React, { useState, useEffect } from 'react';
import { Play, Settings, Globe, CheckCircle, FileText, Save } from 'lucide-react';
import { Collection } from '@pingpong/core';
import platformAPI from '../utils/platformAPI';
import toast from 'react-hot-toast';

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
  const [collectionName, setCollectionName] = useState(collection.name || '');
  const [description, setDescription] = useState(collection.description || '');
  const [variables, setVariables] = useState<Array<{ key: string; value: string; enabled: boolean }>>([]);
  const [assertions, setAssertions] = useState<Array<{ type: string; value: string }>>([]);
  const [boundEnvironment, setBoundEnvironment] = useState<string>('default');
  const [environments, setEnvironments] = useState<Array<{ name: string }>>([]);
  const [nameChanged, setNameChanged] = useState(false);
  const [descriptionChanged, setDescriptionChanged] = useState(false);
  const [variablesChanged, setVariablesChanged] = useState(false);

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
      if (result[`collection_settings_${collection.id}`]) {
        const settings = result[`collection_settings_${collection.id}`];
        setVariables(settings.variables || []);
        setAssertions(settings.assertions || []);
        setBoundEnvironment(settings.boundEnvironment || 'default');
      }
    } catch (error) {
      console.error('Failed to load collection settings:', error);
    }
  };

  const saveCollectionName = async () => {
    try {
      const result = await platformAPI.storage.get('collections');
      const collections = result.collections || [];
      const updated = collections.map((c: Collection) =>
        c.id === collection.id ? { ...c, name: collectionName } : c
      );
      await platformAPI.storage.set({ collections: updated });
      setNameChanged(false);
      toast.success('Collection name saved');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to save collection name:', error);
      toast.error('Failed to save name');
    }
  };

  const saveDescription = async () => {
    try {
      const result = await platformAPI.storage.get('collections');
      const collections = result.collections || [];
      const updated = collections.map((c: Collection) =>
        c.id === collection.id ? { ...c, description } : c
      );
      await platformAPI.storage.set({ collections: updated });
      setDescriptionChanged(false);
      toast.success('Description saved');
      onUpdate?.();
    } catch (error) {
      console.error('Failed to save description:', error);
      toast.error('Failed to save description');
    }
  };

  const saveVariables = async () => {
    try {
      await platformAPI.storage.set({
        [`collection_settings_${collection.id}`]: {
          variables,
          assertions,
          boundEnvironment
        }
      });
      setVariablesChanged(false);
      toast.success('Variables saved');
    } catch (error) {
      console.error('Failed to save variables:', error);
      toast.error('Failed to save variables');
    }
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
    <div className="h-full flex flex-col overflow-hidden" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Header */}
      <div 
        className="flex-shrink-0 px-4 py-3 border-b flex items-center justify-between"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5" style={{ color: 'var(--text-primary)' }} />
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Collection Properties
          </h2>
        </div>
        <button
          onClick={() => onRunCollection?.(collection)}
          className="flex items-center gap-2 px-4 py-2 rounded-md transition-colors"
          style={{ backgroundColor: '#10b981', color: 'white' }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#059669';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = '#10b981';
          }}
        >
          <Play className="w-4 h-4" />
          Run Collection
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Collection Name */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
              Collection Name
            </label>
            {nameChanged && (
              <button
                onClick={saveCollectionName}
                className="flex items-center gap-1 px-3 py-1 text-xs rounded transition-colors"
                style={{ backgroundColor: '#60a5fa', color: 'white' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#3b82f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#60a5fa';
                }}
              >
                <Save className="w-3 h-3" />
                Save Name
              </button>
            )}
          </div>
          <input
            type="text"
            value={collectionName}
            onChange={(e) => {
              setCollectionName(e.target.value);
              setNameChanged(true);
            }}
            placeholder="Collection name"
            className="w-full px-3 py-2 text-sm rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
          />
          <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
            {flattenRequests(collection).length} request{flattenRequests(collection).length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <FileText className="w-4 h-4" />
              Description
            </label>
            {descriptionChanged && (
              <button
                onClick={saveDescription}
                className="flex items-center gap-1 px-3 py-1 text-xs rounded transition-colors"
                style={{ backgroundColor: '#60a5fa', color: 'white' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#3b82f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = '#60a5fa';
                }}
              >
                <Save className="w-3 h-3" />
                Save Description
              </button>
            )}
          </div>
          <textarea
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              setDescriptionChanged(true);
            }}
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
            onChange={(e) => {
              setBoundEnvironment(e.target.value);
              setIsEditing(true);
            }}
            className="w-full px-3 py-2 text-sm rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
          >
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
            <div className="flex gap-2">
              {variablesChanged && (
                <button
                  onClick={saveVariables}
                  className="flex items-center gap-1 px-3 py-1 text-xs rounded transition-colors"
                  style={{ backgroundColor: '#60a5fa', color: 'white' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#3b82f6';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#60a5fa';
                  }}
                >
                  <Save className="w-3 h-3" />
                  Save
                </button>
              )}
              <button
                onClick={() => {
                  setVariables([...variables, { key: '', value: '', enabled: true }]);
                  setVariablesChanged(true);
                }}
                className="text-xs px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
              >
                + Add Variable
              </button>
            </div>
          </div>
          {variables.length === 0 ? (
            <p className="text-xs text-center py-4" style={{ color: 'var(--text-muted)' }}>
              No collection variables defined
            </p>
          ) : (
            <div className="space-y-2">
              {variables.map((variable, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="checkbox"
                    checked={variable.enabled}
                    onChange={(e) => {
                      const updated = [...variables];
                      updated[index].enabled = e.target.checked;
                      setVariables(updated);
                      setVariablesChanged(true);
                    }}
                  />
                  <input
                    type="text"
                    value={variable.key}
                    onChange={(e) => {
                      const updated = [...variables];
                      updated[index].key = e.target.value;
                      setVariables(updated);
                      setVariablesChanged(true);
                    }}
                    placeholder="Key"
                    className="flex-1 px-2 py-1 text-xs rounded border"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)'
                    }}
                  />
                  <input
                    type="text"
                    value={variable.value}
                    onChange={(e) => {
                      const updated = [...variables];
                      updated[index].value = e.target.value;
                      setVariables(updated);
                      setVariablesChanged(true);
                    }}
                    placeholder="Value"
                    className="flex-1 px-2 py-1 text-xs rounded border"
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-primary)'
                    }}
                  />
                  <button
                    onClick={() => {
                      setVariables(variables.filter((_, i) => i !== index));
                      setVariablesChanged(true);
                    }}
                    className="text-xs px-2 py-1"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assertions (Placeholder for future) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
              <CheckCircle className="w-4 h-4" />
              Collection Assertions
            </label>
          </div>
          <p className="text-xs mb-2" style={{ color: 'var(--text-muted)' }}>
            Global assertions that apply to all requests in this collection
          </p>
          <div className="px-4 py-8 rounded-md border text-center" style={{ borderColor: 'var(--border-color)', backgroundColor: 'var(--bg-secondary)' }}>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Collection-level assertions coming soon
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollectionPropertiesPanel;
