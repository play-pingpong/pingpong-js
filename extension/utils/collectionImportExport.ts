import { Collection, ProjectPart, SavedRequest, PostmanCollection, PostmanItem } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import type { Environment } from '../hooks/useEnvironments';
import type { Auth, RequestData } from './draft';
import { VALID_NAME, contentTypeOf, copyItem, encodeForm, foldersIn, requestsIn } from './project';
import { withBracedVariables } from './workspace';

/** What Postman sends when a request doesn't say it itself */
const RAW_TYPES: Record<string, string> = { json: 'application/json', xml: 'application/xml', html: 'text/html', javascript: 'application/javascript', text: 'text/plain' };

type PostmanBody = NonNullable<PostmanItem['request']>['body'];

const textOf = (description: any): string | undefined => (typeof description === 'string' ? description : description?.content) || undefined;
const hasScripts = (events: any): boolean => (events ?? []).some(({ script }: any) => [script?.exec ?? ''].flat().some((line) => line.trim()));

/** Undefined for a type of auth that isn't supported here */
function toAuth(auth: any): Auth | undefined {
  if (!auth || auth.type === 'noauth') return { type: 'none' };
  // Newer collections have a list of names and values, older ones an object
  const fields = auth[auth.type] ?? {};
  const read = (name: string): string => String((Array.isArray(fields) ? fields.find(({ key }) => key === name)?.value : fields[name]) ?? '');
  switch (auth.type) {
    case 'basic':
      return { type: 'basic', username: read('username'), password: read('password') };
    case 'bearer':
      return { type: 'bearer', token: read('token') };
    case 'apikey':
      return { type: 'apikey', key: read('key'), value: read('value'), placement: read('in') === 'query' ? 'query' : 'header' };
    case 'oauth2': {
      const flow = { authorization_code: 'authorization_code', authorization_code_with_pkce: 'authorization_code', client_credentials: 'client_credentials' }[read('grant_type')];
      return flow ? {
        type: 'oauth2', flow, authorizationUrl: read('authUrl'), accessTokenUrl: read('accessTokenUrl'), scope: read('scope'),
        credentials: { clientId: read('clientId'), clientSecret: read('clientSecret'), ...(read('client_authentication') === 'body' && { placement: 'body' }) },
      } : undefined;
    }
    default:
      return undefined;
  }
}

export class CollectionImportExport {
  /**
   * Import a Postman collection and convert it to PingPong format. `leftOut` says what has no place here.
   */
  static importPostmanCollection(postmanCollection: PostmanCollection): { collection: Collection; leftOut: string[] } {
    const { info, item, variable, auth, event } = postmanCollection as any;
    const leftOut: string[] = [];
    if (hasScripts(event)) leftOut.push('The scripts of the collection');
    const variables = (variable ?? []).filter(({ key }: any) => {
      if (key && !VALID_NAME.test(key)) leftOut.push(`The variable "${key}", because of its name`);
      return key && VALID_NAME.test(key);
    });
    const collection = {
      id: uuidv4(),
      name: info.name,
      description: textOf(info.description),
      variables: variables.map(({ key, value, type, disabled }: any) => ({ key, value: String(value ?? ''), enabled: !disabled, ...(type === 'secret' && { isSecret: true }) })),
      ...this.processPostmanItems(Array.isArray(item) ? item : [], auth, leftOut),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    return { collection, leftOut };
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

    postmanCollection.item = [...requestsIn(collection).map((req) => this.convertRequestToPostmanItem(req)), ...foldersIn(collection).map((folder) => this.convertFolderToPostmanItem(folder))];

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
   * Parse JSON and import as collection
   */
  static importFromJSON(json: string, environments: Environment[] = []): { collection: Collection; leftOut: string[] } {
    try {
      const data = JSON.parse(json);
      
      // Check if it's a Postman collection
      if (data.info && data.item) {
        return this.importPostmanCollection(data as PostmanCollection);
      }

      // Assume it's already in PingPong format, from a version that also filled in $name
      if (data.name && Array.isArray(data.requests)) {
        return { collection: withBracedVariables(copyItem(data, uuidv4) as Collection, environments), leftOut: [] };
      }

      throw new Error('Invalid collection format');
    } catch (error) {
      throw new Error(
        `Failed to parse collection: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  /** `inherited` is the auth of the folder or collection the items are in. Here each request gets its own. */
  private static processPostmanItems(items: any[], inherited: any, leftOut: string[]): { requests: SavedRequest[]; folders: any[] } {
    const requests: SavedRequest[] = [];
    const folders: any[] = [];
    for (const item of items) {
      if (hasScripts(item.event)) leftOut.push(`${item.name}: its scripts`);
      if (Array.isArray(item.item)) {
        folders.push({ id: uuidv4(), name: item.name, description: textOf(item.description), ...this.processPostmanItems(item.item, item.auth ?? inherited, leftOut) });
      } else if (item.request) {
        requests.push(this.convertPostmanItemToRequest(item, inherited, leftOut));
      }
    }
    return { requests, folders };
  }

  private static convertPostmanItemToRequest(item: any, inherited: any, leftOut: string[]): SavedRequest {
    const request = typeof item.request === 'string' ? { url: item.request } : item.request;
    const tell = (what: string) => leftOut.push(`${item.name}: ${what}`);

    // Disabled headers and parameters are kept, switched off
    const list = (entries: any): any[] => (Array.isArray(entries) ? entries : []).filter(({ key }) => key);
    const on = (entries: any): [string, string][] => list(entries).filter(({ disabled }) => !disabled).map(({ key, value }) => [key, String(value ?? '')]);
    const off = (entries: any) => list(entries).filter(({ disabled }) => disabled).map(({ key, value }) => ({ name: key, value: String(value ?? '') }));

    // Parse URL
    let url = '';
    if (typeof request.url === 'string') {
      url = request.url;
    } else if (request.url?.raw) {
      url = request.url.raw;
    } else if (request.url) {
      // Reconstruct URL from parts
      const { protocol = 'https', host, path, query } = request.url;
      const search = on(query).map((pair) => pair.join('=')).join('&');
      url = `${protocol}://${[host ?? ''].flat().join('.')}/${[path ?? ''].flat().join('/')}${search && `?${search}`}`;
    }
    // Values of parts like /:id, which are written in the url here
    const parts = Object.fromEntries(on(request.url?.variable));
    url = url.replace(/\/:([^/?#]+)/g, (part, name) => (parts[name] ? `/${parts[name]}` : part));

    const headers: Record<string, string> = Object.fromEntries(on(request.header));
    const setType = (type?: string) => {
      if (type && !contentTypeOf(headers)) headers['Content-Type'] = type;
    };

    // Parse body
    let body: string | undefined;
    let disabledForm: ReturnType<typeof off> = [];
    let multipart: ProjectPart[] | undefined;
    let query: { query: string; variables: string } | undefined;
    const { mode, raw, urlencoded, formdata, graphql, options } = typeof request.body === 'string' ? { raw: request.body } as any : request.body ?? {};
    if (mode === 'urlencoded') {
      body = encodeForm(on(urlencoded));
      disabledForm = off(urlencoded);
      setType('application/x-www-form-urlencoded');
    } else if (mode === 'graphql') {
      const { query: text = '', operationName, variables = '' } = graphql ?? {};
      query = { query: text, variables: typeof variables === 'string' ? variables : JSON.stringify(variables, null, 2) };
      if (operationName && (text.match(/^\s*(query|mutation|subscription)\b/gm) ?? []).length > 1) tell(`that it runs ${operationName}. Keep only that operation in its query`);
    } else if (mode === 'formdata') {
      multipart = list(formdata).map(({ key, type, value, src, disabled }) => ({
        name: key,
        ...(type === 'file' ? { type: 'file' as const, value: [src ?? []].flat().map((path) => String(path).split(/[\\/]/).pop()!) } : { type: 'text' as const, value: String(value ?? '') }),
        ...(disabled && { disabled: true }),
      }));
    } else if (raw) {
      body = raw;
      setType(RAW_TYPES[options?.raw?.language]);
    } else if (mode && mode !== 'raw' && request.body[mode]) {
      tell('the file in its body');
    }

    const [made] = /\{\{\$\w+\}\}/.exec(JSON.stringify(request)) ?? [];
    if (made) tell(`the value of ${made}, which only Postman fills in`);
    const auth = toAuth(request.auth ?? inherited);
    if (!auth) tell(`its authorization, of the type ${(request.auth ?? inherited).type}`);

    return {
      id: uuidv4(),
      name: item.name,
      method: (request.method || 'GET') as any,
      url,
      headers,
      body,
      multipart,
      graphql: query,
      auth: auth ?? { type: 'none' },
      disabledHeaders: off(request.header),
      disabledParams: off(request.url?.query),
      disabledForm,
      description: textOf(item.description ?? request.description),
      extracts: [],
      assertions: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as SavedRequest;
  }

  private static convertRequestToPostmanItem(request: SavedRequest & Pick<RequestData, 'multipart' | 'graphql'>): PostmanItem {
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
        body: (request.graphql ? { mode: 'graphql', graphql: request.graphql }
          : request.multipart ? { mode: 'formdata', formdata: request.multipart.map(({ name, type, value, disabled }) => ({ key: name, type, ...(type === 'file' ? { src: value } : { value }), ...(disabled && { disabled }) })) }
          : request.body ? { mode: 'raw', raw: request.body } : undefined) as PostmanBody,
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
    return {
      name: folder.name,
      description: folder.description,
      item: [...requestsIn(folder).map((req) => this.convertRequestToPostmanItem(req)), ...foldersIn(folder).map((child) => this.convertFolderToPostmanItem(child))],
    };
  }
}

