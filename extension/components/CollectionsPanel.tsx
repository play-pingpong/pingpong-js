import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit, Edit2, Download, Upload, Play, Copy, Folder, FolderOpen, Check, EyeOff, RotateCcw, ArrowLeft, ChevronRight, Search, X, Filter, Maximize2, Minimize2 } from 'lucide-react';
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
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [viewDensity, setViewDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const [showFilters, setShowFilters] = useState(false);
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();

  const loadCollections = useCallback(async () => {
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
  }, []);

  // Load collections from storage
  useEffect(() => {
    loadCollections();
    
    // Listen for storage changes to auto-refresh collections
    const handleStorageChange = (changes: any) => {
      if (changes.collections) {
        loadCollections();
      }
    };
    
    const unsubscribe = platformAPI.storage.onChanged(handleStorageChange);
    
    return () => {
      unsubscribe();
    };
  }, [loadCollections]);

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

  // Search and filter logic
  const searchInRequest = (request: any, term: string): boolean => {
    const lowerTerm = term.toLowerCase();
    return (
      request.name?.toLowerCase().includes(lowerTerm) ||
      request.url?.toLowerCase().includes(lowerTerm) ||
      request.method?.toLowerCase().includes(lowerTerm)
    );
  };

  const searchInFolder = (folder: any, term: string): boolean => {
    if (folder.name?.toLowerCase().includes(term.toLowerCase())) return true;
    if (folder.requests?.some((req: any) => searchInRequest(req, term))) return true;
    if (folder.folders?.some((f: any) => searchInFolder(f, term))) return true;
    return false;
  };

  const filterRequest = (request: any): boolean => {
    if (methodFilter !== 'all' && request.method !== methodFilter) return false;
    if (searchTerm && !searchInRequest(request, searchTerm)) return false;
    return true;
  };

  const filterFolder = (folder: any): boolean => {
    if (searchTerm && !searchInFolder(folder, searchTerm)) return false;
    return true;
  };

  const filterCollection = (collection: Collection): boolean => {
    if (!searchTerm && methodFilter === 'all') return true;
    
    const lowerTerm = searchTerm.toLowerCase();
    if (collection.name?.toLowerCase().includes(lowerTerm)) return true;
    if (collection.description?.toLowerCase().includes(lowerTerm)) return true;
    
    const requests = flattenRequests(collection);
    return requests.some(req => filterRequest(req));
  };

  // Filter out hidden collections and apply search/filter
  const visibleCollections = collections.filter((c) => !c.isHidden && filterCollection(c));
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

  // Duplicate collection
  const duplicateCollection = async (collection: Collection) => {
    const duplicated: Collection = {
      ...collection,
      id: uuidv4(),
      name: `${collection.name} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isDefault: false,
      isHidden: false,
    };
    const updated = [...collections, duplicated];
    await saveCollections(updated);
    toast.success(`Collection duplicated: ${duplicated.name}`);
  };

  // Duplicate request
  const duplicateRequest = async (request: SavedRequest, collectionId: string) => {
    try {
      const result = await platformAPI.storage.get('collections');
      const collections = result.collections || [];
      const collectionIndex = collections.findIndex((c: any) => c.id === collectionId);
      
      if (collectionIndex !== -1) {
        const duplicated = {
          ...request,
          id: uuidv4(),
          name: `${request.name} (Copy)`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        
        collections[collectionIndex].requests.push(duplicated);
        await platformAPI.storage.set({ collections });
        await loadCollections();
        toast.success('Request duplicated');
      }
    } catch (error) {
      console.error('Failed to duplicate request:', error);
      toast.error('Failed to duplicate request');
    }
  };

  // Recursive function to render requests and folders
  const renderRequestsAndFolders = (items: any[], depth: number = 0, collectionId?: string): JSX.Element[] => {
    if (!items || items.length === 0) return [];

    return items.filter(item => {
      if (item.type === 'folder') return filterFolder(item);
      return filterRequest(item);
    }).map((item: any) => {
      const paddingClass = viewDensity === 'compact' ? 'px-2 py-1' : 'px-3 py-2';
      
      if (item.type === 'folder') {
        const isExpanded = expandedFolders.has(item.id);
        return (
          <div key={item.id}>
            <div
              className={`${paddingClass} rounded-md cursor-pointer transition-colors flex items-center gap-2`}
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
              <span className={viewDensity === 'compact' ? 'text-xs' : 'text-sm'} style={{ color: 'var(--text-primary)' }}>
                {item.name}
              </span>
              <span className="text-xs ml-auto" style={{ color: 'var(--text-tertiary)' }}>
                {item.requests?.length || 0}
              </span>
            </div>
            {isExpanded && item.requests && (
              <div>
                {renderRequestsAndFolders(item.requests, depth + 1, collectionId)}
              </div>
            )}
          </div>
        );
      }

      // Render request
      return (
        <div
          key={item.id}
          className={`group ${paddingClass} rounded-md transition-colors relative`}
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
                const collection = collections.find(c => c.id === collectionId);
                onSelectRequest(item, collection);
              }
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className={`${viewDensity === 'compact' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-xs'} rounded font-medium flex-shrink-0`}
                style={{
                  backgroundColor: `${getMethodColor(item.method)}20`,
                  color: getMethodColor(item.method)
                }}
              >
                {item.method}
              </span>
              <span className={`${viewDensity === 'compact' ? 'text-xs' : 'text-sm'} flex-1 truncate`} style={{ color: 'var(--text-primary)' }} title={item.name}>
                {item.name || 'Unnamed Request'}
              </span>
            </div>
            {item.url && (
              <p className={`text-xs ${viewDensity === 'compact' ? 'mt-0.5' : 'mt-1'} truncate`} style={{ color: 'var(--text-muted)', paddingLeft: viewDensity === 'compact' ? '36px' : '46px' }} title={item.url}>
                {item.url}
              </p>
            )}
          </div>

          {/* Action buttons on hover */}
          {hoveredRequestId === item.id && (
            <div className="absolute right-2 top-2 flex gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  if (collectionId) {
                    duplicateRequest(item, collectionId);
                  }
                }}
                className="p-1.5 rounded transition-all"
                style={{ 
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.1)';
                  e.currentTarget.style.color = '#60a5fa';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-muted)';
                }}
                title="Duplicate Request"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  showConfirmation(
                    {
                      title: 'Delete Request',
                      message: `Are you sure you want to delete "${item.name}"?`,
                      confirmText: 'Delete',
                      cancelText: 'Cancel',
                      type: 'danger'
                    },
                    async () => {
                      try {
                        const result = await platformAPI.storage.get('collections');
                        const collections = result.collections || [];
                        const collectionIndex = collections.findIndex((c: any) => c.id === collectionId);
                        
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
                          toast.success('Request deleted');
                        }
                      } catch (error) {
                        console.error('Failed to delete request:', error);
                        toast.error('Failed to delete request');
                      }
                    }
                  );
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

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      {/* Header - Aligned with sidebar tabs */}
      <div
        className="flex-shrink-0 border-b"
        style={{ 
          borderColor: 'var(--border-color)',
          padding: '8px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Collections</h2>
          <div className="flex gap-2 flex-shrink-0">
            <button
              onClick={() => setViewDensity(prev => prev === 'comfortable' ? 'compact' : 'comfortable')}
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
              title={viewDensity === 'comfortable' ? 'Compact View' : 'Comfortable View'}
            >
              {viewDensity === 'comfortable' ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="p-2 rounded-md transition-colors"
              style={{ 
                color: showFilters ? '#60a5fa' : 'var(--text-muted)', 
                backgroundColor: showFilters ? 'rgba(96, 165, 250, 0.1)' : 'var(--bg-tertiary)' 
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = '#60a5fa';
                e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.1)';
              }}
              onMouseLeave={(e) => {
                if (!showFilters) {
                  e.currentTarget.style.color = 'var(--text-muted)';
                  e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                }
              }}
              title="Toggle Filters"
            >
              <Filter className="w-4 h-4" />
            </button>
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
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            placeholder="Search collections and requests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-8 py-2 text-sm rounded-md border"
            style={{
              backgroundColor: 'var(--bg-secondary)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-primary)'
            }}
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-2 top-1/2 transform -translate-y-1/2 p-1 rounded hover:bg-[var(--bg-tertiary)]"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="flex gap-2">
            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="flex-1 px-3 py-2 text-sm rounded-md border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)'
              }}
            >
              <option value="all">All Methods</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="PATCH">PATCH</option>
              <option value="DELETE">DELETE</option>
              <option value="HEAD">HEAD</option>
              <option value="OPTIONS">OPTIONS</option>
            </select>
          </div>
        )}

        {showNewCollection && (
          <div className="flex gap-2 min-w-0">
            <input
              type="text"
              placeholder="Collection name..."
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') createCollection();
                if (e.key === 'Escape') setShowNewCollection(false);
              }}
              className="flex-1 min-w-0 px-3 py-2 text-sm rounded-md border"
              style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border-color)',
                color: 'var(--text-primary)'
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

      {/* Collections List */}
      <div className="flex-1 overflow-y-auto">
        {visibleCollections.length === 0 ? (
          <div className="p-6 text-center" style={{ color: 'var(--text-muted)' }}>
            <p className="text-sm">{searchTerm || methodFilter !== 'all' ? 'No collections match your search' : 'No collections yet'}</p>
            <p className="text-xs mt-2">{searchTerm || methodFilter !== 'all' ? 'Try adjusting your filters' : 'Create one to get started'}</p>
          </div>
        ) : (
          <div className="space-y-2 p-2">
            {visibleCollections.map((collection) => {
              const isExpanded = expandedCollections.has(collection.id);
              const requestCount = flattenRequests(collection).length;
              
              return (
                <div key={collection.id} className="rounded-md overflow-hidden" style={{ border: '1px solid var(--border-color)' }}>
                  {/* Collection Header */}
                  <div
                    className={`${viewDensity === 'compact' ? 'px-3 py-2' : 'px-4 py-3'} flex items-center justify-between cursor-pointer transition-colors`}
                    style={{ backgroundColor: 'var(--bg-secondary)' }}
                    onClick={(e) => {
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
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <ChevronRight 
                        className={`w-4 h-4 transition-transform ${isExpanded ? 'transform rotate-90' : ''}`}
                        style={{ color: 'var(--text-muted)' }} 
                      />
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
                            onClick={(e) => e.stopPropagation()}
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCollectionName(collection.id, editingName);
                            }}
                            className="p-1.5 rounded transition-colors"
                            style={{ backgroundColor: '#10b981', color: 'white' }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#059669';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '#10b981';
                            }}
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <Folder className="w-4 h-4 flex-shrink-0" style={{ color: '#f59e0b' }} />
                          <div className="flex-1 min-w-0">
                            <p className={`${viewDensity === 'compact' ? 'text-sm' : 'text-sm'} font-medium truncate`} title={collection.name}>
                              {collection.name}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                              {requestCount} request{requestCount !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => duplicateCollection(collection)}
                        className="p-1.5 rounded transition-colors"
                        style={{ color: 'var(--text-muted)' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.color = '#60a5fa';
                          e.currentTarget.style.backgroundColor = 'var(--bg-tertiary)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.color = 'var(--text-muted)';
                          e.currentTarget.style.backgroundColor = 'transparent';
                        }}
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteCollection(collection.id)}
                        className="p-1.5 rounded transition-colors"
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
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Requests List - Shown Inline When Expanded */}
                  {isExpanded && (
                    <div style={{ backgroundColor: 'var(--bg-primary)' }}>
                      {/* Add Request Button */}
                      <div className="px-3 py-2 border-t" style={{ borderColor: 'var(--border-color)' }}>
                        <button
                          onClick={() => {
                            const newRequestId = `temp_${Date.now()}`;
                            const newRequest: SavedRequest = {
                              id: newRequestId,
                              name: 'New Request',
                              method: 'GET' as const,
                              url: '',
                              headers: {},
                              body: '',
                              assertions: [],
                              createdAt: Date.now(),
                              updatedAt: Date.now()
                            };
                            if (onSelectRequest) {
                              onSelectRequest(newRequest, collection);
                            }
                          }}
                          className={`w-full ${viewDensity === 'compact' ? 'px-3 py-1.5' : 'px-4 py-2'} rounded-md border border-dashed transition-all flex items-center justify-center gap-2`}
                          style={{ 
                            borderColor: 'var(--border-color)',
                            backgroundColor: 'transparent',
                            color: 'var(--text-muted)'
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.borderColor = '#60a5fa';
                            e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.05)';
                            e.currentTarget.style.color = '#60a5fa';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.borderColor = 'var(--border-color)';
                            e.currentTarget.style.backgroundColor = 'transparent';
                            e.currentTarget.style.color = 'var(--text-muted)';
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span className={viewDensity === 'compact' ? 'text-xs' : 'text-sm'}>Add Request</span>
                        </button>
                      </div>

                      {/* Requests */}
                      <div className="px-2 py-2 space-y-1">
                        {requestCount === 0 ? (
                          <div className="text-center py-4" style={{ color: 'var(--text-muted)' }}>
                            <p className="text-xs">No requests yet</p>
                          </div>
                        ) : (
                          <>
                            {collection.folders && renderRequestsAndFolders(collection.folders, 0, collection.id)}
                            {collection.requests && renderRequestsAndFolders(collection.requests.filter((item: any) => item.type !== 'folder'), 0, collection.id)}
                          </>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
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

