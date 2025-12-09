import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit, Edit2, Download, Upload, Play, Copy, Folder, FolderOpen, Check, EyeOff, RotateCcw, ArrowLeft, ChevronRight, Search, X, Filter, Maximize2, Minimize2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Collection, SavedRequest } from 'pingpong-core';
import { v4 as uuidv4 } from 'uuid';
import { CollectionImportExport } from '../utils/collectionImportExport';
import ConfirmationPopup from './ConfirmationPopup';
import { useConfirmation } from '../hooks/useConfirmation';
import { DEFAULT_SITEMAP_COLLECTION } from '../utils/defaultCollections';
import platformAPI from '../utils/platformAPI';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Label } from './ui/label';
import { cn } from '@/lib/utils';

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
  const [viewDensity, setViewDensity] = useState<'comfortable' | 'compact'>('compact');
  const [showFilters, setShowFilters] = useState(false);
  const [showNewFolder, setShowNewFolder] = useState<string | null>(null); // collectionId when showing
  const [newFolderName, setNewFolderName] = useState('');
  const { isOpen, options, showConfirmation, hideConfirmation, handleConfirm } = useConfirmation();
  const [draggedItem, setDraggedItem] = useState<{ id: string; type: 'collection' | 'request' | 'folder'; collectionId?: string } | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ id: string; position: 'before' | 'after' | 'inside' } | null>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const autoScrollIntervalRef = React.useRef<number | null>(null);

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

  // Drag and drop handlers for collections
  const handleCollectionDragStart = (e: React.DragEvent, collectionId: string) => {
    setDraggedItem({ id: collectionId, type: 'collection' });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCollectionDragOver = (e: React.DragEvent, collectionId: string, position: 'before' | 'after') => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedItem?.type === 'collection' && draggedItem.id !== collectionId) {
      setDragOverItem({ id: collectionId, position });
    }
  };

  const handleCollectionDrop = (e: React.DragEvent, targetCollectionId: string, position: 'before' | 'after') => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!draggedItem || draggedItem.type !== 'collection') return;
    
    const draggedIndex = collections.findIndex(c => c.id === draggedItem.id);
    const targetIndex = collections.findIndex(c => c.id === targetCollectionId);
    
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    const newCollections = [...collections];
    const [draggedCollection] = newCollections.splice(draggedIndex, 1);
    
    let insertIndex = targetIndex;
    if (position === 'after') {
      insertIndex = targetIndex + (draggedIndex < targetIndex ? 0 : 1);
    } else {
      insertIndex = targetIndex + (draggedIndex < targetIndex ? 1 : 0);
    }
    
    newCollections.splice(insertIndex, 0, draggedCollection);
    saveCollections(newCollections);
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
    if (autoScrollIntervalRef.current) {
      clearInterval(autoScrollIntervalRef.current);
      autoScrollIntervalRef.current = null;
    }
  };

  // Drag and drop handlers for requests/folders within collections
  const handleRequestDragStart = (e: React.DragEvent, itemId: string, itemType: 'request' | 'folder', collectionId: string) => {
    e.stopPropagation();
    setDraggedItem({ id: itemId, type: itemType, collectionId });
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleRequestDragOver = (e: React.DragEvent, itemId: string, position: 'before' | 'after' | 'inside') => {
    e.preventDefault();
    e.stopPropagation();
    if (draggedItem && draggedItem.id !== itemId) {
      setDragOverItem({ id: itemId, position });
    }
    
    // Auto-scroll when dragging near edges
    if (scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const rect = container.getBoundingClientRect();
      const scrollThreshold = 50;
      const scrollSpeed = 10;
      
      const mouseY = e.clientY - rect.top;
      
      if (autoScrollIntervalRef.current) {
        clearInterval(autoScrollIntervalRef.current);
        autoScrollIntervalRef.current = null;
      }
      
      if (mouseY < scrollThreshold) {
        // Scroll up
        autoScrollIntervalRef.current = window.setInterval(() => {
          container.scrollTop = Math.max(0, container.scrollTop - scrollSpeed);
        }, 16);
      } else if (mouseY > rect.height - scrollThreshold) {
        // Scroll down
        autoScrollIntervalRef.current = window.setInterval(() => {
          container.scrollTop = Math.min(container.scrollHeight, container.scrollTop + scrollSpeed);
        }, 16);
      }
    }
  };

  const moveItemInCollection = (collectionId: string, draggedId: string, targetId: string, position: 'before' | 'after' | 'inside') => {
    const collection = collections.find(c => c.id === collectionId);
    if (!collection) return;

    // Helper to find and remove item from nested structure
    const findAndRemoveItem = (items: any[]): any | null => {
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === draggedId) {
          return items.splice(i, 1)[0];
        }
        if (items[i].type === 'folder' && items[i].requests) {
          const found = findAndRemoveItem(items[i].requests);
          if (found) return found;
        }
      }
      return null;
    };

    // Helper to insert item at target position
    const insertItem = (items: any[], item: any): boolean => {
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === targetId) {
          if (position === 'inside' && items[i].type === 'folder') {
            if (!items[i].requests) items[i].requests = [];
            items[i].requests.unshift(item);
          } else if (position === 'before') {
            items.splice(i, 0, item);
          } else {
            items.splice(i + 1, 0, item);
          }
          return true;
        }
        if (items[i].type === 'folder' && items[i].requests) {
          if (insertItem(items[i].requests, item)) return true;
        }
      }
      return false;
    };

    // Clone collection data
    const newCollection = JSON.parse(JSON.stringify(collection));
    const allItems = [...(newCollection.requests || []), ...(newCollection.folders || [])];
    
    // Find and remove the dragged item
    const draggedItemData = findAndRemoveItem(allItems);
    if (!draggedItemData) return;

    // Insert at new position
    insertItem(allItems, draggedItemData);

    // Update collection
    newCollection.requests = allItems.filter((item: any) => item.type !== 'folder');
    newCollection.folders = allItems.filter((item: any) => item.type === 'folder');

    // Save
    const updatedCollections = collections.map(c => 
      c.id === collectionId ? newCollection : c
    );
    saveCollections(updatedCollections);
  };

  const handleRequestDrop = (e: React.DragEvent, targetId: string, position: 'before' | 'after' | 'inside') => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!draggedItem || !draggedItem.collectionId) return;
    
    moveItemInCollection(draggedItem.collectionId, draggedItem.id, targetId, position);
    setDraggedItem(null);
    setDragOverItem(null);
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

  const createFolder = async (collectionId: string) => {
    if (!newFolderName.trim()) {
      toast.error('Folder name is required');
      return;
    }

    const updatedCollections = collections.map(collection => {
      if (collection.id === collectionId) {
        const newFolder = {
          id: uuidv4(),
          name: newFolderName,
          description: undefined,
          requests: [],
          folders: [],
          type: 'folder' as const
        };

        return {
          ...collection,
          folders: [...(collection.folders || []), newFolder],
          updatedAt: Date.now()
        };
      }
      return collection;
    });

    await saveCollections(updatedCollections);
    setNewFolderName('');
    setShowNewFolder(null);
    
    // Auto-expand the folder
    setExpandedFolders(prev => new Set([...prev, collectionId]));
    
    toast.success(`Folder "${newFolderName}" created`);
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
      case 'GET': return 'text-green-500 dark:text-green-400';
      case 'POST': return 'text-blue-500 dark:text-blue-400';
      case 'PUT': return 'text-amber-500 dark:text-amber-400';
      case 'PATCH': return 'text-orange-500 dark:text-orange-400';
      case 'DELETE': return 'text-red-500 dark:text-red-400';
      default: return 'text-muted-foreground';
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
        
        // Open the duplicated request in the request panel
        if (onSelectRequest) {
          const collection = collections[collectionIndex];
          onSelectRequest(duplicated, collection);
        }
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
        const isDragging = draggedItem?.id === item.id;
        const isDropBefore = dragOverItem && dragOverItem.id === item.id && dragOverItem.position === 'before';
        const isDropAfter = dragOverItem && dragOverItem.id === item.id && dragOverItem.position === 'after';
        const isDropInside = dragOverItem && dragOverItem.id === item.id && dragOverItem.position === 'inside';
        
        return (
          <div key={item.id} className="relative">
            {/* Drop indicator - before */}
            {isDropBefore && (
              <div className="absolute -top-0.5 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
            )}
            
            <div
              draggable={true}
              onDragStart={(e) => handleRequestDragStart(e, item.id, 'folder', collectionId!)}
              onDragOver={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relativeY = e.clientY - rect.top;
                const height = rect.height;
                let position: 'before' | 'after' | 'inside';
                if (relativeY < height * 0.25) position = 'before';
                else if (relativeY > height * 0.75) position = 'after';
                else position = 'inside';
                handleRequestDragOver(e, item.id, position);
              }}
              onDrop={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const relativeY = e.clientY - rect.top;
                const height = rect.height;
                let position: 'before' | 'after' | 'inside';
                if (relativeY < height * 0.25) position = 'before';
                else if (relativeY > height * 0.75) position = 'after';
                else position = 'inside';
                handleRequestDrop(e, item.id, position);
              }}
              onDragEnd={handleDragEnd}
              className={cn(
                "rounded-md cursor-pointer transition-all flex items-center gap-2 hover:bg-accent",
                paddingClass,
                isDropInside && "bg-primary/15 border-dashed border border-primary",
                !isDropInside && "border border-transparent",
                isDragging && "opacity-50"
              )}
              style={{ paddingLeft: `${12 + depth * 16}px` }}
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
              <ChevronRight 
                className={cn(
                  "w-3 h-3 transition-transform text-muted-foreground",
                  isExpanded && "rotate-90"
                )}
              />
              <Folder className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
              <span className={cn("text-foreground", viewDensity === 'compact' ? 'text-xs' : 'text-sm')}>
                {item.name}
              </span>
              <span className="text-xs ml-auto text-muted-foreground">
                {item.requests?.length || 0}
              </span>
            </div>
            {isExpanded && item.requests && (
              <div>
                {renderRequestsAndFolders(item.requests, depth + 1, collectionId)}
              </div>
            )}
            
            {/* Drop indicator - after */}
            {isDropAfter && (
              <div className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
            )}
          </div>
        );
      }

      // Render request
      const isDragging = draggedItem?.id === item.id;
      const isDropBefore = dragOverItem && dragOverItem.id === item.id && dragOverItem.position === 'before';
      const isDropAfter = dragOverItem && dragOverItem.id === item.id && dragOverItem.position === 'after';
      
      return (
        <div key={item.id} className="relative">
          {/* Drop indicator - before */}
          {isDropBefore && (
            <div className="absolute -top-0.5 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
          )}
          
          <div
            draggable={true}
            onDragStart={(e) => handleRequestDragStart(e, item.id, 'request', collectionId!)}
            onDragOver={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const midpoint = rect.top + rect.height / 2;
              const position = e.clientY < midpoint ? 'before' : 'after';
              handleRequestDragOver(e, item.id, position);
            }}
            onDrop={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const midpoint = rect.top + rect.height / 2;
              const position = e.clientY < midpoint ? 'before' : 'after';
              handleRequestDrop(e, item.id, position);
            }}
            onDragEnd={handleDragEnd}
            className={cn(
              "group transition-all relative border-b border-slate-700/20 cursor-pointer hover:bg-slate-800/30 rounded-md mx-1",
              paddingClass,
              isDragging && "opacity-50"
            )}
            style={{ paddingLeft: `${12 + depth * 16}px` }}
            onMouseEnter={() => setHoveredRequestId(item.id)}
            onMouseLeave={() => setHoveredRequestId(null)}
          >
          <div
            className="cursor-pointer flex items-start gap-2"
            onClick={(e) => {
              if (onSelectRequest) {
                const collection = collections.find(c => c.id === collectionId);
                if (collection) {
                  onSelectRequest(item, collection);
                }
              }
            }}
          >
            <Badge variant="outline" className={cn("text-xs font-medium flex-shrink-0", getMethodColor(item.method))}>
              {item.method}
            </Badge>
            <div className="flex-1 min-w-0">
              <span className="text-xs truncate block text-foreground" title={item.name}>
                {item.name || 'Unnamed Request'}
              </span>
              {item.url && (
                <p className="text-xs mt-1 truncate text-muted-foreground" title={item.url}>
                  {item.url}
                </p>
              )}
            </div>
          </div>

          {/* Action buttons on hover */}
          {hoveredRequestId === item.id && (
            <div className="absolute right-2 top-2 flex gap-1">
              <Button
                onClick={(e) => {
                  e.stopPropagation();
                  if (collectionId) {
                    duplicateRequest(item, collectionId);
                  }
                }}
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-primary"
                title="Duplicate Request"
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
              <Button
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
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
          </div>
          
          {/* Drop indicator - after */}
          {isDropAfter && (
            <div className="absolute -bottom-0.5 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
          )}
        </div>
      );
    });
  };

  return (
    <div className="h-full flex flex-col bg-background text-foreground">
      {/* Header - Aligned with sidebar tabs */}
      <div className="flex-shrink-0 border-b border-border p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Collections</h2>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              onClick={importCollection}
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="Import Collection"
            >
              <Upload className="w-4 h-4" />
            </Button>
            <Button
              onClick={() => setShowNewCollection(!showNewCollection)}
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              title="New Collection"
            >
              <Plus className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Method Filter */}
        {/* <div className="custom-select">
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            className="text-sm"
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
        </div> */}

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search collections and requests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-9"
          />
          {searchTerm && (
            <Button
              onClick={() => setSearchTerm('')}
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7"
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>

        {showNewCollection && (
          <div className="flex gap-2 min-w-0">
            <Input
              type="text"
              placeholder="Collection name..."
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') createCollection();
                if (e.key === 'Escape') setShowNewCollection(false);
              }}
              className="flex-1 min-w-0"
              autoFocus
            />
            <Button
              onClick={createCollection}
              size="icon"
              className="flex-shrink-0 bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white"
              title="Create Collection"
            >
              <Check className="w-4 h-4" strokeWidth={2.5} />
            </Button>
          </div>
        )}
      </div>

      {/* Collections List */}
      <ScrollArea className="flex-1" ref={scrollContainerRef}>
        {visibleCollections.length === 0 ? (
          <div className="p-6 text-center text-muted-foreground">
            <p className="text-sm">{searchTerm || methodFilter !== 'all' ? 'No collections match your search' : 'No collections yet'}</p>
            <p className="text-xs mt-2">{searchTerm || methodFilter !== 'all' ? 'Try adjusting your filters' : 'Create one to get started'}</p>
          </div>
        ) : (
          <div className="space-y-1 px-2">
            {visibleCollections.map((collection) => {
              const isExpanded = expandedCollections.has(collection.id);
              const requestCount = flattenRequests(collection).length;
              const isDragging = draggedItem?.type === 'collection' && draggedItem.id === collection.id;
              const isDropBefore = dragOverItem?.id === collection.id && dragOverItem.position === 'before';
              const isDropAfter = dragOverItem?.id === collection.id && dragOverItem.position === 'after';
              
              return (
                <div key={collection.id} className="relative">
                  {/* Drop indicator - before */}
                  {isDropBefore && (
                    <div className="absolute -top-1 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
                  )}
                  
                  <div 
                    draggable={true}
                    onDragStart={(e) => handleCollectionDragStart(e, collection.id)}
                    onDragOver={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const midpoint = rect.top + rect.height / 2;
                      const position = e.clientY < midpoint ? 'before' : 'after';
                      handleCollectionDragOver(e, collection.id, position);
                    }}
                    onDrop={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const midpoint = rect.top + rect.height / 2;
                      const position = e.clientY < midpoint ? 'before' : 'after';
                      handleCollectionDrop(e, collection.id, position);
                    }}
                    onDragEnd={handleDragEnd}
                    className="rounded-lg overflow-hidden transition-all" 
                    style={{ 
                      opacity: isDragging ? 0.5 : 1
                    }}>
                  {/* Collection Header */}
                  <div
                    className={cn(
                      "flex items-center justify-between cursor-pointer transition-all bg-slate-800/40 hover:bg-slate-700/60 border border-slate-700/40 hover:border-slate-600/60",
                      viewDensity === 'compact' ? 'px-3 py-2' : 'px-4 py-3'
                    )}
                    onClick={(e) => {
                      const target = e.target as HTMLElement;
                      if (target.closest('button') || target.closest('input') || editingCollection === collection.id) {
                        return;
                      }
                      toggleExpanded(collection.id);
                    }}
                  >
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <ChevronRight 
                        className={cn(
                          "w-4 h-4 transition-transform text-muted-foreground",
                          isExpanded && "rotate-90"
                        )}
                      />
                      {editingCollection === collection.id ? (
                        <div className="flex-1 flex gap-2">
                          <Input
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
                            className="flex-1 h-8"
                            autoFocus
                            onClick={(e) => e.stopPropagation()}
                          />
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              updateCollectionName(collection.id, editingName);
                            }}
                            size="icon"
                            className="h-8 w-8 bg-green-500 hover:bg-green-600 dark:bg-green-600 dark:hover:bg-green-700 text-white"
                            title="Save"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium truncate" title={collection.name}>
                              {collection.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {requestCount} request{requestCount !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </>
                      )}
                    </div>

                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button
                        onClick={() => {
                          if (onOpenCollection) {
                            onOpenCollection(collection);
                          }
                        }}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-green-500 dark:hover:text-green-400"
                        title="Run Collection"
                      >
                        <Play className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        onClick={() => duplicateCollection(collection)}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-primary"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        onClick={() => deleteCollection(collection.id)}
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 hover:text-destructive"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* Requests List - Shown Inline When Expanded */}
                  {isExpanded && (
                    <div>
                      {/* Add Request and Folder Buttons */}
                      <div className="px-3 py-2 border-t border-border space-y-2">
                        {/* Add Folder Button/Form */}
                        {showNewFolder === collection.id ? (
                          <div className="flex gap-2">
                            <Input
                              type="text"
                              value={newFolderName}
                              onChange={(e) => setNewFolderName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  createFolder(collection.id);
                                } else if (e.key === 'Escape') {
                                  setShowNewFolder(null);
                                  setNewFolderName('');
                                }
                              }}
                              placeholder="Folder name"
                              className={cn("flex-1", viewDensity === 'compact' ? 'h-7 text-xs' : 'h-9')}
                              autoFocus
                            />
                            <Button
                              onClick={() => createFolder(collection.id)}
                              size="icon"
                              className={cn(
                                "bg-primary hover:bg-primary/90 text-primary-foreground",
                                viewDensity === 'compact' ? 'h-7 w-7' : 'h-9 w-9'
                              )}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              onClick={() => {
                                setShowNewFolder(null);
                                setNewFolderName('');
                              }}
                              variant="ghost"
                              size="icon"
                              className={viewDensity === 'compact' ? 'h-7 w-7' : 'h-9 w-9'}
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ) : (
                          <Button
                            onClick={() => setShowNewFolder(collection.id)}
                            variant="outline"
                            className={cn(
                              "w-full border-dashed hover:border-amber-500 hover:bg-amber-500/5 hover:text-amber-500 dark:hover:border-amber-400 dark:hover:text-amber-400 gap-2",
                              viewDensity === 'compact' ? 'h-8 text-xs' : 'h-10 text-sm'
                            )}
                          >
                            <Folder className="w-3.5 h-3.5" />
                            <span>Add Folder</span>
                          </Button>
                        )}

                        {/* Add Request Button */}
                        <Button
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
                          variant="outline"
                          className={cn(
                            "w-full border-dashed hover:border-primary hover:bg-primary/5 hover:text-primary gap-2",
                            viewDensity === 'compact' ? 'h-8 text-xs' : 'h-10 text-sm'
                          )}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Request</span>
                        </Button>
                      </div>

                      {/* Requests */}
                      <div className="px-2 py-2 space-y-1">
                        {requestCount === 0 ? (
                          <div className="text-center py-4 text-muted-foreground">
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
                  
                  {/* Drop indicator - after */}
                  {isDropAfter && (
                    <div className="absolute -bottom-1 left-0 right-0 h-0.5 bg-primary z-10 rounded-full" />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Hidden Collections Section */}
        {hiddenCollections.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border">
            <div className="px-4 py-2 flex items-center gap-2 text-muted-foreground">
              <EyeOff className="w-4 h-4" />
              <span className="text-xs font-medium">Hidden Collections</span>
            </div>
            <div className="divide-y divide-border">
              {hiddenCollections.map((collection) => (
                <div key={collection.id}>
                  <div className="px-4 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <span className="text-sm truncate text-muted-foreground">
                        {collection.name}
                      </span>
                      {collection.isDefault && (
                        <Badge variant="secondary" className="text-xs">
                          Default
                        </Badge>
                      )}
                    </div>
                    <Button
                      onClick={() => restoreCollection(collection.id)}
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:text-green-500 dark:hover:text-green-400 flex-shrink-0"
                      title="Restore Collection"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </ScrollArea>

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

