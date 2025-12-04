import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Edit, Edit2, Download, Upload, Play, Copy, Folder, FolderOpen, Check, EyeOff, RotateCcw, ArrowLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection, SavedRequest } from '@pingpong/core';
import { v4 as uuidv4 } from 'uuid';
import { CollectionImportExport } from '../utils/collectionImportExport';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';
import { DEFAULT_SITEMAP_COLLECTION } from '../utils/defaultCollections';
import platformAPI from '../utils/platformAPI';

interface CollectionsPanelProps {
  onSelectRequest?: (request: SavedRequest, collection: Collection) => void;
  onOpenCollection?: (collection: Collection) => void;
  hasUnsavedChanges?: boolean;
}

export const CollectionsPanel: React.FC<CollectionsPanelProps> = ({
  onSelectRequest,
  onOpenCollection,
  hasUnsavedChanges = false
}) => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [expandedCollections, setExpandedCollections] = useState<Set<string>>(new Set());
  const [editingCollection, setEditingCollection] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showNewCollection, setShowNewCollection] = useState(false);
  const [viewingCollection, setViewingCollection] = useState<Collection | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showRequestList, setShowRequestList] = useState(false);
  const [activeCollection, setActiveCollection] = useState<Collection | null>(null);
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();

  // Load collections from storage
  useEffect(() => {
    loadCollections();
  }, []);

  const loadCollections = async () => {
    try {
      const result = await platformAPI.storage.get(['collections', 'defaultCollectionLoaded']);
      let colls = result.collections || [];
      
      // Load default collection on first run
      if (!result.defaultCollectionLoaded) {
        colls = [DEFAULT_SITEMAP_COLLECTION, ...colls];
        await platformAPI.storage.set({ 
          collections: colls,
          defaultCollectionLoaded: true 
        });
      }
      
      setCollections(colls);
    } catch (error) {
      console.error('Failed to load collections:', error);
      toast.error('Failed to load collections');
    }
  };

  const saveCollections = async (colls: Collection[]) => {
    try {
      await platformAPI.storage.set({ collections: colls });
      setCollections(colls);
    } catch (error) {
      console.error('Failed to save collections:', error);
      toast.error('Failed to save collections');
    }
  };

  const createCollection = async () => {
    if (!newCollectionName.trim()) {
      toast.error('Collection name is required');
      return;
    }

    const newCollection: Collection = {
      id: uuidv4(),
      name: newCollectionName,
      description: undefined,
      requests: [],
      folders: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const updated = [...collections, newCollection];
    await saveCollections(updated);
    setNewCollectionName('');
    setShowNewCollection(false);
    toast.success(`Collection "${newCollectionName}" created`);
  };

  const deleteCollection = async (id: string) => {
    const collection = collections.find((c) => c.id === id);
    const collectionName = collection?.name || 'this collection';
    const isDefault = collection?.isDefault || false;
    
    if (isDefault) {
      // For default collections, hide instead of delete
      showConfirmation(
        {
          title: 'Hide Collection',
          message: `Hide "${collectionName}"? You can restore it later from settings.`,
          confirmText: 'Hide',
          cancelText: 'Cancel',
          type: 'warning'
        },
        () => {
          const updated = collections.map((c) => 
            c.id === id ? { ...c, isHidden: true } : c
          );
          saveCollections(updated);
          toast.success('Collection hidden');
        }
      );
    } else {
      // Regular collections can be deleted
      showConfirmation(
        {
          title: 'Delete Collection',
          message: `Are you sure you want to delete "${collectionName}"? This action cannot be undone.`,
          confirmText: 'Delete',
          cancelText: 'Cancel',
          type: 'danger'
        },
        () => {
          const updated = collections.filter((c) => c.id !== id);
          saveCollections(updated);
          toast.success('Collection deleted');
        }
      );
    }
  };

  const updateCollectionName = async (id: string, newName: string) => {
    if (!newName.trim()) {
      toast.error('Collection name is required');
      return;
    }

    const updated = collections.map((c) =>
      c.id === id ? { ...c, name: newName, updatedAt: Date.now() } : c
    );
    await saveCollections(updated);
    setEditingCollection(null);
    setEditingName('');
    toast.success('Collection updated');
  };

  const exportCollection = (collection: Collection) => {
    try {
      const json = CollectionImportExport.exportAsJSON(collection);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${collection.name}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Collection exported');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Failed to export collection');
    }
  };

  const importCollection = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const text = await file.text();
        const imported = CollectionImportExport.importFromJSON(text);
        const updated = [...collections, imported];
        await saveCollections(updated);
        toast.success(`Collection "${imported.name}" imported`);
      } catch (error) {
        console.error('Import failed:', error);
        toast.error(
          `Failed to import collection: ${error instanceof Error ? error.message : String(error)}`
        );
      }
    };
    input.click();
  };

  const toggleExpanded = (id: string) => {
    const newExpanded = new Set(expandedCollections);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedCollections(newExpanded);
  };

  const flattenRequests = (collection: Collection): SavedRequest[] => {
    const requests: SavedRequest[] = [...collection.requests];
    if (collection.folders) {
      collection.folders.forEach((folder) => {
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

  // Filter out hidden collections
  const visibleCollections = collections.filter((c) => !c.isHidden);
  const hiddenCollections = collections.filter((c) => c.isHidden);

  const restoreCollection = async (id: string) => {
    const updated = collections.map((c) => 
      c.id === id ? { ...c, isHidden: false } : c
    );
    await saveCollections(updated);
    toast.success('Collection restored');
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case 'GET': return '#10b981';
      case 'POST': return '#3b82f6';
      case 'PUT': return '#f59e0b';
      case 'PATCH': return '#f97316';
      case 'DELETE': return '#ef4444';
      default: return '#6b7280';
    }
  };

  // Track hover state for request items
  const [hoveredRequestId, setHoveredRequestId] = useState<string | null>(null);

  // Recursive function to render requests and folders
  const renderRequestsAndFolders = (items: any[], depth: number = 0): JSX.Element[] => {
    if (!items || items.length === 0) return [];

    return items.map((item: any) => {
      if (item.type === 'folder') {
        const isExpanded = expandedFolders.has(item.id);
        return (
          <div key={item.id}>
            <div
              className="px-3 py-2 rounded-md cursor-pointer transition-colors flex items-center gap-2"
              style={{ 
                backgroundColor: 'var(--bg-primary)',
                paddingLeft: `${12 + depth * 16}px`
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'var(--bg-primary)';
              }}
              onClick={() => {
                const newExpanded = new Set(expandedFolders);
                if (isExpanded) {
                  newExpanded.delete(item.id);
                } else {
                  newExpanded.add(item.id);
                }
                setExpandedFolders(newExpanded);
              }}
            >
              {isExpanded ? (
                <ChevronRight className="w-3 h-3 transform rotate-90 transition-transform" style={{ color: 'var(--text-muted)' }} />
              ) : (
                <ChevronRight className="w-3 h-3 transition-transform" style={{ color: 'var(--text-muted)' }} />
              )}
              <Folder className="w-3.5 h-3.5" style={{ color: '#f59e0b' }} />
              <span className="text-sm" style={{ color: 'var(--text-primary)' }}>
                {item.name}
              </span>
              <span className="text-xs ml-auto" style={{ color: 'var(--text-tertiary)' }}>
                {item.requests?.length || 0}
              </span>
            </div>
            {isExpanded && item.requests && (
              <div>
                {renderRequestsAndFolders(item.requests, depth + 1)}
              </div>
            )}
          </div>
        );
      }

      // Render request
      return (
        <div
          key={item.id}
          className="group px-3 py-2 rounded-md transition-colors relative"
          style={{ 
            backgroundColor: 'var(--bg-primary)',
            paddingLeft: `${12 + depth * 16}px`
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
            setHoveredRequestId(item.id);
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--bg-primary)';
            setHoveredRequestId(null);
          }}
        >
          <div 
            className="cursor-pointer"
            onClick={() => {
              if (onSelectRequest) {
                onSelectRequest(item, activeCollection);
              }
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="px-2 py-0.5 rounded text-xs font-medium flex-shrink-0"
                style={{
                  backgroundColor: `${getMethodColor(item.method)}20`,
                  color: getMethodColor(item.method)
                }}
              >
                {item.method}
              </span>
              <span className="text-sm flex-1 truncate" style={{ color: 'var(--text-primary)' }}>
                {item.name || 'Unnamed Request'}
              </span>
            </div>
            {item.url && (
              <p className="text-xs mt-1 truncate" style={{ color: 'var(--text-muted)', paddingLeft: '46px' }}>
                {item.url}
              </p>
            )}
          </div>

          {/* Action buttons on hover */}
          {hoveredRequestId === item.id && (
            <div 
              className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1 px-2 py-1 rounded-md"
              style={{ 
                backgroundColor: 'var(--bg-secondary)',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={async () => {
                  const newName = prompt('Enter new name:', item.name);
                  if (!newName || newName === item.name) return;
                  
                  try {
                    const result = await platformAPI.storage.get('collections');
                    const collections = result.collections || [];
                    const collectionIndex = collections.findIndex((c: any) => c.id === activeCollection.id);
                    
                    if (collectionIndex !== -1) {
                      const updateRequestName = (items: any[]): boolean => {
                        for (let i = 0; i < items.length; i++) {
                          if (items[i].id === item.id) {
                            items[i].name = newName;
                            return true;
                          }
                          if (items[i].type === 'folder' && items[i].requests) {
                            if (updateRequestName(items[i].requests)) return true;
                          }
                        }
                        return false;
                      };
                      
                      updateRequestName(collections[collectionIndex].requests || []);
                      await platformAPI.storage.set({ collections });
                      await loadCollections();
                      setActiveCollection(collections[collectionIndex]);
                      toast.success('Request renamed');
                    }
                  } catch (error) {
                    console.error('Failed to rename request:', error);
                    toast.error('Failed to rename request');
                  }
                }}
                className="p-1.5 rounded transition-all"
                style={{ 
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
                  e.currentTarget.style.color = '#3b82f6';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
                title="Rename"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={async () => {
                  try {
                    const result = await platformAPI.storage.get('collections');
                    const collections = result.collections || [];
                    const collectionIndex = collections.findIndex((c: any) => c.id === activeCollection.id);
                    
                    if (collectionIndex !== -1) {
                      const duplicateRequest = {
                        ...item,
                        id: Date.now().toString(),
                        name: `${item.name} (Copy)`
                      };
                      
                      collections[collectionIndex].requests.push(duplicateRequest);
                      await platformAPI.storage.set({ collections });
                      await loadCollections();
                      setActiveCollection(collections[collectionIndex]);
                      toast.success('Request duplicated');
                    }
                  } catch (error) {
                    console.error('Failed to duplicate request:', error);
                    toast.error('Failed to duplicate request');
                  }
                }}
                className="p-1.5 rounded transition-all"
                style={{ 
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(34, 197, 94, 0.1)';
                  e.currentTarget.style.color = '#22c55e';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
                title="Duplicate"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={async () => {
                  showConfirmation({
                    title: 'Delete Request',
                    message: `Are you sure you want to delete "${item.name}"?`,
                    confirmText: 'Delete',
                    cancelText: 'Cancel',
                    onConfirm: async () => {

                      try {
                        const result = await platformAPI.storage.get('collections');
                        const collections = result.collections || [];
                        const collectionIndex = collections.findIndex((c: any) => c.id === activeCollection.id);
                        
                        if (collectionIndex !== -1) {
                          const deleteRequest = (items: any[]): boolean => {
                            for (let i = 0; i < items.length; i++) {
                              if (items[i].id === item.id) {
                                items.splice(i, 1);
                                return true;
                              }
                              if (items[i].type === 'folder' && items[i].requests) {
                                if (deleteRequest(items[i].requests)) return true;
                              }
                            }
                            return false;
                          };
                          
                          deleteRequest(collections[collectionIndex].requests || []);
                          await platformAPI.storage.set({ collections });
                          await loadCollections();
                          setActiveCollection(collections[collectionIndex]);
                          toast.success('Request deleted');
                        }
                      } catch (error) {
                        console.error('Failed to delete request:', error);
                        toast.error('Failed to delete request');
                      }
                    }
                  });
                }}
                className="p-1.5 rounded transition-all"
                style={{ 
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                  e.currentTarget.style.color = '#ef4444';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      );
    });
  };

  // If showing request list, render that instead
  if (showRequestList && activeCollection) {
    const requests = flattenRequests(activeCollection);
    
    return (
      <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
        {/* Header with Back Button */}
        <div
          className="flex-shrink-0 border-b"
          style={{ 
            borderColor: 'var(--border-color)',
            padding: '8px 12px',
            minHeight: '40px'
          }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                if (hasUnsavedChanges) {
                  if (!confirm('You have unsaved changes. Are you sure you want to go back?')) {
                    return;
                  }
                }
                setShowRequestList(false);
                setActiveCollection(null);
              }}
              className="p-1 rounded-md transition-colors flex-shrink-0"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.backgroundColor = 'transparent';
              }}
              title="Back to Collections"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h2 className="text-base font-semibold">{activeCollection.name}</h2>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {requests.length} request{requests.length !== 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Add New Request Button */}
        <div className="p-3">
          <button
            onClick={() => {
              // Create a temporary new request that's not saved yet
              const newRequestId = `temp_${Date.now()}`;
              const newRequest = {
                id: newRequestId,
                type: 'request',
                name: 'New Request',
                method: 'GET',
                url: '',
                headers: {},
                auth: { type: 'none' },
                body: '',
                assertions: []
              };
              
              // Open it in the editor immediately - it will be saved when user clicks "Save"
              if (onSelectRequest) {
                onSelectRequest(newRequest as any, activeCollection);
              }
            }}
            className="w-full px-4 py-3 rounded-md border-2 border-dashed transition-all flex items-center justify-center gap-2"
            style={{ 
              borderColor: 'var(--border-color)',
              backgroundColor: 'transparent',
              color: 'var(--text-muted)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#60a5fa';
              e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.05)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--border-color)';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">Add Request</span>
          </button>
        </div>

        {/* Request List - Hierarchical with folders */}
        <div className="flex-1 overflow-y-auto px-3 pb-3">
          {(!activeCollection.requests || activeCollection.requests.length === 0) && 
           (!activeCollection.folders || activeCollection.folders.length === 0) ? (
            <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <p className="text-sm">This collection has no requests yet</p>
              <p className="text-xs mt-1">→ Add your first request above</p>
            </div>
          ) : (
            <div className="space-y-1">
              {/* Render folders first */}
              {activeCollection.folders && renderRequestsAndFolders(activeCollection.folders, 0)}
              {/* Then render root-level requests */}
              {activeCollection.requests && renderRequestsAndFolders(activeCollection.requests.filter((item: any) => item.type !== 'folder'), 0)}
            </div>
          )}
        </div>
      </div>
    );
  }



  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Header - Aligned with sidebar tabs */}
      <div
        className="flex-shrink-0 border-b"
        style={{ 
          borderColor: 'var(--border-color)',
          padding: '8px 12px',
          minHeight: '40px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div className="flex items-center justify-between">
          {viewingCollection ? (
            <div className="flex items-center gap-3 flex-1">
              <button
                onClick={() => setViewingCollection(null)}
                className="p-1 rounded-md transition-colors flex-shrink-0"
                style={{ color: 'var(--text-muted)' }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--text-primary)';
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.backgroundColor = 'transparent';
                }}
                title="Back to Collections"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-lg font-semibold flex-1">{viewingCollection.name}</h2>
            </div>
          ) : (
            <>
              <h2 className="text-lg font-semibold">Collections</h2>
              <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={importCollection}
              className="p-2 rounded-md transition-colors"
              style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              title="Import Collection"
            >
              <Upload className="w-4 h-4" />
            </button>
            <button
              onClick={() => setShowNewCollection(!showNewCollection)}
              className="p-2 rounded-md transition-colors"
              style={{ color: 'var(--text-muted)', backgroundColor: 'var(--bg-tertiary)' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--text-primary)';
                e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-muted)';
                e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
              }}
              title="New Collection"
            >
              <Plus className="w-4 h-4" />
            </button>
              </div>
            </>
          )}
        </div>

        {showNewCollection && (
          <div className="flex gap-2 min-w-0">
            <input
              type="text"
              placeholder="Collection name..."
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') createCollection();
              }}
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-md border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)',
                lineHeight: '0.25rem'
              }}
              autoFocus
            />
            <button
              onClick={createCollection}
              className="p-2 rounded-md transition-colors flex-shrink-0 flex items-center justify-center"
              style={{ backgroundColor: '#10b981', color: 'white' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#059669';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#10b981';
              }}
              title="Create Collection"
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
            </button>
          </div>
        )}
      </div>

      {/* Collections List or Collection Items */}
      <div className="flex-1 overflow-y-auto">
        {viewingCollection ? (
          <div>
            {flattenRequests(viewingCollection).length === 0 ? (
              <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
                <p className="text-sm">No requests in this collection</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
                {flattenRequests(viewingCollection).map((request) => (
                  <div
                    key={request.id}
                    className="px-4 py-3 flex items-center justify-between hover:bg-opacity-75 cursor-pointer transition-colors"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'var(--bg-primary)';
                    }}
                    onClick={() => {
                      onSelectRequest?.(request, viewingCollection);
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-xs font-mono" style={{ color: '#60a5fa' }}>
                          {request.method}
                        </p>
                        <p className="text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                          {request.name}
                        </p>
                      </div>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {request.url}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 flex-shrink-0 ml-2" style={{ color: 'var(--text-muted)' }} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : visibleCollections.length === 0 ? (
          <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <p className="text-sm">No collections yet</p>
            <p className="text-xs mt-2">Create one to get started</p>
          </div>
        ) : (
          <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
            {visibleCollections.map((collection) => (
              <div key={collection.id} className="border-b" style={{ borderColor: 'var(--border-color)' }}>
                {/* Collection Header */}
                <div
                  className="px-4 py-3 flex items-center justify-between hover:bg-opacity-50 cursor-pointer transition-colors"
                  style={{ backgroundColor: 'var(--bg-secondary)' }}
                  onClick={(e) => {
                    // Don't toggle if clicking on action buttons or input fields
                    const target = e.target as HTMLElement;
                    if (target.closest('button') || target.closest('input') || editingCollection === collection.id) {
                      return;
                    }
                    toggleExpanded(collection.id);
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                  }}
                >
                  <div className="flex-1 flex items-center gap-2">
                    <div className="p-1" style={{ color: 'var(--text-muted)' }}>
                      {expandedCollections.has(collection.id) ? (
                        <FolderOpen className="w-4 h-4" />
                      ) : (
                        <Folder className="w-4 h-4" />
                      )}
                    </div>
                    {editingCollection === collection.id ? (
                      <div className="flex-1 flex gap-2">
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              updateCollectionName(collection.id, editingName);
                            } else if (e.key === 'Escape') {
                              setEditingCollection(null);
                              setEditingName('');
                            }
                          }}
                          className="flex-1 px-2 py-1 text-sm rounded border"
                          style={{
                            backgroundColor: 'var(--bg-primary)',
                            borderColor: 'var(--border-color)',
                            color: 'var(--text-primary)',
                          }}
                          autoFocus
                        />
                        <button
                          onClick={() => updateCollectionName(collection.id, editingName)}
                          className="p-2 rounded transition-colors flex items-center justify-center"
                          style={{ backgroundColor: '#10b981', color: 'white' }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.backgroundColor = '#059669';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.backgroundColor = '#10b981';
                          }}
                          title="Save"
                        >
                          <Check className="w-4 h-4" strokeWidth={2.5} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex-1">
                        <p className="text-sm font-medium">{collection.name}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {flattenRequests(collection).length} requests
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => exportCollection(collection)}
                      className="p-1 rounded transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#60a5fa';
                        e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--text-muted)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      title="Export"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteCollection(collection.id)}
                      className="p-1 rounded transition-colors"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#ef4444';
                        e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--text-muted)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      title="Delete"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* View Requests Link */}
                {expandedCollections.has(collection.id) && (
                  <div
                    className="bg-opacity-50"
                    style={{ backgroundColor: 'var(--bg-primary)' }}
                  >
                    <div
                      className="px-8 py-2 cursor-pointer transition-colors"
                      style={{ backgroundColor: 'var(--bg-primary)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'var(--bg-primary)';
                      }}
                      onClick={() => {
                        setShowRequestList(true);
                        setActiveCollection(collection);
                        onOpenCollection?.(collection);
                      }}
                    >
                      <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                        View {flattenRequests(collection).length} requests →
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Hidden Collections Section */}
        {hiddenCollections.length > 0 && (
          <div className="mt-4 pt-4 border-t" style={{ borderColor: 'var(--border-color)' }}>
            <div className="px-4 py-2 flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
              <EyeOff className="w-4 h-4" />
              <span className="text-xs font-medium">Hidden Collections</span>
            </div>
            <div className="divide-y" style={{ borderColor: 'var(--border-color)' }}>
              {hiddenCollections.map((collection) => (
                <div key={collection.id}>
                  <div className="px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-sm truncate" style={{ color: 'var(--text-muted)' }}>
                        {collection.name}
                      </span>
                      {collection.isDefault && (
                        <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
                          Default
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => restoreCollection(collection.id)}
                      className="p-1 rounded transition-colors flex-shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = '#10b981';
                        e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = 'var(--text-muted)';
                        e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                      title="Restore Collection"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Popup */}
      {options && (
        <ConfirmationPopup
          isOpen={isOpen}
          onClose={hideConfirmation}
          onConfirm={handleConfirm}
          title={options.title}
          message={options.message}
          confirmText={options.confirmText}
          cancelText={options.cancelText}
          type={options.type}
        />
      )}
    </div>
  );
};

export default CollectionsPanel;

