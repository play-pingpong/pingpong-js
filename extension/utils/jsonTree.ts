import { jsonLanguage } from '@codemirror/lang-json';

type SyntaxNode = ReturnType<typeof jsonLanguage.parser.parse>['topNode'];

/** Names and positions that lead to a value in JSON */
export type Path = (string | number)[];

const isScalar = ({ name }: SyntaxNode): boolean => /^(String|Number|True|False|Null)$/.test(name);
const isValue = (node: SyntaxNode): boolean => isScalar(node) || node.name === 'Object' || node.name === 'Array';

function read(text: string, { from, to }: SyntaxNode): unknown {
  try {
    return JSON.parse(text.slice(from, to));
  } catch {
    return undefined;
  }
}
function* childrenOf(node: SyntaxNode): Generator<SyntaxNode> {
  for (let child = node.firstChild; child; child = child.nextSibling) yield child;
}

/** The text, number, true, false or null at a position, and the way to it */
export function valueAt(text: string, position: number): { path: Path; value: unknown; from: number; to: number } | null {
  const tree = jsonLanguage.parser.parse(text);
  const node = ([1, -1] as const).map((side) => tree.resolveInner(position, side)).find(isScalar);
  if (!node) return null;
  const path: Path = [];
  for (let at: SyntaxNode = node; at.parent; at = at.parent) {
    if (at.parent.name === 'Property') path.unshift(String(read(text, at.parent.getChild('PropertyName')!)));
    if (at.parent.name === 'Array') path.unshift([...childrenOf(at.parent)].filter(isValue).findIndex(({ from }) => from === at.from));
  }
  return { path, value: read(text, node), from: node.from, to: node.to };
}

/** Where the value at a path is, or null when there is none */
export function positionOf(text: string, path: Path): { from: number; to: number } | null {
  let node: SyntaxNode | undefined = [...childrenOf(jsonLanguage.parser.parse(text).topNode)].find(isValue);
  for (const step of path) {
    if (!node) return null;
    node = typeof step === 'number'
      ? node.name === 'Array' ? [...childrenOf(node)].filter(isValue)[step] : undefined
      : [...childrenOf(node)].filter((child) => child.name === 'Property' && read(text, child.getChild('PropertyName')!) === step).map((child) => [...childrenOf(child)].find(isValue)).pop();
  }
  return node ? { from: node.from, to: node.to } : null;
}

const FIELD = /^(field|path|param|parameter|property|pointer|loc|location|source|key|name)$/i;
const MESSAGE = /^(message|msg|detail|reason|description|title|error|errors)$/i;
const GROUP = /^(errors?|fields|details|violations)$/i;

/** `items[0].qty`, `/items/0/qty` and `["body", "items", 0, "qty"]` all name the same value */
const pathsIn = (named: unknown): Path[] => {
  const steps = (Array.isArray(named) ? named.map(String) : typeof named === 'string' ? named.split(/[.[\]/]+/) : [])
    .map((step) => step.replace(/^['"]|['"]$/g, '')).filter((step) => step && step !== '$' && step !== '#')
    .map((step) => (/^\d+$/.test(step) ? Number(step) : step));
  // Some servers begin with where the value came from
  return steps.length ? [steps, ...(/^(body|data|request)$/.test(String(steps[0])) ? [steps.slice(1)] : [])] : [];
};
const messageIn = (value: unknown): string =>
  typeof value === 'string' ? value : Array.isArray(value) ? value.map(messageIn).filter(Boolean).join(' ') : value && typeof value === 'object'
    ? messageIn(Object.entries(value).filter(([key]) => MESSAGE.test(key)).sort(([a], [b]) => Number(/^error/i.test(a)) - Number(/^error/i.test(b)))[0]?.[1]) : '';

/** The values in a request's body that an error response complains about */
export function complaints(body: string, response: string): { path: Path; from: number; message: string }[] {
  let answer: unknown;
  try {
    answer = JSON.parse(response);
  } catch {
    return [];
  }
  const found = new Map<number, { path: Path; from: number; message: string }>();
  const add = (named: unknown, message: string) => {
    for (const path of pathsIn(named)) {
      const place = path.length ? positionOf(body, path) : null;
      if (place && !found.has(place.from)) found.set(place.from, { path, from: place.from, message });
    }
  };
  const visit = (value: unknown, isGroup: boolean, depth: number) => {
    if (!value || typeof value !== 'object' || depth > 6) return;
    if (Array.isArray(value)) return value.slice(0, 50).forEach((item) => visit(item, isGroup, depth + 1));
    for (const [key, item] of Object.entries(value)) {
      if (FIELD.test(key)) add(item && typeof item === 'object' && !Array.isArray(item) ? (item as any).pointer : item, messageIn(value));
      // {"errors": {"email": ["is taken"]}}
      else if (isGroup) add(key, messageIn(item));
      visit(item, GROUP.test(key), depth + 1);
    }
  };
  visit(answer, false, 0);
  return [...found.values()].sort((a, b) => a.from - b.from);
}
