// Re-export types from fetch for CLI usage
import type { HttpRequest, HttpResponse, RequestOptions, HttpHeaders, HttpMethod } from '@pingpong-js/fetch';
export type { HttpRequest, HttpResponse, RequestOptions, HttpHeaders, HttpMethod };

// CLI-specific types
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
