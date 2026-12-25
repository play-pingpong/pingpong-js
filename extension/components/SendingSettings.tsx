import React from 'react';
import type { Sending, SendingAround } from '../utils/project';
import Choice from './Choice';
import { Input } from './ui/input';

const yes = (value: boolean): string => (value ? 'Yes' : 'No');

/** How long to wait and whether to follow redirects, for a request, folder or collection. What isn't set comes from what it is in. */
export default function SendingSettings({ value, around, onChange }: { value: Sending; around: SendingAround; onChange: (value: Sending) => void }) {
  const { timeout, followRedirects } = value;
  const from = (name?: string) => (name ? `from ${name}` : 'the default');
  const otherwise = `${around.timeout.value ? `${around.timeout.value / 1000} seconds` : 'as long as it takes'}, ${from(around.timeout.from)}`;
  return (
    <>
      <label className="grid max-w-md gap-1.5">
        <span className="text-muted-foreground">Stop waiting after</span>
        <span className="relative block">
          <Input
            type="number" aria-label="Stop waiting after" min={0} step="any" className="pr-20 [appearance:textfield]" placeholder={String(around.timeout.value / 1000)} value={timeout === undefined ? '' : timeout / 1000}
            onChange={({ target: { valueAsNumber } }) => onChange({ ...value, timeout: Number.isNaN(valueAsNumber) ? undefined : Math.max(0, Math.round(valueAsNumber * 1000)) })}
          />
          <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground">seconds</span>
        </span>
        <span className="text-xs text-muted-foreground">
          {timeout === undefined ? `Not set, so it is ${otherwise}.` : `${timeout ? '' : '0 waits as long as it takes. '}Empty is ${otherwise}.`}
        </span>
      </label>
      <div className="grid max-w-md gap-1.5">
        <span className="text-muted-foreground">Follow redirects</span>
        <Choice
          label="Follow redirects" className="w-full" value={followRedirects === undefined ? '' : yes(followRedirects)}
          options={[{ value: '', label: `${yes(around.followRedirects.value)}, ${from(around.followRedirects.from)}` }, { value: 'Yes', label: 'Yes' }, { value: 'No', label: 'No' }]}
          onChange={(next) => onChange({ ...value, followRedirects: next ? next === 'Yes' : undefined })}
        />
      </div>
    </>
  );
}
