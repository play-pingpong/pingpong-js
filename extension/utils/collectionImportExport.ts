import { Collection, ProjectPart, SavedRequest, PostmanCollection, PostmanItem } from '@pingpong-js/core';
import { v4 as uuidv4 } from 'uuid';
import type { Environment } from '../hooks/useEnvironments';
import type { Auth, RequestData } from './draft';
import { VALID_NAME, contentTypeOf, copyItem, defaultsOf, encodeForm, foldersIn, parentsOf, requestsIn } from './project';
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

/** Nothing for a request or folder that uses what is around it, which is what Postman does without auth too */
function fromAuth(auth?: Auth): any {
  const fields = (values: Record<string, string | undefined>) => Object.entries(values).map(([key, value]) => ({ key, value: value ?? '', type: 'string' }));
  switch (auth?.type) {
    case 'none':
      return { type: 'noauth' };
    case 'basic':
      return { type: 'basic', basic: fields({ username: auth.username, password: auth.password }) };
    case 'bearer':
      return { type: 'bearer', bearer: fields({ token: auth.token }) };
    case 'apikey':
      return { type: 'apikey', apikey: fields({ key: auth.key, value: auth.value, in: auth.placement ?? 'header' }) };
    case 'oauth2':
      return { type: 'oauth2', oauth2: fields({
        grant_type: auth.flow === 'authorization_code' ? 'authorization_code_with_pkce' : auth.flow, authUrl: auth.authorizationUrl, accessTokenUrl: auth.accessTokenUrl, scope: auth.scope,
        clientId: auth.credentials?.clientId, clientSecret: auth.credentials?.clientSecret, client_authentication: auth.credentials?.placement === 'body' ? 'body' : 'header',
      }) };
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
      ...this.withAuth(auth, 'The collection', false, Array.isArray(item) ? item : [], leftOut),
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
      auth: defaultsOf(collection).auth.type === 'none' ? undefined : fromAuth(defaultsOf(collection).auth),
      // Secret values stay here
      variable: defaultsOf(collection).variables.filter(({ key }) => key).map(({ key, value, enabled, isSecret }) => ({ key, value: isSecret ? '' : value, ...(isSecret && { type: 'secret' }), ...(enabled === false && { disabled: true }) })) as any,
    };

    postmanCollection.item = this.itemsOf(collection, collection);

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

  /** The items of a folder or collection with the auth it has for them. Without any, they get what is around it: `isAround` says if that is something. */
  private static withAuth(auth: any, owner: string, isAround: boolean, items: any[], leftOut: string[]) {
    const own = toAuth(auth);
    if (!own) leftOut.push(`${owner}: its authorization, of the type ${auth.type}`);
    const isSet = !!own && own.type !== 'none';
    return { ...(isSet && { defaults: { auth: own } }), ...this.processPostmanItems(items, isSet || (!auth && isAround), leftOut) };
  }

  private static processPostmanItems(items: any[], inherits: boolean, leftOut: string[]): { requests: SavedRequest[]; folders: any[] } {
    const requests: SavedRequest[] = [];
    const folders: any[] = [];
    for (const item of items) {
      if (hasScripts(item.event)) leftOut.push(`${item.name}: its scripts`);
      if (Array.isArray(item.item)) {
        folders.push({ id: uuidv4(), type: 'folder', name: item.name, description: textOf(item.description), ...this.withAuth(item.auth, item.name, inherits, item.item, leftOut) });
      } else if (item.request) {
        requests.push(this.convertPostmanItemToRequest(item, inherits, leftOut));
      }
    }
    return { requests, folders };
  }

  private static convertPostmanItemToRequest(item: any, inherits: boolean, leftOut: string[]): SavedRequest {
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
    const auth = !request.auth && inherits ? { type: 'inherit' as const } : toAuth(request.auth);
    if (!auth) tell(`its authorization, of the type ${request.auth.type}`);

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

  private static itemsOf(node: any, collection: Collection): PostmanItem[] {
    return [...requestsIn(node).map((request) => this.convertRequestToPostmanItem(request, collection)), ...foldersIn(node).map((folder) => ({
      name: folder.name,
      description: folder.description,
      ...(defaultsOf(folder).auth.type !== 'none' && { auth: fromAuth(defaultsOf(folder).auth) }),
      item: this.itemsOf(folder, collection),
    }))];
  }

  private static convertRequestToPostmanItem(request: SavedRequest & Pick<RequestData, 'multipart' | 'graphql' | 'disabledHeaders'> & { auth?: Auth }, collection: Collection): PostmanItem {
    const own = Object.entries(request.headers ?? {}).map(([key, value]) => ({ key, value: String(value) }));
    // Postman has no headers for a whole folder or collection, so each request gets them
    const shared = parentsOf(collection, request.id).flatMap((node) => defaultsOf(node).headers.filter(({ name, disabled }) => name && !disabled)).map(({ name, value }) => ({ key: name, value }));
    const header = [...own, ...shared].filter(({ key }, index, all) => all.findIndex((other) => other.key.toLowerCase() === key.toLowerCase()) === index);
    const auth = fromAuth(request.auth ?? { type: 'none' });
    return {
      name: request.name,
      description: request.description,
      request: {
        ...(auth && { auth }),
        method: request.method,
        header: [...header, ...(request.disabledHeaders ?? []).map(({ name, value }) => ({ key: name, value, disabled: true }))],
        body: (request.graphql ? { mode: 'graphql', graphql: request.graphql }
          : request.multipart ? { mode: 'formdata', formdata: request.multipart.map(({ name, type, value, disabled }) => ({ key: name, type, ...(type === 'file' ? { src: value } : { value }), ...(disabled && { disabled }) })) }
          : request.body ? { mode: 'raw', raw: request.body } : undefined) as PostmanBody,
        url: {
          raw: request.url,
          protocol: request.url.split('://')[0],
          host: request.url.split('://')[1]?.split('/')[0]?.split('.') || [],
          path: request.url.split('://')[1]?.split('/').slice(1) || [],
        },
      } as PostmanItem['request'],
    };
  }
}
