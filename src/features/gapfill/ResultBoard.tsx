import { Check, X } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { STRUCTURES, type Store } from '@/lib/gapfill';
import { cn } from '@/lib/utils';

type Filter = 'all' | 'wrong' | 'right';

/**
 * Every sentence already answered, by topic (grammar structure). Right means right at the first check of the latest
 * time the sentence came up (box > 0); fixing it after a mistake does not count.
 */
export function ResultBoard({ store }: { store: Store }) {
  const [filter, setFilter] = useState<Filter>('all');
  const groups = STRUCTURES.map((st) => ({
    st,
    rows: st.items.flatMap((it) => {
      const card = store.cards[it.id];
      return card ? [{ it, right: card.box > 0 }] : [];
    }),
  })).filter((g) => g.rows.length);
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
      {groups.map(({ st, rows }) => {
        const shown = rows.filter((r) => filter === 'all' || r.right === (filter === 'right'));
        if (!shown.length) return null;
        const ok = rows.filter((r) => r.right).length;
        return (
          <details key={st.id} open className="rounded-2xl border bg-card p-4">
            <summary className="cursor-pointer font-semibold">
              {st.name}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                đúng {ok} · sai {rows.length - ok}
              </span>
            </summary>
            <ul className="mt-3 space-y-3">
              {shown.map(({ it, right: good }) => (
                <li key={it.id} className="flex items-center gap-4">
                  <div className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 shadow-[-4px_4px_0_hsl(var(--foreground)/0.12)]">
                    <p className="text-sm text-muted-foreground">{it.vi}</p>
                    <p lang="en">
                      {it.parts.map((p, i) => (
                        <Fragment key={i}>{typeof p === 'string' ? p : <b>{p.a[0]}</b>}</Fragment>
                      ))}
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
