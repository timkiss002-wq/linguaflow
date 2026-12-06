import { ChevronDown, Keyboard, Search, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
import { localDay, MAX_PRACTICE, type HskCard } from '@/lib/hsk/plan';
import { LEVELS, levelOf, type HskLevel, type HskWord } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

/** Word list as a summary sheet: counts per status (click to filter), next review, times forgotten, typing practice of the filtered words. */
type Group = 'none' | 'learning' | 'review' | 'mastered';
type Filter = 'all' | Group | 'due';
type Sort = 'sheet' | 'lapses' | 'due';

const GROUP: Record<Group, { label: string; hint: string; className: string; chip: string }> = {
  none: { label: 'Chưa học', hint: 'chưa gặp trong phần học', className: 'bg-muted text-muted-foreground', chip: 'border-border' },
  learning: { label: 'Đang học', hint: 'mới học / vừa quên, ôn lại trong 1 ngày', className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300', chip: 'border-amber-300 dark:border-amber-500/40' },
  review: { label: 'Đang ôn', hint: 'khoảng ôn từ 1 đến dưới 21 ngày', className: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300', chip: 'border-sky-300 dark:border-sky-500/40' },
  mastered: { label: 'Thuộc', hint: 'khoảng ôn từ 21 ngày trở lên', className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300', chip: 'border-emerald-300 dark:border-emerald-500/40' },
};
const GROUPS: Group[] = ['none', 'learning', 'review', 'mastered'];

const groupOf = (c: HskCard | undefined): Group => (!c ? 'none' : c.status === 'mastered' ? 'mastered' : c.status === 'reviewing' ? 'review' : 'learning');
const SHOW = 150;

function nextReview(c: HskCard | undefined, now: Date): string {
  if (!c) return '—';
  const due = new Date(c.due_at);
  if (due <= now) return 'Đến hạn';
  const d = localDay(due);
  if (d === localDay(now)) return `Hôm nay ${due.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (d === localDay(tomorrow)) return 'Ngày mai';
  return due.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export default function ZhWordsPage() {
  const book = useHskBook();
  const cards = useHskCards();
  const [level, setLevel] = useState<HskLevel>(4);
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('sheet');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(SHOW);
  const [open, setOpen] = useState<string | null>(null);
  const speech = useSpeech('zh');
  const byId = useMemo(() => new Map((cards.data ?? []).map((c) => [c.word_id, c])), [cards.data]);

  const failed = book.error ?? cards.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch()])} />;
  if (!book.data || !cards.data) return <Skeleton className="h-96" />;

  const now = new Date();
  const inLevel = book.data.all.filter((w) => levelOf(w.id) === level);
  const counts = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  let due = 0;
  for (const w of inLevel) {
    const c = byId.get(w.id);
    counts[groupOf(c)] += 1;
    if (c && new Date(c.due_at) <= now) due += 1;
  }

  const needle = q.trim().toLowerCase();
  const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
  const list = inLevel
    .filter((w) => {
      const c = byId.get(w.id);
      if (filter === 'due' ? !(c && new Date(c.due_at) <= now) : filter !== 'all' && groupOf(c) !== filter) return false;
      return !needle || w.hz.includes(needle) || plain(w.py).includes(plain(needle)) || w.vi.toLowerCase().includes(needle);
    })
    .sort((a, b) => {
      const ca = byId.get(a.id);
      const cb = byId.get(b.id);
      if (sort === 'lapses') return (cb?.lapses ?? -1) - (ca?.lapses ?? -1) || a.id.localeCompare(b.id);
      if (sort === 'due') return (ca?.due_at ?? '9').localeCompare(cb?.due_at ?? '9') || a.id.localeCompare(b.id);
      return a.id.localeCompare(b.id);
    });
  const practiceIds = list.slice(0, MAX_PRACTICE).map((w) => w.id);
  const say = (t: string) => void speech.play(`w:${t}`, t, 0.85);
  const pick = (f: Filter) => {
    setFilter(filter === f ? 'all' : f);
    setLimit(SHOW);
  };

  return (
    <>
      <PageHeader title="Từ vựng HSK" description="Bảng tổng hợp toàn bộ từ trong sheet của bạn. Bấm ô trạng thái để lọc, rồi luyện gõ đúng những từ đang lọc." />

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
        {level !== 4 && <p className="text-xs text-muted-foreground">HSK{level}: chưa có câu ví dụ — từ được luyện bước 1–3.</p>}
      </div>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5" data-testid="zh-word-summary">
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => pick(g)}
            aria-pressed={filter === g}
            className={cn('rounded-xl border-2 bg-card p-4 text-left transition hover:shadow-sm', filter === g ? cn(GROUP[g].chip, 'ring-2 ring-primary/30') : 'border-transparent')}
            title={GROUP[g].hint}
          >
            <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', GROUP[g].className)}>{GROUP[g].label}</span>
            <span className="mt-2 block text-3xl font-bold tabular-nums">{counts[g]}</span>
            <span className="block text-xs text-muted-foreground">{Math.round((counts[g] / Math.max(1, inLevel.length)) * 100)}% của HSK{level}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => pick('due')}
          aria-pressed={filter === 'due'}
          className={cn('rounded-xl border-2 bg-card p-4 text-left transition hover:shadow-sm', filter === 'due' ? 'border-rose-300 ring-2 ring-primary/30 dark:border-rose-500/40' : 'border-transparent')}
          title="Từ đến lịch ôn (ôn ở trang Hôm nay)"
        >
          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-medium text-rose-800 dark:bg-rose-500/15 dark:text-rose-300">Đến hạn ôn</span>
          <span className="mt-2 block text-3xl font-bold tabular-nums">{due}</span>
          <span className="block text-xs text-muted-foreground">ôn ở trang Hôm nay</span>
        </button>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm chữ Hán, pinyin, nghĩa…" className="pl-9" aria-label="Tìm từ" />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Sắp xếp
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-md border bg-background px-2 py-1.5 text-foreground">
            <option value="sheet">Thứ tự trong sheet</option>
            <option value="lapses">Quên nhiều nhất</option>
            <option value="due">Ngày ôn gần nhất</option>
          </select>
        </label>
        <span className="text-sm text-muted-foreground">
          {list.length} từ{filter !== 'all' && ` · ${filter === 'due' ? 'đến hạn ôn' : GROUP[filter].label.toLowerCase()}`}
        </span>
        <div className="ml-auto">
          {practiceIds.length > 0 ? (
            <Button asChild>
              <Link to={`/zh/hoc/luyen?ids=${practiceIds.join(',')}`}>
                <Keyboard /> Luyện gõ {practiceIds.length} từ{list.length > MAX_PRACTICE ? ' đầu' : ''}
              </Link>
            </Button>
          ) : (
            <Button disabled>
              <Keyboard /> Luyện gõ
            </Button>
          )}
        </div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">Luyện gõ ở đây là luyện thêm (5 bước, 10 từ một lượt) — không làm thay đổi lịch ôn.</p>

      <Card className="overflow-hidden p-0">
        <div className="grid grid-cols-[3rem_7rem_8rem_1fr_6rem_6.5rem_3.5rem_1.5rem] items-center gap-3 border-b bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <span className="text-right">#</span>
          <span>Chữ Hán</span>
          <span>Pinyin</span>
          <span>Nghĩa</span>
          <span>Trạng thái</span>
          <span>Ôn tiếp</span>
          <span className="text-right">Quên</span>
          <span />
        </div>
        <div className="divide-y">
          {list.slice(0, limit).map((w) => (
            <Row key={w.id} w={w} card={byId.get(w.id)} now={now} open={open === w.id} onToggle={() => setOpen(open === w.id ? null : w.id)} onSay={say} />
          ))}
        </div>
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

function Row({ w, card, now, open, onToggle, onSay }: { w: HskWord; card: HskCard | undefined; now: Date; open: boolean; onToggle: () => void; onSay: (t: string) => void }) {
  const g = GROUP[groupOf(card)];
  const next = nextReview(card, now);
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className="grid w-full grid-cols-[3rem_7rem_8rem_1fr_6rem_6.5rem_3.5rem_1.5rem] items-center gap-3 px-4 py-2 text-left hover:bg-muted/50">
        <span className="text-right text-xs tabular-nums text-muted-foreground">{Number(w.id.slice(3))}</span>
        <span className="truncate text-2xl" lang="zh">
          {w.hz}
        </span>
        <span className="truncate text-sm text-muted-foreground">{w.py}</span>
        <span className="truncate text-sm">{w.vi}</span>
        <span>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', g.className)}>{g.label}</span>
        </span>
        <span className={cn('text-sm tabular-nums', next === 'Đến hạn' ? 'font-medium text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>{next}</span>
        <span className={cn('text-right text-sm tabular-nums', card && card.lapses > 0 ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-muted-foreground')}>{card ? card.lapses : '—'}</span>
        <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 bg-muted/30 px-4 py-3 pl-[4.75rem] text-sm">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => onSay(w.hz)}>
              <Volume2 /> Nghe
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to={`/zh/hoc/luyen?ids=${w.id}`}>
                <Keyboard /> Luyện gõ từ này
              </Link>
            </Button>
            {card && (
              <span className="text-muted-foreground">
                Học từ {new Date(card.learned_on).toLocaleDateString('vi-VN')} · đã ôn {card.repetitions} lần liền đúng · khoảng ôn {card.interval_days < 1 ? '< 1 ngày' : `${Math.round(card.interval_days)} ngày`}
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
