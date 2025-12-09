import React, { useState, useEffect } from 'react';
import { Collection, SavedRequest } from 'pingpong-core';
import { Plus, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';

interface CollectionBrowseModeProps {
  collection: Collection;
  selectedRequestId?: string | null;
  onSelectRequest: (request: SavedRequest) => void;
  onAddRequest: () => void;
}

export const CollectionBrowseMode: React.FC<CollectionBrowseModeProps> = ({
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
      case 'GET': return 'rgb(16, 185, 129)'; // green-500
      case 'POST': return 'rgb(59, 130, 246)'; // blue-500
      case 'PUT': return 'rgb(245, 158, 11)'; // amber-500
      case 'PATCH': return 'rgb(249, 115, 22)'; // orange-500
      case 'DELETE': return 'rgb(239, 68, 68)'; // red-500
      default: return 'rgb(107, 114, 128)'; // gray-500
    }
  };

  return (
    <Card className="h-full flex flex-col bg-background">
      <CardHeader className="flex flex-col gap-1 border-b px-4 py-3">
        <div className="flex items-center justify-between mb-1">
          <CardTitle className="text-lg font-semibold text-foreground">
            {collection.name}
          </CardTitle>
          <span className="text-xs px-2 py-1 rounded bg-muted text-muted-foreground">
            {requests.length} request{requests.length !== 1 ? 's' : ''}
          </span>
        </div>
        {collection.description && (
          <p className="text-xs text-muted-foreground">
            {collection.description}
          </p>
        )}
      </CardHeader>
      <CardContent className="flex-1 flex flex-col overflow-y-auto p-0">
        <Button
          variant="outline"
          className="mx-4 my-3 px-4 py-3 rounded-md border-2 border-dashed border-border flex items-center justify-center gap-2 text-muted-foreground"
          onClick={onAddRequest}
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">Add Request</span>
        </Button>
        {requests.length === 0 ? (
          <Card className="p-8 text-center bg-muted border-none shadow-none mx-4 my-3">
            <p className="text-sm text-muted-foreground">
              No requests in this collection yet
            </p>
            <p className="text-xs mt-2 text-muted-foreground">
              Click "Add Request" above to create your first request
            </p>
          </Card>
        ) : (
          <div className="px-4 space-y-1">
            {requests.map((request) => (
              <Card
                key={request.id}
                className={cn(
                  "group px-4 py-3 rounded-md cursor-pointer transition-all border-l-[3px]",
                  selectedRequestId === request.id
                    ? "bg-muted border-l-blue-400"
                    : "border-l-transparent hover:bg-secondary"
                )}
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
                      <span className="text-sm font-medium truncate text-foreground">
                        {request.name}
                      </span>
                    </div>
                    <p className="text-xs truncate pl-0.5 text-muted-foreground">
                      {request.url}
                    </p>
                  </div>
                  <ChevronRight 
                    className="w-4 h-4 flex-shrink-0 ml-2 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground" 
                  />
                </div>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CollectionBrowseMode;
