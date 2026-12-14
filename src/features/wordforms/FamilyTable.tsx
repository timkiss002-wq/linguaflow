import { ChevronDown, ChevronRight, Keyboard, Search, Volume2 } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSpeech } from '@/features/audio/useSpeech';
import { PosBadge } from '@/features/vocabulary/PosBadge';
import { CheckBadge } from '@/features/vocabulary/ReviewCell';
import { cn } from '@/lib/utils';
import { FORM_POS, splitExample, type Family } from '@/lib/wordforms';
import { formsOf, headOf, nextRound, readProgress } from '@/lib/wordforms/progress';

const PAGE = 100;
type Status = 'new' | 'again' | 'done';
const STATUS: Record<Status, { label: string; className: string }> = {
  new: { label: 'Chưa ôn', className: 'bg-muted text-muted-foreground' },
  again: { label: 'Cần ôn lại', className: 'bg-destructive/10 text-destructive' },
  done: { label: 'Đã nhớ', className: 'bg-success/15 text-success' },
};

/** All word families as a sheet, laid out like the vocabulary notebook: one column per part of speech. */
export function FamilyTable({ families, onReview }: { families: Family[]; onReview: (round: Family[]) => void }) {
  const [progress] = useState(readProgress);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const speech = useSpeech('en');

  const statusOf = (f: Family): Status => (progress[f.id] ? (progress[f.id]!.correct ? 'done' : 'again') : 'new');
  const query = q.trim().toLowerCase();
  const found = families.filter((f) => !query || f.members.some((m) => m.word.toLowerCase().includes(query) || m.meaning_vi?.toLowerCase().includes(query)));
  const rows = found.filter((f) => !status || statusOf(f) === status);
  const shown = rows.slice(0, limit);
  const picked = families.filter((f) => selected.has(f.id));
  const select = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(STATUS) as Status[]).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(status === s ? null : s)}
            className={cn('rounded-full border px-3 py-1 text-xs font-medium', status === s ? 'border-primary bg-accent text-accent-foreground' : 'bg-card text-muted-foreground hover:bg-muted')}
          >
            {STATUS[s].label} · {found.filter((f) => statusOf(f) === s).length}
          </button>
        ))}
        <Button size="sm" className="ml-auto" disabled={rows.length === 0} onClick={() => onReview(picked.length ? picked : nextRound(rows, progress))}>
          <Keyboard /> {picked.length ? `Ôn ${picked.length} họ từ đã chọn` : `Ôn word family (${Math.min(10, rows.length)})`}
        </Button>
      </div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm từ hoặc nghĩa…" aria-label="Tìm họ từ" className="pl-9" />
      </div>

      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full min-w-[1000px] text-sm">
          <thead className="bg-muted/60 text-left text-xs font-medium text-muted-foreground">
            <tr>
              <th className="w-8 p-2">
                <input type="checkbox" aria-label="Chọn tất cả" checked={shown.length > 0 && shown.every((f) => selected.has(f.id))} onChange={(e) => select(shown.map((f) => f.id), e.target.checked)} />
              </th>
              <th className="w-8 p-2" />
              <th className="min-w-32 p-2">Từ gốc</th>
              <th className="min-w-44 p-2">Giải thích</th>
              {FORM_POS.map((p) => (
                <th key={p} className="min-w-32 p-2">
                  <PosBadge pos={p} />
                </th>
              ))}
              <th className="w-16 p-2 text-center">Ví dụ</th>
              <th className="w-20 p-2">Check</th>
              <th className="w-24 p-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shown.map((f) => {
              const head = headOf(f);
              const st = STATUS[statusOf(f)];
              const isOpen = open === f.id;
              return (
                <Fragment key={f.id}>
                  <tr className={cn('align-top hover:bg-muted/30', selected.has(f.id) && 'bg-accent/40')}>
                    <td className="p-2">
                      <input type="checkbox" aria-label={`Chọn ${head.word}`} checked={selected.has(f.id)} onChange={(e) => select([f.id], e.target.checked)} />
                    </td>
                    <td className="p-1">
                      <button type="button" aria-label={`Nghe ${head.word}`} onClick={() => speech.play(`wf:${f.id}`, head.word, 0.9)} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                        <Volume2 className="size-4" />
                      </button>
                    </td>
                    <td className="p-2 font-medium">{head.word}</td>
                    <td className="p-2">{head.meaning_vi}</td>
                    {FORM_POS.map((p) => (
                      <td key={p} className="p-2">
                        {formsOf(f, p).join(', ') || <span className="text-muted-foreground/50">—</span>}
                      </td>
                    ))}
                    <td className="p-2 text-center">
                      <button type="button" aria-expanded={isOpen} aria-label={`Ví dụ của ${head.word}`} onClick={() => setOpen(isOpen ? null : f.id)} className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs hover:bg-muted">
                        {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />} {f.examples.length}
                      </button>
                    </td>
                    <td className="p-2">{progress[f.id] && <CheckBadge correct={progress[f.id]!.correct} />}</td>
                    <td className="p-2">
                      <span className={cn('whitespace-nowrap rounded px-1.5 py-0.5 text-xs font-medium', st.className)}>{st.label}</span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className="bg-muted/20">
                      <td colSpan={2} />
                      <td colSpan={9} className="space-y-1 p-3">
                        {f.examples.map((e) => {
                          const s = splitExample(e.sentence);
                          return (
                            <p key={e.id}>
                              {s.before}
                              <b>{s.answer}</b>
                              {s.after}
                            </p>
                          );
                        })}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > shown.length && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => setLimit(limit + PAGE)}>
            Xem thêm ({rows.length - shown.length})
          </Button>
        </div>
      )}
    </div>
  );
}
