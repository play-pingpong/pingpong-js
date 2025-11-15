// Shared types for CLI
export interface HttpRequest {
  method: string;
  url: string;
  headers?: Record<string, string>;
  body?: string;
}

export interface HttpResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  time: number;
  size: number;
}

export interface RequestOptions {
  timeout?: number;
  followRedirects?: boolean;
  maxRedirects?: number;
  proxy?: string;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  request: HttpRequest;
  response: HttpResponse;
}

export interface Config {
  defaultTimeout: number;
  maxHistoryItems: number;
  theme: 'light' | 'dark';
  autoSaveHistory: boolean;
}
