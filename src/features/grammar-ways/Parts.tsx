import { CheckCircle2, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Right or wrong, with the rule of the point when it was wrong. */
export function Note({ ok, children }: { ok: boolean; children: ReactNode }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div className={cn('flex gap-2 rounded-lg border p-3 text-sm', ok ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5')} role="status">
      <Icon className={cn('mt-0.5 size-4 shrink-0', ok ? 'text-success' : 'text-destructive')} aria-hidden />
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}

export const inputClass = (state?: 'right' | 'wrong') =>
  cn(
    'h-12 w-full rounded-lg border bg-background px-3 text-lg outline-none focus-visible:ring-2 focus-visible:ring-ring',
    state === 'right' && 'border-success bg-success/10',
    state === 'wrong' && 'border-destructive bg-destructive/10',
  );


/** The same order of two options every time a sentence is shown on a day. */
export const swapOf = (key: string, date: string) => [...`${key}${date}`].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % 2 === 1;
