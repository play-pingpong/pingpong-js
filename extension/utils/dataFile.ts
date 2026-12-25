import { VALID_NAME } from './project';

/** Values for the variables of one round. Text from CSV stays text. */
export type DataRow = Record<string, unknown>;

/** The most rounds of one run. Results stay in memory, so there has to be an end. */
export const MOST_ROUNDS = 100;

/** Splits CSV as in RFC 4180. The first line says which character is between the fields. */
function readCsv(text: string): string[][] {
  const [first] = text.split(/\r?\n/, 1);
  const separator = [',', ';', '\t'].map((mark) => ({ mark, count: first.replace(/"[^"]*"/g, '').split(mark).length })).sort((a, b) => b.count - a.count)[0].mark;
  const lines: string[][] = [];
  let line: string[] = [];
  let field = '';
  let isQuoted = false;
  const endLine = () => {
    line.push(field);
    // An empty line has no row
    if (line.some(Boolean)) lines.push(line);
    line = [];
    field = '';
  };
  for (let at = 0; at < text.length; at++) {
    const char = text[at];
    if (isQuoted) {
      if (char !== '"') field += char;
      else if (text[at + 1] === '"') field += text[++at];
      else isQuoted = false;
    } else if (char === '"' && !field) isQuoted = true;
    else if (char === separator) {
      line.push(field);
      field = '';
    } else if (char === '\n') endLine();
    else if (char !== '\r') field += char;
  }
  if (isQuoted) throw new Error('a quoted value has no end');
  endLine();
  return lines;
}

/** The rows of a CSV or JSON file. Each column is a variable. */
export function readRows(name: string, text: string): DataRow[] {
  const content = text.replace(/^\uFEFF/, '');
  let rows: DataRow[];
  if (/\.json$/i.test(name) || /^\s*\[/.test(content)) {
    rows = JSON.parse(content);
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row !== 'object' || Array.isArray(row))) throw new Error('it has to be a list of objects');
  } else {
    const [header = [], ...lines] = readCsv(content);
    const columns = header.map((column) => column.trim());
    const wrong = lines.findIndex((line) => line.length > columns.length);
    if (wrong >= 0) throw new Error(`row ${wrong + 1} has more values than there are columns`);
    rows = lines.map((line) => Object.fromEntries(columns.map((column, i) => [column, line[i] ?? ''])));
  }
  if (!rows.length) throw new Error('it has no rows');
  const bad = rows.flatMap(Object.keys).find((column) => !VALID_NAME.test(column));
  if (bad !== undefined) throw new Error(`"${bad}" can't be the name of a variable. Use letters, numbers, dots, dashes and underscores`);
  return rows;
}
