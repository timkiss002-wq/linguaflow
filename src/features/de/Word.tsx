import { Volume2 } from 'lucide-react';
import type { DeWord } from '@/lib/de/course';
import { bare } from '@/lib/de/course';
import { cn } from '@/lib/utils';

/** One colour per gender, everywhere on the German site. */
export const ART_COLOR = { der: 'text-blue-700 dark:text-blue-400', die: 'text-rose-700 dark:text-rose-400', das: 'text-emerald-700 dark:text-emerald-400' } as const;

export function WordText({ w, className }: { w: DeWord; className?: string }) {
  return (
    <span lang="de" className={className}>
      {w.art && <span className={cn('font-semibold', ART_COLOR[w.art])}>{w.art} </span>}
      {bare(w)}
    </span>
  );
}

export function PlayButton({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={label}>
      <Volume2 className="size-4" />
    </button>
  );
}
