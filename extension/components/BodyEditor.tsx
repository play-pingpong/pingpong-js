import React, { useMemo, useState } from 'react';
import { Braces, File as FileIcon, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { cn } from 'cn';
import type { RequestTab } from '../hooks/useTabs';
import { withBodyType, type BodyType, type Draft, type Part } from '../utils/draft';
import { chooseFile, isChosen } from '../utils/files';
import { formatJson } from '../utils/json';
import { complaints } from '../utils/jsonTree';
import { messageOf, pickFiles } from './bits';
import Choice from './Choice';
import CodeEditor from './CodeEditor';
import { complaintMarks } from './editorExtensions';
import FieldTable, { RowButton, cell } from './FieldTable';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';

const BODY_TYPES: { value: BodyType; label: string }[] = [
  { value: 'none', label: 'No body' },
  { value: 'json', label: 'JSON' },
  { value: 'graphql', label: 'GraphQL' },
  { value: 'form', label: 'Form' },
  { value: 'multipart', label: 'Form with files' },
  { value: 'text', label: 'Text' },
  { value: 'xml', label: 'XML' },
];

export default function BodyEditor({ tab, onChange, isNarrow }: { tab: RequestTab; onChange: (changes: Partial<Draft>) => void; isNarrow?: boolean }) {
  const { draft, response } = tab;
  const { method, bodyType, body, form, graphql } = draft;
  const format = (text: string, change: (text: string) => void) => {
    try {
      change(formatJson(text));
    } catch (error) {
      toast.error(`This isn't valid JSON: ${messageOf(error)}`);
    }
  };
  // Lines that the server's answer names, such as "items[0].qty"
  const marked = useMemo(() => (bodyType === 'json' && response && response.status >= 400 && response.status < 500 ? complaints(body, response.body) : []), [bodyType, body, response]);
  const marks = useMemo(() => (marked.length ? [complaintMarks(marked)] : []), [JSON.stringify(marked)]);

  return (
    <>
      <div className="flex min-h-12 shrink-0 items-center gap-2 px-4 py-2">
        <Choice label="Type of body" value={bodyType} options={BODY_TYPES} onChange={(type) => onChange(withBodyType(draft, type))} />
        {bodyType === 'json' && <Button variant="ghost" className="ml-auto" onClick={() => format(body, (text) => onChange({ body: text }))}><Braces /> Format</Button>}
      </div>
      {['GET', 'HEAD'].includes(method) && bodyType !== 'none' && <p className="px-4 pb-2 text-warning">{bodyType === 'graphql' ? `GraphQL can't be sent with ${method}. Use POST.` : `${method} requests are sent without a body.`}</p>}
      {bodyType === 'form' && <div className="overflow-y-auto p-4 pt-0"><FieldTable label="Field" fields={form} onChange={(fields) => onChange({ form: fields })} /></div>}
      {bodyType === 'multipart' && <div className="overflow-y-auto p-4 pt-0"><Parts owner={tab.requestId ?? tab.id} parts={draft.parts} onChange={(parts) => onChange({ parts })} /></div>}
      {(bodyType === 'json' || bodyType === 'text' || bodyType === 'xml') && (
        <div className={cn('min-h-0 border-t', isNarrow ? 'h-52' : 'flex-1')}>
          <CodeEditor key={bodyType} label="Body" className="h-full" language={bodyType} value={body} extensions={marks} onChange={(text) => onChange({ body: text })} />
        </div>
      )}
      {bodyType === 'graphql' && (
        <>
          <div className={cn('min-h-0 border-t', isNarrow ? 'h-44' : 'flex-[2]')}>
            <CodeEditor label="GraphQL query" className="h-full" language="graphql" placeholder={'query Order($id: ID!) {\n  order(id: $id) { status }\n}'} value={graphql.query} onChange={(query) => onChange({ graphql: { ...graphql, query } })} />
          </div>
          <div className="flex h-10 shrink-0 items-center border-t px-4">
            <h2 className="mr-auto font-semibold">Variables</h2>
            <Button variant="ghost" size="sm" disabled={!graphql.variables.trim()} onClick={() => format(graphql.variables, (variables) => onChange({ graphql: { ...graphql, variables } }))}><Braces /> Format</Button>
          </div>
          <div className={cn('min-h-0 border-t', isNarrow ? 'h-28' : 'flex-1')}>
            <CodeEditor label="GraphQL variables" className="h-full" language="json" placeholder={'{ "id": "{{order_id}}" }'} value={graphql.variables} onChange={(variables) => onChange({ graphql: { ...graphql, variables } })} />
          </div>
        </>
      )}
    </>
  );
}

const PART_TYPES = [{ value: 'text', label: 'Text' }, { value: 'file', label: 'File' }] as const;

/** Fields of a form that can be files. A file is chosen here and stays where it is. */
function Parts({ owner, parts, onChange }: { owner: string; parts: Part[]; onChange: (parts: Part[]) => void }) {
  const [isOver, setIsOver] = useState(false);
  const change = (index: number, changes: Partial<Part>) =>
    onChange(index < parts.length ? parts.map((part, i) => (i === index ? { ...part, ...changes } : part)) : [...parts, { name: '', value: '', type: 'text', enabled: true, ...changes }]);

  /** Files are told apart by name, so one request can't have two that share it */
  const take = (file: File, current: Part[]): string | null => {
    // An imported project names a file with its folder. Choosing that file keeps the path.
    const path = current.find(({ type, value }) => type === 'file' && value.split('/').pop() === file.name)?.value ?? file.name;
    chooseFile(owner, path, file);
    return path;
  };
  const choose = (index: number) => pickFiles((files) => {
    const [first, ...others] = files;
    const isTaken = parts.some(({ type, value }, i) => i !== index && type === 'file' && value === first.name);
    if (isTaken) return void toast.error(`This form already has a file called ${first.name}`);
    const value = parts[index].value.split('/').pop() === first.name ? take(first, [parts[index]])! : take(first, [])!;
    addFiles(others, parts.map((part, i) => (i === index ? { ...part, value } : part)));
  });
  const addFiles = (files: File[], to = parts) => {
    const next = [...to];
    for (const file of files) {
      const value = take(file, next)!;
      if (!next.some((part) => part.type === 'file' && part.value === value)) next.push({ name: [...next].reverse().find(({ type, name }) => type === 'file' && name)?.name ?? 'file', value, type: 'file', enabled: true });
    }
    onChange(next);
  };

  return (
    <div
      className="grid gap-3"
      onDragOver={(event) => { event.preventDefault(); setIsOver(true); }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(event) => { event.preventDefault(); setIsOver(false); addFiles([...event.dataTransfer.files]); }}
    >
      <table className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-md border text-left [&_td]:border-t [&_td+td]:border-l [&_th+th]:border-l">
        <thead>
          <tr className="text-muted-foreground">
            <th className="w-10"><span className="sr-only">On</span></th>
            <th className="w-[28%] px-3 py-2 font-normal">Name</th>
            <th className="w-20 px-3 py-2 font-normal">Type</th>
            <th className="px-3 py-2 font-normal">Value</th>
          </tr>
        </thead>
        <tbody>
          {[...parts, null].map((part, index) => {
            const label = `Field ${index + 1}`;
            const isMissing = part?.type === 'file' && !!part.value && !isChosen(owner, part.value);
            return (
              <tr key={index} className={cn('group', part && !part.enabled && 'text-muted-foreground')}>
                <td className="text-center align-middle">{part && <Checkbox className="mx-auto" aria-label={`Use ${part.name || label}`} checked={part.enabled} onCheckedChange={(enabled) => change(index, { enabled })} />}</td>
                <td className="p-0"><input className={cell} aria-label={`${label} name`} placeholder={part ? undefined : 'Name'} value={part?.name ?? ''} spellCheck={false} onChange={(event) => change(index, { name: event.target.value })} /></td>
                <td className="p-0">{part && <Choice label={`${label} type`} className="h-9 w-full rounded-none border-0 px-3 dark:bg-transparent" value={part.type} options={PART_TYPES} onChange={(type) => change(index, { type, value: '' })} />}</td>
                <td className="p-0">
                  <div className="flex items-center">
                    {part?.type === 'file' ? (
                      <button type="button" className={cn(cell, 'flex items-center gap-2 text-left font-sans')} aria-label={part.value ? `${part.value}. Choose another file` : `Choose a file for ${part.name || label}`} onClick={() => choose(index)}>
                        <FileIcon className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">{part.value.split('/').pop() || <span className="text-muted-foreground">Choose a file</span>}</span>
                        {isMissing && <span className="shrink-0 text-warning">Choose it again</span>}
                      </button>
                    ) : (
                      <input className={cell} aria-label={`${label} value`} placeholder={part ? undefined : 'Value'} value={part?.value ?? ''} spellCheck={false} onChange={(event) => change(index, { value: event.target.value })} />
                    )}
                    {part && <RowButton label={`Remove ${part.name || label}`} onClick={() => onChange(parts.filter((_, i) => i !== index))}><X /></RowButton>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button type="button" className={cn('flex h-16 items-center justify-center gap-2 rounded-md border border-dashed border-muted-foreground outline-none hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring', isOver && 'border-brand bg-accent')} onClick={() => pickFiles((files) => addFiles(files), true)}>
        <Upload className="size-4 text-muted-foreground" /> Drop files here, or choose them
      </button>
      <p className="text-xs text-muted-foreground">PingPong keeps the names of your files, not their content. Choose them again after you close it.</p>
    </div>
  );
}
