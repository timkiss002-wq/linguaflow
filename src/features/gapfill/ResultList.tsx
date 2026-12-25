import { Check, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'wrong' | 'right';

export interface ResultGroup {
  id: string;
  name: ReactNode;
  rows: { id: string; vi: string; text: ReactNode; right: boolean }[];
}

/** Sentences already answered, by group, with "Tất cả / Còn sai / Đúng" (the English and the Chinese gap-fill). */
export function ResultList({ groups, lang, textClass }: { groups: ResultGroup[]; lang: string; textClass?: string }) {
  const [filter, setFilter] = useState<Filter>('all');
  const all = groups.flatMap((g) => g.rows);
  const right = all.filter((r) => r.right).length;
  const count: Record<Filter, number> = { all: all.length, wrong: all.length - right, right };

  if (!all.length) return <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">Chưa có câu nào. Làm bài hôm nay rồi kết quả sẽ hiện ở đây.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc kết quả">
        {(
          [
            ['all', 'Tất cả'],
            ['wrong', 'Còn sai'],
            ['right', 'Đúng'],
          ] as const
        ).map(([id, label]) => (
          <Button key={id} size="sm" variant={filter === id ? 'default' : 'outline'} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label} ({count[id]})
          </Button>
        ))}
      </div>
      {groups.map(({ id: group, name, rows }) => {
        const shown = rows.filter((r) => filter === 'all' || r.right === (filter === 'right'));
        if (!shown.length) return null;
        const ok = rows.filter((r) => r.right).length;
        return (
          <details key={group} open className="rounded-2xl border bg-card p-4">
            <summary className="cursor-pointer font-semibold">
              {name}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                đúng {ok} · sai {rows.length - ok}
              </span>
            </summary>
            <ul className="mt-3 space-y-3">
              {shown.map(({ id, vi, text, right: good }) => (
                <li key={id} className="flex items-center gap-4">
                  <div className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 shadow-[-4px_4px_0_hsl(var(--foreground)/0.12)]">
                    <p className="text-sm text-muted-foreground">{vi}</p>
                    <p lang={lang} className={textClass}>
                      {text}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'flex w-24 shrink-0 items-center justify-center gap-1 rounded-full border px-3 py-1.5 text-sm font-semibold',
                      good ? 'border-success/40 bg-success/10 text-success' : 'border-destructive/40 bg-destructive/10 text-destructive',
                    )}
                  >
                    {good ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                    {good ? 'Đúng' : 'Sai'}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        );
      })}
    </div>
  );
}
