import {
  Collection,
  SavedRequest,
  VariableResolver,
  CookieJar,
  CollectionRunnerResult,
  RequestRunResult,
  HttpHeaders,
} from '@pingpong-js/core';
import { HttpClient } from '@pingpong-js/fetch';
import { VariableExtractor } from './extractVariables';
import { AssertionValidator } from './assertions';
import { v4 as uuidv4 } from 'uuid';

export interface CollectionRunnerOptions {
  stopOnError?: boolean;
  environment?: Record<string, any>;
  baseURL?: string;
  timeout?: number;
  delay?: number;
  onProgress?: (result: RequestRunResult, index: number, total: number) => void;
  onCancel?: () => boolean;
  onPause?: () => boolean;
}

export class CollectionRunner {
  private cookieJar: CookieJar;
  private extractedVariables: Record<string, any> = {};
  private variableResolver: VariableResolver;

  constructor() {
    this.cookieJar = new CookieJar();
    this.variableResolver = new VariableResolver({});
  }

  async runCollection(
    collection: Collection,
    options: CollectionRunnerOptions = {}
  ): Promise<CollectionRunnerResult> {
    const startTime = Date.now();
    const results: RequestRunResult[] = [];
    let passedRequests = 0;
    let failedRequests = 0;

    // Initialize variables from environment and collection
    this.extractedVariables = { ...options.environment };
    this.variableResolver = new VariableResolver(this.extractedVariables);

    // Get collection-level assertions (if any)
    const collectionAssertions = (collection as any).assertions || [];

    const httpClient = new HttpClient({
      timeout: options.timeout || 30000,
      followRedirects: true,
    });

    const allRequests = this.flattenRequests(collection);

    for (let i = 0; i < allRequests.length; i++) {
      // Check if cancelled before each request
      if (options.onCancel && options.onCancel()) {
        break;
      }

      // Wait while paused
      while (options.onPause && options.onPause()) {
        await this.delay(100); // Check every 100ms
        // Check if cancelled while paused
        if (options.onCancel && options.onCancel()) {
          break;
        }
      }

      // Check if cancelled after pause
      if (options.onCancel && options.onCancel()) {
        break;
      }

      const request = allRequests[i];

      // Apply delay between requests if specified (before the request, not after the first one)
      if (options.delay && i > 0) {
        await this.delay(options.delay);
        // Check again after delay
        if (options.onCancel && options.onCancel()) {
          break;
        }
      }

      // Add delay if specified in request
      if (request.delay) {
        await this.delay(request.delay);
        // Check again after delay
        if (options.onCancel && options.onCancel()) {
          break;
        }
      }

      try {
        // Resolve variables in request
        const resolvedUrl = this.variableResolver.resolve(request.url);
        const resolvedHeaders = this.resolveHeaders(request.headers || {});
        const resolvedBody = request.body ? this.variableResolver.resolve(request.body) : undefined;

        // Add cookies to headers
        const cookieHeader = this.cookieJar.getCookieHeader(resolvedUrl);
        if (cookieHeader && !resolvedHeaders['Cookie']) {
          resolvedHeaders['Cookie'] = cookieHeader;
        }

        // Execute request
        const response = await httpClient.send({
          method: request.method,
          url: resolvedUrl,
          headers: resolvedHeaders,
          body: resolvedBody,
        });

        // Handle Set-Cookie headers
        const setCookieHeaders = response.headers['set-cookie'];
        if (setCookieHeaders) {
          const cookieArray = Array.isArray(setCookieHeaders)
            ? setCookieHeaders
            : [setCookieHeaders];

          cookieArray.forEach((cookieStr: string) => {
            try {
              this.cookieJar.setCookieFromHeader(cookieStr, resolvedUrl);
            } catch (error) {
              console.error('Failed to parse Set-Cookie header:', error);
            }
          });
        }

        // Extract variables from response
        let extractedVars: Record<string, any> = {};
        if (request.extracts && request.extracts.length > 0) {
          const vars = VariableExtractor.extract(response, request.extracts as any);
          extractedVars = vars;
          this.extractedVariables = { ...this.extractedVariables, ...vars };
          this.variableResolver = new VariableResolver(this.extractedVariables);
        }

        // Validate assertions - merge collection-level and request-level assertions
        const requestAssertions = request.assertions || [];
        const allAssertions = [...collectionAssertions, ...requestAssertions];
        
        const assertionResults =
          allAssertions.length > 0
            ? AssertionValidator.validate(response, allAssertions as any)
            : [];

        const allAssertionsPassed = assertionResults.every((a) => a.passed);
        const passed = response.ok() && allAssertionsPassed;

        if (passed) {
          passedRequests++;
        } else {
          failedRequests++;
        }

        const result: RequestRunResult = {
          requestId: request.requestId,
          requestName: request.name,
          method: request.method,
          url: resolvedUrl,
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
          body: response.body,
          time: response.time,
          size: response.size,
          passed,
          assertions: assertionResults,
          extractedVariables: extractedVars,
        };

        results.push(result);

        // Call progress callback
        if (options.onProgress) {
          options.onProgress(result, i + 1, allRequests.length);
        }

        // Check if cancelled after progress update
        if (options.onCancel && options.onCancel()) {
          break;
        }

        // Stop on error if specified
        if (!passed && options.stopOnError) {
          break;
        }
      } catch (error) {
        failedRequests++;

        const result: RequestRunResult = {
          requestId: request.requestId,
          requestName: request.name,
          method: request.method,
          url: request.url,
          status: 0,
          statusText: 'Error',
          headers: {},
          body: '',
          time: 0,
          size: 0,
          passed: false,
          assertions: [],
          error: error instanceof Error ? error.message : String(error),
        };

        results.push(result);

        if (options.onProgress) {
          options.onProgress(result, i + 1, allRequests.length);
        }

        // Check if cancelled after progress update
        if (options.onCancel && options.onCancel()) {
          break;
        }

        if (options.stopOnError) {
          break;
        }
      }
    }

    const endTime = Date.now();

    return {
      id: uuidv4(),
      collectionId: collection.id,
      collectionName: collection.name,
      startTime,
      endTime,
      duration: endTime - startTime,
      totalRequests: allRequests.length,
      passedRequests,
      failedRequests,
      results,
      extractedVariables: this.extractedVariables,
      status: 'completed',
    };
  }

  private flattenRequests(
    collection: Collection
  ): Array<SavedRequest & { requestId: string; delay?: number }> {
    const requests: Array<SavedRequest & { requestId: string; delay?: number }> = [];

    // Add requests at collection level
    collection.requests.forEach((req) => {
      requests.push({
        ...req,
        requestId: req.id || '',
        delay: 0,
      });
    });

    // Add requests from folders
    if (collection.folders) {
      collection.folders.forEach((folder) => {
        this.flattenFolderRequests(folder, requests);
      });
    }

    return requests;
  }

  private flattenFolderRequests(
    folder: any,
    requests: Array<SavedRequest & { requestId: string; delay?: number }>
  ): void {
    folder.requests.forEach((req: SavedRequest) => {
      requests.push({
        ...req,
        requestId: req.id || '',
        delay: 0,
      });
    });

    if (folder.folders) {
      folder.folders.forEach((subfolder: any) => {
        this.flattenFolderRequests(subfolder, requests);
      });
    }
  }

  private resolveHeaders(headers: HttpHeaders): Record<string, string> {
    const resolved: Record<string, string> = {};

    Object.entries(headers).forEach(([key, value]) => {
      const resolvedValue = this.variableResolver.resolve(String(value));
      resolved[key] = resolvedValue;
    });

    return resolved;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

