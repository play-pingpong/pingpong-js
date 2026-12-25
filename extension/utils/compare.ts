type Line = { number: number; text: string };
/** Two lines next to each other. A line that is only on one side has nothing on the other. */
export type Row = { kind: 'same' | 'changed'; before?: Line; after?: Line } | { kind: 'hidden'; count: number };

// shortcut: past this many differing lines each side is shown as one block, use Myers' algorithm if people compare larger ones
const LIMIT = 4_000_000;

/** Lines two texts up by the longest sequence of lines they share */
export function compareLines(before: string[], after: string[]): Row[] {
  let start = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  let end = 0;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end++;

  const rows: Row[] = [];
  const same = (i: number, j: number) => rows.push({ kind: 'same', before: { number: i + 1, text: before[i] }, after: { number: j + 1, text: after[j] } });
  let removed: Line[] = [];
  let added: Line[] = [];
  const flush = () => {
    for (let k = 0; k < Math.max(removed.length, added.length); k++) rows.push({ kind: 'changed', before: removed[k], after: added[k] });
    removed = [];
    added = [];
  };

  for (let i = 0; i < start; i++) same(i, i);

  const height = before.length - start - end;
  const width = after.length - start - end;
  const canAlign = height * width <= LIMIT;
  // shared[i][j]: how many lines the rest of both texts share, from these lines on
  const shared = canAlign ? Array.from({ length: height + 1 }, () => new Uint32Array(width + 1)) : [];
  if (canAlign) {
    for (let i = height - 1; i >= 0; i--) {
      for (let j = width - 1; j >= 0; j--) {
        shared[i][j] = before[start + i] === after[start + j] ? shared[i + 1][j + 1] + 1 : Math.max(shared[i + 1][j], shared[i][j + 1]);
      }
    }
  }
  let i = 0;
  let j = 0;
  while (i < height || j < width) {
    if (canAlign && i < height && j < width && before[start + i] === after[start + j]) {
      flush();
      same(start + i++, start + j++);
    } else if (i < height && (j >= width || !canAlign || shared[i + 1][j] >= shared[i][j + 1])) {
      removed.push({ number: start + i + 1, text: before[start + i++] });
    } else {
      added.push({ number: start + j + 1, text: after[start + j++] });
    }
  }
  flush();

  for (let k = end; k > 0; k--) same(before.length - k, after.length - k);
  return rows;
}

/** Leaves out long stretches without changes, except for `around` lines next to each change */
export function hideUnchanged(rows: Row[], around = 2): Row[] {
  const isNear = rows.map((_, index) => rows.slice(Math.max(0, index - around), index + around + 1).some(({ kind }) => kind === 'changed'));
  return rows.reduce<Row[]>((kept, row, index) => {
    const last = kept[kept.length - 1];
    if (isNear[index]) kept.push(row);
    else if (last?.kind === 'hidden') last.count++;
    else kept.push({ kind: 'hidden', count: 1 });
    return kept;
  }, []);
}
