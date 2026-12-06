import { ChevronDown, Search, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useSpeech } from '@/features/audio/useSpeech';
import { Annotated } from '@/features/hsk/Annotated';
import { useHskBook, useHskCards } from '@/features/hsk/api';
import { toPinyin } from '@/lib/chinese/pinyin';
import type { HskCard } from '@/lib/hsk/plan';
import { LEVELS, levelOf, type HskLevel, type HskWord } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

const STATUS: Record<'none' | HskCard['status'], { label: string; className: string }> = {
  none: { label: 'Chưa học', className: 'bg-muted text-muted-foreground' },
  new: { label: 'Mới', className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300' },
  learning: { label: 'Đang học', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  reviewing: { label: 'Đang ôn', className: 'bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300' },
  mastered: { label: 'Thuộc', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
};

const SHOW = 120;

export default function ZhWordsPage() {
  const book = useHskBook();
  const cards = useHskCards();
  const [level, setLevel] = useState<HskLevel>(4);
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(SHOW);
  const [open, setOpen] = useState<string | null>(null);
  const speech = useSpeech('zh');
  const byId = useMemo(() => new Map((cards.data ?? []).map((c) => [c.word_id, c])), [cards.data]);

  const failed = book.error ?? cards.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch()])} />;
  if (!book.data || !cards.data) return <Skeleton className="h-96" />;

  const needle = q.trim().toLowerCase();
  const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
  const list = book.data.all.filter(
    (w) => levelOf(w.id) === level && (!needle || w.hz.includes(needle) || plain(w.py).includes(plain(needle)) || w.vi.toLowerCase().includes(needle)),
  );
  const say = (t: string) => void speech.play(`w:${t}`, t, 0.85);

  return (
    <>
      <PageHeader title="Từ vựng HSK" description="Toàn bộ từ trong sheet của bạn, theo đúng thứ tự học. Bấm một từ để xem câu ví dụ." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1" role="tablist">
          {LEVELS.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={level === l}
              onClick={() => {
                setLevel(l);
                setLimit(SHOW);
              }}
              className={cn('rounded-md px-3 py-1.5 text-sm font-medium', level === l ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}
            >
              HSK{l} <span className="text-xs text-muted-foreground">{book.data!.count[l]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm chữ Hán, pinyin, nghĩa…" className="pl-9" aria-label="Tìm từ" />
        </div>
        {level !== 4 && <p className="text-xs text-muted-foreground">HSK{level}: chưa có câu ví dụ — từ được luyện cấp 1–2 trước.</p>}
      </div>
      <Card className="divide-y p-0">
        {list.slice(0, limit).map((w) => (
          <Row key={w.id} w={w} card={byId.get(w.id)} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} onSay={say} />
        ))}
        {list.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">Không có từ nào khớp.</p>}
      </Card>
      {list.length > limit && (
        <div className="mt-4 text-center">
          <Button variant="outline" onClick={() => setLimit(limit + SHOW * 2)}>
            Xem thêm ({list.length - limit} từ)
          </Button>
        </div>
      )}
    </>
  );
}

function Row({ w, card, open, onToggle, onSay }: { w: HskWord; card: HskCard | undefined; open: boolean; onToggle: () => void; onSay: (t: string) => void }) {
  const st = STATUS[card?.status ?? 'none'];
  const n = Number(w.id.slice(3));
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-4 px-4 py-2.5 text-left hover:bg-muted/50">
        <span className="w-10 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{n}</span>
        <span className="w-28 shrink-0 text-2xl" lang="zh">
          {w.hz}
        </span>
        <span className="w-32 shrink-0 text-sm text-muted-foreground">{w.py}</span>
        <span className="min-w-0 flex-1 truncate text-sm">{w.vi}</span>
        <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', st.className)}>{st.label}</span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 bg-muted/30 px-4 py-3 pl-[4.5rem] text-sm">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onSay(w.hz)}>
              <Volume2 /> Nghe
            </Button>
            {card && (
              <span className="text-muted-foreground">
                Ôn lần tới: {new Date(card.due_at).toLocaleDateString('vi-VN')} · quên {card.lapses} lần
              </span>
            )}
          </div>
          {w.ex.length === 0 && <p className="text-muted-foreground">Chưa có câu ví dụ.</p>}
          {w.ex.map((e) => (
            <div key={e.zh} className="space-y-0.5">
              <p className="text-lg" lang="zh">
                <Annotated text={e.zh} notes={e.notes} />
                <button type="button" className="ml-1 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => onSay(e.zh)} aria-label="Nghe câu">
                  <Volume2 className="size-4" />
                </button>
              </p>
              <p className="text-muted-foreground">{toPinyin(e.zh)}</p>
              <p>{e.vi}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
