import React from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { cn } from 'cn';
import type { Field } from '../utils/draft';
import { Checkbox } from './ui/checkbox';

type Row = Field & { isSecret?: boolean };

interface FieldTableProps {
  /** What the rows are, such as "Header" */
  label: string;
  fields: Row[];
  onChange: (fields: Row[]) => void;
  /** Rows can be marked secret, which hides their value and keeps it out of exported files */
  canBeSecret?: boolean;
  keyLabel?: string;
}

export const cell = 'h-9 w-full min-w-0 bg-transparent px-3 font-mono text-[13px] outline-none placeholder:font-sans placeholder:text-muted-foreground focus:bg-accent/60 focus:shadow-[inset_0_0_0_1px_var(--ring)]';

/** Names and values that can be switched on and off. Typing in the last row adds one. */
export default function FieldTable({ label, fields, onChange, canBeSecret, keyLabel = 'Key' }: FieldTableProps) {
  const change = (index: number, changes: Partial<Row>) =>
    onChange(index < fields.length
      ? fields.map((field, i) => (i === index ? { ...field, ...changes } : field))
      : [...fields, { name: '', value: '', enabled: true, ...changes }]);

  return (
    <table className="w-full table-fixed border-separate border-spacing-0 overflow-hidden rounded-md border text-left [&_td]:border-t [&_td+td]:border-l [&_th+th]:border-l">
      <thead>
        <tr className="text-muted-foreground">
          <th className="w-10"><span className="sr-only">On</span></th>
          <th className="w-[38%] px-3 py-2 font-normal">{keyLabel}</th>
          <th className="px-3 py-2 font-normal">Value</th>
        </tr>
      </thead>
      <tbody>
        {[...fields, null].map((field, index) => {
          const name = `${label} ${index + 1}`;
          return (
            <tr key={index} className={cn('group', field && !field.enabled && 'text-muted-foreground')}>
              <td className="text-center align-middle">
                {field && <Checkbox className="mx-auto" aria-label={`Use ${field.name || name}`} checked={field.enabled} onCheckedChange={(enabled) => change(index, { enabled })} />}
              </td>
              <td className="p-0">
                <input className={cell} aria-label={`${name} name`} placeholder={field ? undefined : keyLabel} value={field?.name ?? ''} spellCheck={false} onChange={(event) => change(index, { name: event.target.value })} />
              </td>
              <td className="p-0">
                <div className="flex items-center">
                  <input
                    className={cell}
                    type={field?.isSecret ? 'password' : 'text'}
                    autoComplete="off"
                    aria-label={`${name} value`}
                    placeholder={field ? undefined : 'Value'}
                    value={field?.value ?? ''}
                    spellCheck={false}
                    onChange={(event) => change(index, { value: event.target.value })}
                  />
                  {field && canBeSecret && (
                    <RowButton label={field.isSecret ? `Show ${field.name}, it isn't secret` : `Make ${field.name} secret`} isShown={field.isSecret} onClick={() => change(index, { isSecret: !field.isSecret })}>
                      {field.isSecret ? <EyeOff /> : <Eye />}
                    </RowButton>
                  )}
                  {field && (
                    <RowButton label={`Remove ${field.name || name}`} onClick={() => onChange(fields.filter((_, i) => i !== index))}>
                      <X />
                    </RowButton>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export const RowButton = ({ label, isShown, onClick, children }: { label: string; isShown?: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    onClick={onClick}
    className={cn('mr-1.5 shrink-0 rounded-sm p-1 text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5', !isShown && 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100')}
  >
    {children}
  </button>
);
