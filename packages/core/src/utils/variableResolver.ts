/**
 * Resolve environment variables in strings
 * Supports {{VAR}} and ${VAR} syntax
 */

export class VariableResolver {
  private variables: Map<string, string>;

  constructor(variables: Record<string, string> = {}) {
    this.variables = new Map(Object.entries(variables));
  }

  set(key: string, value: string): void {
    this.variables.set(key, value);
  }

  get(key: string): string | undefined {
    return this.variables.get(key);
  }

  delete(key: string): void {
    this.variables.delete(key);
  }

  clear(): void {
    this.variables.clear();
  }

  getAll(): Record<string, string> {
    return Object.fromEntries(this.variables);
  }

  /**
   * Resolve variables in a string
   * Supports: {{VAR}}, ${VAR}, $VAR
   */
  resolve(text: string): string {
    if (!text) return text;

    let resolved = text;

    // Replace {{VAR}}
    resolved = resolved.replace(/\{\{(\w+)\}\}/g, (match, varName) => {
      const value = this.variables.get(varName);
      if (value === undefined) {
        throw new Error(`Variable '${varName}' is not defined`);
      }
      return value;
    });

    // Replace ${VAR}
    resolved = resolved.replace(/\$\{(\w+)\}/g, (match, varName) => {
      const value = this.variables.get(varName);
      if (value === undefined) {
        throw new Error(`Variable '${varName}' is not defined`);
      }
      return value;
    });

    // Replace $VAR (but not ${ or $$)
    resolved = resolved.replace(/\$(?!\{|\$)(\w+)/g, (match, varName) => {
      const value = this.variables.get(varName);
      if (value === undefined) {
        throw new Error(`Variable '${varName}' is not defined`);
      }
      return value;
    });

    return resolved;
  }

  /**
   * Resolve variables in an object recursively
   */
  resolveObject<T>(obj: T): T {
    if (typeof obj === 'string') {
      return this.resolve(obj) as any;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.resolveObject(item)) as any;
    }

    if (obj && typeof obj === 'object') {
      const resolved: any = {};
      for (const [key, value] of Object.entries(obj)) {
        resolved[key] = this.resolveObject(value);
      }
      return resolved;
    }

    return obj;
  }

  /**
   * Extract variable names from a string
   */
  static extractVariables(text: string): string[] {
    const variables = new Set<string>();

    // Extract {{VAR}}
    const curlyMatches = text.matchAll(/\{\{(\w+)\}\}/g);
    for (const match of curlyMatches) {
      variables.add(match[1]);
    }

    // Extract ${VAR}
    const dollarBraceMatches = text.matchAll(/\$\{(\w+)\}/g);
    for (const match of dollarBraceMatches) {
      variables.add(match[1]);
    }

    // Extract $VAR
    const dollarMatches = text.matchAll(/\$(?!\{|\$)(\w+)/g);
    for (const match of dollarMatches) {
      variables.add(match[1]);
    }

    return Array.from(variables);
  }
}
