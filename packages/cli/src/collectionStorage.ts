import Conf from 'conf';
import type { Collection, Environment, SavedRequest } from '@pingpong-js/core';

/**
 * Storage for collections and environments
 */
export class CollectionStorage {
  private collectionsStore: Conf<any>;
  private environmentsStore: Conf<any>;

  constructor() {
    const configDir = process.platform === 'win32' 
      ? (process.env.USERPROFILE || process.env.HOME) + '\\.config\\pingpong'
      : (process.env.HOME || process.env.USERPROFILE) + '/.config/pingpong';
    
    this.collectionsStore = new Conf({ 
      projectName: 'pingpong',
      configName: 'collections',
      cwd: configDir
    }) as any;
    this.environmentsStore = new Conf({ 
      projectName: 'pingpong',
      configName: 'environments',
      cwd: configDir
    }) as any;
  }

  // Collections

  /**
   * Save a collection
   */
  saveCollection(collection: Collection): void {
    const collections = this.getAllCollections();
    collections[collection.name] = collection;
    this.collectionsStore.set('collections', collections);
  }

  /**
   * Get a collection by name
   */
  getCollection(name: string): Collection | undefined {
    const collections = this.getAllCollections();
    return collections[name];
  }

  /**
   * Get all collections
   */
  getAllCollections(): Record<string, Collection> {
    return this.collectionsStore.get('collections', {}) as Record<string, Collection>;
  }

  /**
   * Delete a collection
   */
  deleteCollection(name: string): void {
    const collections = this.getAllCollections();
    delete collections[name];
    this.collectionsStore.set('collections', collections);
  }

  /**
   * List collection names
   */
  listCollections(): string[] {
    return Object.keys(this.getAllCollections());
  }

  /**
   * Add request to collection
   */
  addRequestToCollection(collectionName: string, request: SavedRequest): void {
    const collection = this.getCollection(collectionName);
    if (!collection) {
      throw new Error(`Collection '${collectionName}' not found`);
    }

    collection.requests.push(request);
    this.saveCollection(collection);
  }

  /**
   * Remove request from collection
   */
  removeRequestFromCollection(collectionName: string, requestName: string): void {
    const collection = this.getCollection(collectionName);
    if (!collection) {
      throw new Error(`Collection '${collectionName}' not found`);
    }

    collection.requests = collection.requests.filter(r => r.name !== requestName);
    this.saveCollection(collection);
  }

  /**
   * Export collection to JSON
   */
  exportCollection(name: string): string {
    const collection = this.getCollection(name);
    if (!collection) {
      throw new Error(`Collection '${name}' not found`);
    }
    return JSON.stringify(collection, null, 2);
  }

  /**
   * Import collection from JSON
   */
  importCollection(json: string): void {
    const collection = JSON.parse(json) as Collection;
    if (!collection.name) {
      throw new Error('Invalid collection format: missing name');
    }
    this.saveCollection(collection);
  }

  // Environments

  /**
   * Save an environment
   */
  saveEnvironment(environment: Environment): void {
    const environments = this.getAllEnvironments();
    environments[environment.name] = environment;
    this.environmentsStore.set('environments', environments);
  }

  /**
   * Get an environment by name
   */
  getEnvironment(name: string): Environment | undefined {
    const environments = this.getAllEnvironments();
    return environments[name];
  }

  /**
   * Get all environments
   */
  getAllEnvironments(): Record<string, Environment> {
    return this.environmentsStore.get('environments', {}) as Record<string, Environment>;
  }

  /**
   * Delete an environment
   */
  deleteEnvironment(name: string): void {
    const environments = this.getAllEnvironments();
    delete environments[name];
    this.environmentsStore.set('environments', environments);
  }

  /**
   * List environment names
   */
  listEnvironments(): string[] {
    return Object.keys(this.getAllEnvironments());
  }

  /**
   * Get active environment
   */
  getActiveEnvironment(): string | undefined {
    return this.environmentsStore.get('active') as string | undefined;
  }

  /**
   * Set active environment
   */
  setActiveEnvironment(name: string): void {
    const env = this.getEnvironment(name);
    if (!env) {
      throw new Error(`Environment '${name}' not found`);
    }
    this.environmentsStore.set('active', name);
  }

  /**
   * Export environment to JSON
   */
  exportEnvironment(name: string): string {
    const environment = this.getEnvironment(name);
    if (!environment) {
      throw new Error(`Environment '${name}' not found`);
    }
    return JSON.stringify(environment, null, 2);
  }

  /**
   * Import environment from JSON
   */
  importEnvironment(json: string): void {
    const environment = JSON.parse(json) as Environment;
    if (!environment.name) {
      throw new Error('Invalid environment format: missing name');
    }
    this.saveEnvironment(environment);
  }
}

export const collectionStorage = new CollectionStorage();
