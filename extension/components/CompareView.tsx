import React, { useMemo, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { cn } from 'cn';
import { useApp } from '../contexts/AppContext';
import type { HistoryItem } from '../hooks/useHistory';
import type { ScreenTab } from '../hooks/useTabs';
import { compareLines, hideUnchanged, type Row } from '../utils/compare';
import { shortUrl } from '../utils/draft';
import { formatJson } from '../utils/json';
import { EmptyState, Method, Screen, StatusBadge, formatSize, formatTime } from './bits';
import { useReplay } from './HistoryList';
import { languageOf } from './ResponseView';
import { Button } from './ui/button';
import { Switch } from './ui/switch';

export const linesOf = ({ response }: HistoryItem): string[] =>
  response.isBodyLeftOut ? [`Too large for the history, ${formatSize(response.size)}`]
  : response.base64 && !response.body ? [`Not text, ${formatSize(response.size)}`]
  : (languageOf(response) === 'json' ? formatJson(response.body) : response.body).split('\n');

/** Two responses next to each other, with what was removed and added */
export default function CompareView({ tab }: { tab: Extract<ScreenTab, { kind: 'compare' }> }) {
  const { history } = useApp();
  const replay = useReplay();
  const [changesOnly, setChangesOnly] = useState(false);
  // Kept, because the history lets go of its oldest requests
  const [items] = useState(() => tab.items.map((id) => history.find((item) => item.id === id)));
  const [before, after] = items;
  const rows = useMemo(() => (before && after ? compareLines(linesOf(before), linesOf(after)) : []), [before, after]);
  const shown = useMemo(() => (changesOnly ? hideUnchanged(rows) : rows), [rows, changesOnly]);
  if (!before || !after) return <EmptyState className="h-full" title="These responses are no longer in the history" />;

  const isSame = rows.every(({ kind }) => kind === 'same') && before.response.base64 === after.response.base64 && !after.response.isBodyLeftOut;
  return (
    <Screen title="Compare responses" actions={<Button variant="outline" onClick={() => void replay(after)}><RotateCw /> Replay</Button>}>
      <div className="flex min-h-full flex-col">
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <Method method={after.request.method} />
          <span className="min-w-0 truncate font-mono text-[13px]" title={after.request.url}>{shortUrl(after.request.url)}</span>
          <label className="ml-auto flex items-center gap-2"><Switch checked={changesOnly} onCheckedChange={setChangesOnly} /> Changes only</label>
        </div>
        {isSame && <p role="status" className="mx-4 mb-3 rounded-md bg-success-muted px-3 py-2 text-success">Both bodies are the same.</p>}
        <table className="w-full flex-1 table-fixed border-t font-mono text-[13px] leading-6">
          <thead className="font-sans">
            <tr>
              {[before, after].map((item, index) => (
                <th key={item.id} scope="col" className={cn('border-b p-3 text-left font-normal', index && 'border-l')}>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="sr-only">{index ? 'After' : 'Before'}</span>
                    <span>{new Date(item.timestamp).toLocaleString([], { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', second: '2-digit' })}</span>
                    <StatusBadge {...item.response} />
                    <span className="text-muted-foreground">{formatTime(item.response.time)}</span>
                    {before.environment !== after.environment && item.environment && <span className="truncate text-muted-foreground">{item.environment}</span>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => row.kind === 'hidden' ? (
              <tr key={index}><td colSpan={2} className="border-y bg-muted py-0.5 text-center font-sans text-xs text-muted-foreground">{row.count} {row.count === 1 ? 'line' : 'lines'} the same</td></tr>
            ) : (
              <tr key={index} className="align-top">
                <Line side="before" row={row} />
                <Line side="after" row={row} />
              </tr>
            ))}
            {/* Fills what is left, so the line between the two goes all the way down */}
            <tr aria-hidden><td className="h-full" /><td className="border-l" /></tr>
          </tbody>
        </table>
      </div>
    </Screen>
  );
}

function Line({ side, row }: { side: 'before' | 'after'; row: Exclude<Row, { kind: 'hidden' }> }) {
  const line = row[side];
  const isChanged = row.kind === 'changed' && line;
  return (
    <td className={cn('p-0', side === 'after' && 'border-l', isChanged && (side === 'before' ? 'bg-destructive-muted' : 'bg-success-muted'))}>
      {line && (
        <span className="flex">
          <span className="w-12 shrink-0 pr-2 text-right text-muted-foreground select-none">{line.number}</span>
          <span aria-label={isChanged ? (side === 'before' ? 'Removed' : 'Added') : undefined} className={cn('w-4 shrink-0 font-bold select-none', side === 'before' ? 'text-destructive' : 'text-success')}>{isChanged ? (side === 'before' ? '−' : '+') : ''}</span>
          <span className="min-w-0 pr-2 break-words whitespace-pre-wrap">{line.text}</span>
        </span>
      )}
    </td>
  );
}
