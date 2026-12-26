// {{NAME}} and ${NAME}, and $NAME without brackets. A price like $100 isn't a name.
const VARIABLE = /\{\{\s*([\w.-]+)\s*\}\}|\$\{([\w.-]+)\}|\$([A-Za-z_]\w*)/g;

/** Fills in variables: `{{NAME}}`, `${NAME}` and `$NAME` */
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
   * Fills in the variables of a text. Values stay as they are, also when they look like a variable.
   * An unknown name is an error, except for `$name`, because that is often just text, as in GraphQL.
   */
  resolve(text: string): string {
    if (!text) return text;
    return text.replace(VARIABLE, (match, curly, braced, bare) => {
      const name = curly ?? braced ?? bare;
      const value = this.variables.get(name);
      if (value === undefined && !bare) throw new Error(`Variable '${name}' is not defined`);
      return value === undefined ? match : String(value);
    });
  }

  /** Fills in the variables of all texts in an object or list */
  resolveObject<T>(obj: T): T {
    if (typeof obj === 'string') return this.resolve(obj) as T;
    if (Array.isArray(obj)) return obj.map((item) => this.resolveObject(item)) as T;
    if (obj && typeof obj === 'object') return Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, this.resolveObject(value)])) as T;
    return obj;
  }

  /** The names of the variables in a text */
  static extractVariables(text: string): string[] {
    return [...new Set([...text.matchAll(VARIABLE)].map(([, curly, braced, bare]) => curly ?? braced ?? bare))];
  }
}
