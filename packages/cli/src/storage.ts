import { readFileSync, writeFileSync } from 'fs';
import Conf from 'conf';
import { HistoryItem, Config } from './types';

export class Storage {
  private config: Conf<any>;
  private historyStore: Conf<any>;

  constructor() {
    const configDir = process.platform === 'win32' 
      ? (process.env.USERPROFILE || process.env.HOME) + '\\.config\\pingpong'
      : (process.env.HOME || process.env.USERPROFILE) + '/.config/pingpong';
    
    this.config = new Conf({
      projectName: 'pingpong',
      configName: 'config',
      cwd: configDir,
      defaults: {
        defaultTimeout: 30000,
        maxHistoryItems: 100,
        theme: 'dark',
        autoSaveHistory: true
      }
    });

    this.historyStore = new Conf({
      projectName: 'pingpong',
      configName: 'history',
      cwd: configDir,
      defaults: {
        items: []
      }
    });
  }

  // Config methods
  getConfig(): Config {
    return {
      defaultTimeout: this.config.get('defaultTimeout') as number,
      maxHistoryItems: this.config.get('maxHistoryItems') as number,
      theme: this.config.get('theme') as 'light' | 'dark',
      autoSaveHistory: this.config.get('autoSaveHistory') as boolean
    };
  }

  setConfig(key: keyof Config, value: any): void {
    this.config.set(key, value);
  }

  // History methods
  getHistory(): HistoryItem[] {
    return (this.historyStore.get('items') as HistoryItem[]) || [];
  }

  addHistory(item: HistoryItem): void {
    const items = this.getHistory();
    // The request that came back with the response contains uploaded files. The item's own one only has their names.
    items.unshift({ ...item, response: { ...item.response, request: item.request } });
    
    const maxItems = this.config.get('maxHistoryItems') as number;
    if (items.length > maxItems) {
      items.splice(maxItems);
    }
    
    this.historyStore.set('items', items);
  }

  clearHistory(): void {
    this.historyStore.set('items', []);
  }

  exportHistory(filePath: string): void {
    const items = this.getHistory();
    writeFileSync(filePath, JSON.stringify(items, null, 2));
  }

  importHistory(filePath: string): void {
    const data = readFileSync(filePath, 'utf-8');
    const items = JSON.parse(data);
    this.historyStore.set('items', items);
  }
}
