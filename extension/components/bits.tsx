import React from 'react';
import { Search } from 'lucide-react';
import { cn } from 'cn';
import type { ResponseData } from '../utils/draft';
import { Input } from './ui/input';

const METHOD_COLORS: Record<string, string> = {
  GET: 'text-method-get',
  POST: 'text-method-post',
  PUT: 'text-method-put',
  PATCH: 'text-method-patch',
  DELETE: 'text-method-delete',
};

/** Each method always has its own colour, whatever the response was */
export const Method = ({ method, className }: { method: string; className?: string }) => (
  <span className={cn('font-mono text-xs font-bold', METHOD_COLORS[method] ?? 'text-muted-foreground', className)}>
    {method === 'DELETE' ? 'DEL' : method === 'OPTIONS' ? 'OPT' : method}
  </span>
);

export const statusTone = (status: number): 'success' | 'warning' | 'destructive' =>
  status >= 200 && status < 300 ? 'success' : status >= 300 && status < 400 ? 'warning' : 'destructive';

export const TONES = {
  success: 'bg-success-muted text-success',
  warning: 'bg-warning-muted text-warning',
  destructive: 'bg-destructive-muted text-destructive',
};

export const StatusBadge = ({ status, statusText, error }: Pick<ResponseData, 'status' | 'statusText' | 'error'>) => (
  <span className={cn('truncate rounded-sm px-2 py-0.5 text-xs font-semibold', TONES[statusTone(status)])}>
    {error ? error.title : `${status} ${statusText}`.trim()}
  </span>
);

export const SearchField = ({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) => (
  <div className="relative min-w-0 flex-1">
    <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
    <Input type="search" className="pl-8" aria-label={label} placeholder={label} value={value} onChange={(event) => onChange(event.target.value)} />
  </div>
);

export const Keys = ({ children }: { children: React.ReactNode }) => <kbd className="rounded-sm border bg-muted px-1.5 py-0.5 font-sans text-xs text-muted-foreground">{children}</kbd>;

export const Count = ({ children }: { children: React.ReactNode }) => (
  <span className="min-w-5 rounded-sm bg-secondary px-1.5 text-center text-xs leading-5 text-secondary-foreground">{children}</span>
);

export const formatSize = (bytes: number): string =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;
export const formatTime = (ms: number): string => (ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`);
export const formatClock = (timestamp: string, withSeconds = false): string => new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', ...(withSeconds && { second: '2-digit' }) });

/** The day in words, for a list of what happened */
export function dayOf(timestamp: string): string {
  const date = new Date(timestamp);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === new Date().toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', ...(date.getFullYear() !== yesterday.getFullYear() && { year: 'numeric' }) });
}

export const EmptyState = ({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) => (
  <div className={cn('flex flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground', className)}>
    <p className="font-medium text-foreground">{title}</p>
    {children}
  </div>
);

/** A screen that isn't a request: a title, what can be done here, and the content */
export const Screen = ({ title, actions, children }: { title: string; actions?: React.ReactNode; children: React.ReactNode }) => (
  <div className="flex h-full flex-col">
    <header className="flex min-h-14 flex-wrap items-center gap-2 border-b px-4 py-2">
      <h1 className="mr-auto truncate text-lg font-semibold">{title}</h1>
      {actions}
    </header>
    <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
  </div>
);

export function download(name: string, content: BlobPart, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

export const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));

/** Asks for one or more files of any type. Nothing happens when none is chosen. */
export function pickFiles(use: (files: File[]) => void, multiple = false): void {
  const input = Object.assign(document.createElement('input'), { type: 'file', multiple });
  input.onchange = () => input.files?.length && use([...input.files]);
  input.click();
}

/** Asks for a file. Nothing happens when none is chosen. */
export function pickFile(accept: string, use: (file: File) => Promise<void>): void {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept });
  input.onchange = () => input.files?.[0] && void use(input.files[0]);
  input.click();
}
