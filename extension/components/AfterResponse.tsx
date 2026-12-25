import React from 'react';
import { Plus, X } from 'lucide-react';
import type { ProjectAction } from '@pingpong-js/core';
import { useApp } from '../contexts/AppContext';
import type { RequestTab } from '../hooks/useTabs';
import { headerName, jsonPath } from '../utils/assertions';
import type { Draft } from '../utils/draft';
import { VALID_NAME, allRequests } from '../utils/project';
import AssertionsPanel, { fromJsonPath, toHeader } from './AssertionsPanel';
import { formatClock } from './bits';
import Choice from './Choice';
import { Button } from './ui/button';
import { Input } from './ui/input';

export const newAction = (name: string, expression: string): ProjectAction =>
  ({ type: 'set-variable', phase: 'after-response', selector: { expression, method: 'jsonq' }, variable: { name, scope: 'runtime' } });

/** What happens with a response: it is checked, and values from it are kept for later requests */
export default function AfterResponse({ tab, onChange }: { tab: RequestTab; onChange: (changes: Partial<Draft>) => void }) {
  const { draft, response } = tab;
  const results = response?.assertions?.filter(({ type }) => type !== 'variables');
  const passed = results?.filter((result) => result.passed).length ?? 0;
  return (
    <div className="grid gap-7">
      <section className="grid gap-3">
        <header>
          <h2 className="flex items-baseline justify-between gap-3 font-semibold">
            Checks
            {!!results?.length && <span className={passed === results.length ? 'font-normal text-success' : 'font-normal text-destructive'}>{passed} of {results.length} passed</span>}
          </h2>
          <p className="text-muted-foreground">Run after each response, and when the collection runs.</p>
        </header>
        <AssertionsPanel assertions={draft.assertions} results={results} onChange={(assertions) => onChange({ assertions })} />
      </section>
      <section className="grid gap-3">
        <header>
          <h2 className="font-semibold">Save values</h2>
          <p className="text-muted-foreground">For the requests after this one. You can also click a value in the response.</p>
        </header>
        <SavedValues tab={tab} onChange={(actions) => onChange({ actions })} />
      </section>
    </div>
  );
}

const PLACES = [{ value: 'body', label: 'Body' }, { value: 'header', label: 'Header' }, { value: 'status', label: 'Status code' }];
const placeOfExpression = (expression: string) => (/^res\.headers\b/.test(expression) ? 'header' : /^res\.(body|text)/.test(expression) ? 'body' : expression === 'res.status' ? 'status' : expression);
const START: Record<string, string> = { body: 'res.body', header: "res.headers['']", status: 'res.status' };

function SavedValues({ tab, onChange }: { tab: RequestTab; onChange: (actions: ProjectAction[]) => void }) {
  const { placeOf } = useApp();
  const { actions } = tab.draft;
  const { collection, inUse, saved } = placeOf(tab.collectionId);
  const change = (index: number, edit: (action: ProjectAction) => ProjectAction) => onChange(actions.map((action, i) => (i === index ? edit(action) : action)));
  const usersOf = (name: string) =>
    collection ? allRequests(collection).filter((request) => request.id !== tab.requestId && JSON.stringify([request.url, request.headers, request.body, request.auth, request.graphql, request.multipart]).includes(`{{${name}}}`)).map((request) => request.name as string) : [];

  return (
    <div className="grid gap-3">
      {actions.map((action, index) => {
        const { selector: { expression }, variable: { name, scope } } = action;
        const label = `Value ${index + 1}`;
        const place = placeOfExpression(expression);
        const select = (next: string) => change(index, (current) => ({ ...current, selector: { ...current.selector, expression: next } }));
        const users = usersOf(name);
        return (
          <fieldset key={index} className="relative grid gap-2 rounded-md border p-3 pr-10">
            <legend className="sr-only">{label}</legend>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-muted-foreground">Save as</span>
              <Input className="w-auto min-w-28 flex-1 font-mono text-code-variable" aria-label={`${label}: name of the variable`} placeholder="order_id" spellCheck={false} value={name} onChange={(event) => change(index, (current) => ({ ...current, variable: { ...current.variable, name: event.target.value } }))} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-muted-foreground">From</span>
              <Choice label={`${label}: where it is`} value={place} options={PLACES.some(({ value }) => value === place) ? PLACES : [...PLACES, { value: place, label: place }]} onChange={(next) => next in START && select(START[next])} />
              {place === 'body' && <Input className="w-auto min-w-24 flex-1 font-mono" aria-label={`${label}: path in the body`} placeholder="$.id" spellCheck={false} value={jsonPath(expression)} onChange={(event) => select(event.target.value ? fromJsonPath(event.target.value) : 'res.body')} />}
              {place === 'header' && <Input className="w-auto min-w-24 flex-1 font-mono" aria-label={`${label}: header name`} placeholder="location" spellCheck={false} value={headerName(expression)} onChange={(event) => select(toHeader(event.target.value))} />}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-16 text-muted-foreground">Keep in</span>
              <Choice label={`${label}: how long to keep it`} value={scope} options={[{ value: 'runtime', label: 'This session' }, { value: 'environment', label: `The environment in use` }]} onChange={(next) => change(index, (current) => ({ ...current, variable: { ...current.variable, scope: next } }))} />
            </div>
            {!!name && !VALID_NAME.test(name) && <p role="status" className="text-destructive">Names can have letters, numbers, dots, dashes and underscores.</p>}
            {VALID_NAME.test(name) && (saved[name] || !!users.length || scope === 'environment') && (
              <p className="text-xs text-muted-foreground">
                {scope === 'environment' && `Stored in ${inUse}, as a secret when it is new. `}
                {scope !== 'environment' && saved[name] && <>Last saved <span className="font-mono text-foreground">{String(typeof saved[name].value === 'object' ? JSON.stringify(saved[name].value) : saved[name].value).slice(0, 40)}</span> at {formatClock(new Date(saved[name].at).toISOString())}. </>}
                {!!users.length && `${users.slice(0, 3).join(', ')}${users.length > 3 ? ` and ${users.length - 3} more` : ''} ${users.length > 1 ? 'use' : 'uses'} it.`}
              </p>
            )}
            <Button variant="ghost" size="icon-sm" className="absolute top-3 right-1.5" title="Remove" aria-label={`Stop saving ${name || label.toLowerCase()}`} onClick={() => onChange(actions.filter((_, i) => i !== index))}><X /></Button>
          </fieldset>
        );
      })}
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => onChange([...actions, newAction('', 'res.body')])}><Plus /> Save a value</Button>
    </div>
  );
}
