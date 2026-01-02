import React, { useState, useEffect } from 'react';
import { Collection, SavedRequest } from '@pingpong-js/core';
import { Plus, ChevronRight } from 'lucide-react';

interface CollectionBrowseModeProps {
  collection: Collection;
  selectedRequestId?: string | null;
  onSelectRequest: (request: SavedRequest) => void;
  onAddRequest: () => void;
}

export const CollectionBrowseMode: React.FC<CollectionBrowseModeProps> = React.memo(({
  collection,
  selectedRequestId,
  onSelectRequest,
  onAddRequest,
}) => {
  const [requests, setRequests] = useState<SavedRequest[]>([]);

  useEffect(() => {
    // Flatten all requests from collection
    const flattenRequests = (coll: Collection): SavedRequest[] => {
      const reqs: SavedRequest[] = [...coll.requests];
      if (coll.folders) {
        coll.folders.forEach((folder: any) => {
          const flattenFolder = (f: any) => {
            reqs.push(...f.requests);
            if (f.folders) {
              f.folders.forEach(flattenFolder);
            }
          };
          flattenFolder(folder);
        });
      }
      return reqs;
    };

    setRequests(flattenRequests(collection));
  }, [collection]);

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

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'var(--bg-primary)' }}>
      {/* Header */}
      <div 
        className="flex-shrink-0 px-4 py-3 border-b"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            {collection.name}
          </h2>
          <span className="text-xs px-2 py-1 rounded" style={{ backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)' }}>
            {requests.length} request{requests.length !== 1 ? 's' : ''}
          </span>
        </div>
        {collection.description && (
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            {collection.description}
          </p>
        )}
      </div>

      {/* Request List */}
      <div className="flex-1 overflow-y-auto">
        {/* Add Request Button */}
        <div
          className="mx-4 my-3 px-4 py-3 rounded-md border-2 border-dashed cursor-pointer transition-all"
          style={{ 
            borderColor: 'var(--border-color)',
            backgroundColor: 'transparent'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = '#60a5fa';
            e.currentTarget.style.backgroundColor = 'rgba(96, 165, 250, 0.05)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = 'var(--border-color)';
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          onClick={onAddRequest}
        >
          <div className="flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
            <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              Add Request
            </span>
          </div>
        </div>

        {/* Requests */}
        {requests.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              No requests in this collection yet
            </p>
            <p className="text-xs mt-2" style={{ color: 'var(--text-tertiary)' }}>
              Click "Add Request" above to create your first request
            </p>
          </div>
        ) : (
          <div className="px-4 space-y-1">
            {requests.map((request) => (
              <div
                key={request.id}
                className="group px-4 py-3 rounded-md cursor-pointer transition-all"
                style={{
                  backgroundColor: selectedRequestId === request.id ? 'var(--bg-tertiary)' : 'transparent',
                  borderLeft: selectedRequestId === request.id ? '3px solid #60a5fa' : '3px solid transparent'
                }}
                onMouseEnter={(e) => {
                  if (selectedRequestId !== request.id) {
                    e.currentTarget.style.backgroundColor = 'var(--bg-secondary)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (selectedRequestId !== request.id) {
                    e.currentTarget.style.backgroundColor = 'transparent';
                  }
                }}
                onClick={() => onSelectRequest(request)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className="text-xs font-mono font-bold px-1.5 py-0.5 rounded"
                        style={{
                          color: getMethodColor(request.method),
                          backgroundColor: `${getMethodColor(request.method)}20`
                        }}
                      >
                        {request.method}
                      </span>
                      <span className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                        {request.name}
                      </span>
                    </div>
                    <p className="text-xs truncate pl-0.5" style={{ color: 'var(--text-muted)' }}>
                      {request.url}
                    </p>
                  </div>
                  <ChevronRight 
                    className="w-4 h-4 flex-shrink-0 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" 
                    style={{ color: 'var(--text-muted)' }} 
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

export default CollectionBrowseMode;
