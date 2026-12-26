/**
 * Simple JSONPath implementation for extracting values from JSON
 * Supports basic paths like: $.user.name, $.users[0].email, $.users[-1], $.data[*].id
 */

export class JSONPath {
  /**
   * Extract value from JSON using a path. A path with [*] gives a list, without what isn't there.
   */
  static extract(data: any, path: string): any {
    if (!path || path === '$') return data;
    return this.read(data, this.parsePath(path.replace(/^\$\.?/, '')));
  }

  private static read(data: any, [part, ...rest]: PathPart[]): any {
    if (!part) return data;
    if (data === null || data === undefined) return undefined;
    if (part.type === 'wildcard') {
      if (typeof data !== 'object') return undefined;
      const found = Object.values(data).map((item) => this.read(item, rest)).filter((item) => item !== undefined);
      // [*] after another [*] goes on in the same list
      return rest.some(({ type }) => type === 'wildcard') ? found.flat() : found;
    }
    if (part.type === 'index' && !Array.isArray(data)) return undefined;
    const key = part.type === 'index' && part.value < 0 ? data.length + part.value : part.value;
    return Object.prototype.hasOwnProperty.call(Object(data), key) ? this.read(data[key], rest) : undefined;
  }

  /**
   * Parse path into parts
   */
  private static parsePath(path: string): PathPart[] {
    const parts: PathPart[] = [];
    let current = '';
    let inBracket = false;

    for (let i = 0; i < path.length; i++) {
      const char = path[i];

      if (char === '[') {
        if (current) {
          parts.push({ type: 'property', value: current });
          current = '';
        }
        inBracket = true;
      } else if (char === ']') {
        if (inBracket) {
          if (current === '*') {
            parts.push({ type: 'wildcard', value: '*' });
          } else {
            const index = parseInt(current, 10);
            if (isNaN(index)) {
              // String index (like ["key"])
              parts.push({ type: 'property', value: current.replace(/['"]/g, '') });
            } else {
              parts.push({ type: 'index', value: index });
            }
          }
          current = '';
        }
        inBracket = false;
      } else if (char === '.' && !inBracket) {
        if (current) {
          parts.push({ type: 'property', value: current });
          current = '';
        }
      } else {
        current += char;
      }
    }

    if (current) {
      parts.push({ type: 'property', value: current });
    }

    return parts;
  }

  /**
   * Set value in JSON using a path
   */
  static set(data: any, path: string, value: any): any {
    if (!path || path === '$') {
      return value;
    }

    path = path.replace(/^\$\.?/, '');
    const parts = this.parsePath(path);
    if (parts.some(({ type }) => type === 'wildcard')) throw new Error('Cannot set a value for [*]');
    const result = JSON.parse(JSON.stringify(data)); // Deep clone
    let current = result;

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i];
      
      if (part.type === 'property') {
        if (!current[part.value]) {
          current[part.value] = {};
        }
        current = current[part.value];
      } else if (part.type === 'index') {
        if (!Array.isArray(current)) {
          throw new Error('Cannot use index on non-array');
        }
        if (!current[part.value]) {
          current[part.value] = {};
        }
        current = current[part.value];
      }
    }

    const lastPart = parts[parts.length - 1];
    if (lastPart.type === 'property') {
      current[lastPart.value] = value;
    } else if (lastPart.type === 'index') {
      current[lastPart.value] = value;
    }

    return result;
  }
}

interface PathPart {
  type: 'property' | 'index' | 'wildcard';
  value: any;
}
