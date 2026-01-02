import { Collection, SavedRequest, PostmanCollection, PostmanItem } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';

export class CollectionImportExport {
  /**
   * Import a Postman collection and convert it to PingPong format
   */
  static importPostmanCollection(postmanCollection: PostmanCollection): Collection {
    const collection: Collection = {
      id: uuidv4(),
      name: postmanCollection.info.name,
      description: postmanCollection.info.description,
      requests: [],
      folders: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    // Process variables from the collection level
    const collectionVariables: Record<string, any> = {};
    if (postmanCollection.variable) {
      postmanCollection.variable.forEach((v) => {
        collectionVariables[v.key] = v.value;
      });
    }

    // Process items (requests and folders)
    if (postmanCollection.item && Array.isArray(postmanCollection.item)) {
      const processed = this.processPostmanItems(postmanCollection.item);
      collection.requests = processed.requests;
      collection.folders = processed.folders;
    }

    return collection;
  }

  /**
   * Export a PingPong collection to Postman format
   */
  static exportToPostman(collection: Collection): PostmanCollection {
    const postmanCollection: PostmanCollection = {
      info: {
        name: collection.name,
        description: collection.description,
        version: '2.1.0',
      },
      item: [],
      auth: undefined,
      variable: [],
    };

    // Add requests
    collection.requests.forEach((req) => {
      postmanCollection.item.push(this.convertRequestToPostmanItem(req));
    });

    // Add folders
    if (collection.folders) {
      collection.folders.forEach((folder) => {
        postmanCollection.item.push(this.convertFolderToPostmanItem(folder));
      });
    }

    return postmanCollection;
  }

  /**
   * Export collection as JSON file
   */
  static exportAsJSON(collection: Collection): string {
    const postmanFormat = this.exportToPostman(collection);
    return JSON.stringify(postmanFormat, null, 2);
  }

  /**
   * Export collection and trigger download
   */
  static exportCollection(collection: Collection): void {
    const json = this.exportAsJSON(collection);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${collection.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Parse JSON and import as collection
   */
  static importFromJSON(json: string): Collection {
    try {
      const data = JSON.parse(json);
      
      // Check if it's a Postman collection
      if (data.info && data.item) {
        return this.importPostmanCollection(data as PostmanCollection);
      }

      // Assume it's already in PingPong format
      if (data.name && Array.isArray(data.requests)) {
        return data as Collection;
      }

      throw new Error('Invalid collection format');
    } catch (error) {
      throw new Error(
        `Failed to parse collection: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  private static processPostmanItems(
    items: PostmanItem[],
    parentFolderId?: string
  ): { requests: SavedRequest[]; folders: any[] } {
    const requests: SavedRequest[] = [];
    const folders: any[] = [];

    items.forEach((item) => {
      if (item.item && Array.isArray(item.item)) {
        // This is a folder
        const folder = {
          id: uuidv4(),
          name: item.name,
          description: item.description,
          requests: [] as SavedRequest[],
          folders: [] as any[],
        };

        const processed = this.processPostmanItems(item.item, folder.id);
        folder.requests = processed.requests;
        folder.folders = processed.folders;
        folders.push(folder);
      } else if (item.request) {
        // This is a request
        const request = this.convertPostmanItemToRequest(item);
        requests.push(request);
      }
    });

    return { requests, folders };
  }

  private static convertPostmanItemToRequest(item: PostmanItem): SavedRequest {
    const request = item.request!;
    
    // Parse URL
    let url = '';
    if (request.url) {
      if (typeof request.url === 'string') {
        url = request.url;
      } else if (request.url.raw) {
        url = request.url.raw;
      } else {
        // Reconstruct URL from parts
        const protocol = request.url.protocol || 'https';
        const host = Array.isArray(request.url.host) ? request.url.host.join('.') : '';
        const path = Array.isArray(request.url.path) ? request.url.path.join('/') : '';
        url = `${protocol}://${host}/${path}`;
      }
    }

    // Parse headers
    const headers: Record<string, string> = {};
    if (request.header && Array.isArray(request.header)) {
      request.header.forEach((h) => {
        headers[h.key] = h.value;
      });
    }

    // Parse body
    let body: string | undefined;
    if (request.body) {
      if (typeof request.body === 'string') {
        body = request.body;
      } else if (request.body.raw) {
        body = request.body.raw;
      }
    }

    return {
      id: uuidv4(),
      name: item.name,
      method: (request.method || 'GET') as any,
      url,
      headers,
      body,
      description: item.description,
      extracts: [],
      assertions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  }

  private static convertRequestToPostmanItem(request: SavedRequest): PostmanItem {
    return {
      name: request.name,
      description: request.description,
      request: {
        method: request.method,
        header: request.headers
          ? Object.entries(request.headers).map(([key, value]) => ({
              key,
              value: String(value),
            }))
          : [],
        body: request.body ? { mode: 'raw', raw: request.body } : undefined,
        url: {
          raw: request.url,
          protocol: request.url.split('://')[0],
          host: request.url.split('://')[1]?.split('/')[0]?.split('.') || [],
          path: request.url.split('://')[1]?.split('/').slice(1) || [],
        },
      },
    };
  }

  private static convertFolderToPostmanItem(folder: any): PostmanItem {
    const items: PostmanItem[] = [];

    // Add requests from this folder
    folder.requests.forEach((req: SavedRequest) => {
      items.push(this.convertRequestToPostmanItem(req));
    });

    // Add subfolders
    if (folder.folders) {
      folder.folders.forEach((subfolder: any) => {
        items.push(this.convertFolderToPostmanItem(subfolder));
      });
    }

    return {
      name: folder.name,
      description: folder.description,
      item: items,
    };
  }
}

