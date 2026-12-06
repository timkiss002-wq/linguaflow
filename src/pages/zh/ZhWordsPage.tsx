import { ChevronDown, ChevronRight, Eye, EyeOff, Keyboard, Plus, Search, Volume2 } from 'lucide-react';
import { Fragment, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useSpeech } from '@/features/audio/useSpeech';
import { Annotated } from '@/features/hsk/Annotated';
import { useHskBook, useHskCards, useHskReviewInputs, useHskSettings, useSaveReviewInput, useUpdateHskSettings, type HskReviewInput } from '@/features/hsk/api';
import { MAX_PICKED, RECALL_TARGET, retention } from '@/lib/hsk/typing';
import { CheckBadge } from '@/features/vocabulary/ReviewCell';
import { StatusBadge, TypingDots } from '@/features/vocabulary/TypingDots';
import { toPinyin } from '@/lib/chinese/pinyin';
import { toUserMessage } from '@/lib/errors';
import { localDay, nextNewInLevel, today, type HskCard } from '@/lib/hsk/plan';
import { normalizeHan } from '@/lib/hsk/session';
import { LEVELS, levelOf, type HskLevel, type HskWord } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

/**
 * The HSK word list laid out like the English "Sổ từ". It only holds the words already started (learnt or in review);
 * "Thêm 20 từ" opens the next 20 words of that level for learning, and once learnt they appear here. a sheet with status chips and counts, an "Ôn từ vựng"
 * column to type each word from memory with Check TRUE / FALSE, hide-the-word mode, ticks to pick words, and
 * "Luyện gõ từ" (15 a round, typing level dots) and practice of the picked words. Plus next review and times forgotten.
 */
type Status = 'none' | 'learning' | 'reviewing' | 'mastered';
const ADD = 20;
const STATUSES: { value: Status | 'due'; label: string }[] = [
  { value: 'learning', label: 'Learning' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'mastered', label: 'Mastered' },
  { value: 'due', label: 'Đến hạn ôn' },
];
type Sort = 'sheet' | 'lapses' | 'due';
const SHOW = 150;

const statusOf = (c: HskCard | undefined): Status => (!c ? 'none' : c.status === 'mastered' ? 'mastered' : c.status === 'reviewing' ? 'reviewing' : 'learning');
const isDue = (c: HskCard | undefined, now: Date) => Boolean(c && new Date(c.due_at) <= now);

function nextReview(c: HskCard | undefined, now: Date): string {
  if (!c) return '—';
  const due = new Date(c.due_at);
  if (due <= now) return 'Đến hạn';
  if (localDay(due) === localDay(now)) return `Hôm nay ${due.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (localDay(due) === localDay(tomorrow)) return 'Ngày mai';
  return due.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

export default function ZhWordsPage() {
  const book = useHskBook();
  const cards = useHskCards();
  const inputs = useHskReviewInputs();
  const settings = useHskSettings();
  const updateSettings = useUpdateHskSettings();
  const navigate = useNavigate();
  const [level, setLevel] = useState<HskLevel>(4);
  const [status, setStatus] = useState<Status | 'due' | null>(null);
  const [check, setCheck] = useState<'true' | 'false' | null>(null);
  const [sort, setSort] = useState<Sort>('sheet');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(SHOW);
  const [open, setOpen] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [hideWords, setHideWords] = useState(false);
  const [peek, setPeek] = useState<string | null>(null);
  const speech = useSpeech('zh');
  const byId = useMemo(() => new Map((cards.data ?? []).map((c) => [c.word_id, c])), [cards.data]);
  const inputById = useMemo(() => new Map((inputs.data ?? []).map((r) => [r.word_id, r])), [inputs.data]);

  const failed = book.error ?? cards.error ?? inputs.error ?? settings.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([book.refetch(), cards.refetch(), inputs.refetch(), settings.refetch()])} />;
  if (!book.data || !cards.data || !inputs.data || settings.data === undefined) return <Skeleton className="h-96" />;

  const now = new Date();
  const needle = q.trim().toLowerCase();
  const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '').toLowerCase();
  const levelTotal = book.data.count[level];
  // only the words already started: the sheet grows 20 words at a time
  const inLevel = book.data.all.filter((w) => levelOf(w.id) === level && byId.has(w.id));
  const startedIn = (l: HskLevel) => cards.data!.filter((c) => levelOf(c.word_id) === l).length;
  const nextToAdd = settings.data ? nextNewInLevel(book.data, cards.data, level, ADD) : [];
  const addWords = () => {
    const s = settings.data;
    if (!s) return navigate('/zh');
    const left = today(book.data!, cards.data!, s).newLeft;
    const go = () => navigate(`/zh/hoc/moi?level=${level}`);
    if (left >= ADD) return go();
    // make room for 20 more new words today, the same as "Mở khóa thêm"
    const day = localDay();
    const bonus = (s.bonus_day === day ? s.bonus : 0) + (ADD - left);
    updateSettings.mutate({ ...s, bonus_day: day, bonus }, { onSuccess: go, onError: (e) => toast.error(toUserMessage(e)) });
  };
  const matchText = (w: HskWord) => !needle || w.hz.includes(needle) || plain(w.py).includes(plain(needle)) || w.vi.toLowerCase().includes(needle);
  const matchStatus = (w: HskWord) => !status || (status === 'due' ? isDue(byId.get(w.id), now) : statusOf(byId.get(w.id)) === status);
  const matchCheck = (w: HskWord) => !check || (inputById.get(w.id)?.correct ?? false) === (check === 'true');

  // counts like the English sheet: each chip counts what the other filters leave
  const statusBase = inLevel.filter((w) => matchText(w) && matchCheck(w));
  const statusCount = (s: Status | 'due') => statusBase.filter((w) => (s === 'due' ? isDue(byId.get(w.id), now) : statusOf(byId.get(w.id)) === s)).length;
  const checkBase = inLevel.filter((w) => matchText(w) && matchStatus(w));
  const trueCount = checkBase.filter((w) => inputById.get(w.id)?.correct).length;

  const words = inLevel
    .filter((w) => matchText(w) && matchStatus(w) && matchCheck(w))
    .sort((a, b) => {
      const ca = byId.get(a.id);
      const cb = byId.get(b.id);
      if (sort === 'lapses') return (cb?.lapses ?? -1) - (ca?.lapses ?? -1) || a.id.localeCompare(b.id);
      if (sort === 'due') return (ca?.due_at ?? '9').localeCompare(cb?.due_at ?? '9') || a.id.localeCompare(b.id);
      return a.id.localeCompare(b.id);
    });
  const shown = words.slice(0, limit);
  const selectedIds = [...selected].filter((id) => book.data!.byId.has(id));
  const practiceHref = (ids: string[]) => (ids.length ? `/zh/tu-vung/luyen?ids=${ids.slice(0, MAX_PICKED).join(',')}` : '/zh/tu-vung/luyen');
  const allOn = shown.length > 0 && shown.every((w) => selected.has(w.id));
  const onSelect = (ids: string[], on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
      return next;
    });
  const reset = () => setLimit(SHOW);

  return (
    <>
      <PageHeader title="Sổ từ tiếng Trung" description="Những từ HSK bạn đã học, theo đúng thứ tự trong sheet. Muốn thêm thì bấm “Thêm 20 từ”. Cột “Ôn từ vựng”: gõ lại chữ Hán từ trí nhớ, máy tự Check TRUE / FALSE." />

      <div className="space-y-3">
        <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit" role="tablist">
          {LEVELS.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={level === l}
              onClick={() => {
                setLevel(l);
                setSelected(new Set());
                reset();
              }}
              className={cn('rounded-md px-3 py-1.5 text-sm font-medium', level === l ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}
            >
              HSK{l} <span className="text-xs text-muted-foreground">{startedIn(l)}/{book.data!.count[l]}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Trạng thái">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={status === s.value}
                onClick={() => {
                  setStatus(status === s.value ? null : s.value);
                  reset();
                }}
                className={cn('rounded-full border px-3 py-1 text-xs font-medium', status === s.value ? 'border-primary bg-accent text-accent-foreground' : 'bg-card text-muted-foreground hover:bg-muted')}
              >
                {s.label} · {statusCount(s.value)}
              </button>
            ))}
          </div>
          <div className="flex gap-1" role="group" aria-label="Check">
            {(['true', 'false'] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={check === c}
                onClick={() => {
                  setCheck(check === c ? null : c);
                  reset();
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-semibold',
                  check === c ? (c === 'true' ? 'border-success bg-success/15 text-success' : 'border-destructive bg-destructive/10 text-destructive') : 'bg-card text-muted-foreground hover:bg-muted',
                )}
              >
                {c.toUpperCase()} · {c === 'true' ? trueCount : checkBase.length - trueCount}
              </button>
            ))}
          </div>
          <div className="ml-auto flex gap-2">
            <Button size="sm" onClick={addWords} disabled={nextToAdd.length === 0 || updateSettings.isPending} title={`Học thêm ${ADD} từ HSK${level} tiếp theo trong sheet; học xong chúng hiện ở đây`}>
              <Plus /> Thêm {Math.min(ADD, nextToAdd.length) || ADD} từ
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to={practiceHref([])}>
                <Keyboard /> Luyện gõ từ
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_220px]">
          <div className="relative col-span-2 md:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                reset();
              }}
              placeholder="Tìm chữ Hán, pinyin (không dấu cũng được), nghĩa…"
              aria-label="Tìm từ"
              className="pl-9"
            />
          </div>
          <NativeSelect aria-label="Sắp xếp" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="sheet">Thứ tự trong sheet</option>
            <option value="lapses">Quên nhiều nhất</option>
            <option value="due">Ngày ôn gần nhất</option>
          </NativeSelect>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-primary/40 bg-accent/50 px-3 py-2 text-sm" role="region" aria-label="Đã chọn">
            <span className="font-medium">Đã chọn {selectedIds.length} từ</span>
            <Button size="sm" asChild>
              <Link to={practiceHref(selectedIds)}>
                <Keyboard /> Luyện các từ này
              </Link>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())} className="ml-auto">
              Bỏ chọn
            </Button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {words.length} từ · đã học {inLevel.length}/{levelTotal} từ HSK{level}
            {checkBase.length > 0 && (
              <span className="ml-2" data-testid="check-rate">
                · Check TRUE {trueCount}/{checkBase.length} ({Math.round((trueCount / checkBase.length) * 100)}%)
              </span>
            )}
          </p>
          <Button size="sm" variant="ghost" aria-pressed={hideWords} onClick={() => setHideWords((h) => !h)}>
            {hideWords ? <Eye /> : <EyeOff />} {hideWords ? 'Hiện chữ Hán' : 'Ẩn chữ Hán (ôn từ trí nhớ)'}
          </Button>
        </div>

        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[1080px] text-sm" data-testid="zh-word-table">
            <thead className="sticky top-0 bg-muted/60 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th className="w-8 p-2">
                  <input type="checkbox" aria-label="Chọn tất cả" checked={allOn} onChange={(e) => onSelect(shown.map((w) => w.id), e.target.checked)} />
                </th>
                <th className="w-10 p-2 text-right">STT</th>
                <th className="w-8 p-2" />
                <th className="min-w-28 p-2">Từ mới</th>
                <th className="w-32 p-2">Phiên âm</th>
                <th className="min-w-48 p-2">Giải thích</th>
                <th className="w-14 p-2 text-center">Ví dụ</th>
                <th className="min-w-36 p-2">Ôn từ vựng</th>
                <th className="w-20 p-2">Check</th>
                <th className="w-20 p-2">Typing</th>
                <th className="w-16 p-2" title="Độ nhớ ước tính lúc này theo đường cong quên (từ lần luyện gõ / ôn gần nhất)">Nhớ</th>
                <th className="w-24 p-2">Status</th>
                <th className="w-28 whitespace-nowrap p-2">Ôn tiếp</th>
                <th className="w-14 p-2 text-right">Quên</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {shown.map((w) => {
                const c = byId.get(w.id);
                const st = statusOf(c);
                const isOpen = open === w.id;
                const next = nextReview(c, now);
                const hidden = hideWords && peek !== w.id;
                return (
                  <Fragment key={w.id}>
                    <tr className={cn('align-middle hover:bg-muted/30', selected.has(w.id) && 'bg-accent/40')}>
                      <td className="p-2">
                        <input type="checkbox" aria-label={`Chọn ${w.hz}`} checked={selected.has(w.id)} onChange={(e) => onSelect([w.id], e.target.checked)} />
                      </td>
                      <td className="p-2 text-right text-xs tabular-nums text-muted-foreground">{Number(w.id.slice(3))}</td>
                      <td className="p-1">
                        <button type="button" onClick={() => speech.play(`w:${w.id}`, w.hz, 0.85)} aria-label={`Nghe ${w.hz}`} className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground">
                          <Volume2 className="size-4" />
                        </button>
                      </td>
                      <td className="p-2">
                        {hidden ? (
                          <button type="button" onClick={() => setPeek(w.id)} title="Hiện chữ" className="rounded px-1 font-mono tracking-widest text-muted-foreground hover:bg-muted">
                            {'•'.repeat(Math.max(w.hz.length, 2) * 2)}
                          </button>
                        ) : (
                          <span className="text-xl" lang="zh">
                            {w.hz}
                          </span>
                        )}
                      </td>
                      <td className="p-2 text-muted-foreground">{w.py}</td>
                      <td className="max-w-64 p-2">{w.vi}</td>
                      <td className="p-2 text-center">
                        <button type="button" onClick={() => setOpen(isOpen ? null : w.id)} aria-expanded={isOpen} aria-label={`Ví dụ của ${w.hz}`} className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-xs hover:bg-muted">
                          {isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />} {w.ex.length}
                        </button>
                      </td>
                      <td className="p-1">
                        <ReviewInput word={w} saved={inputById.get(w.id)} />
                      </td>
                      <td className="p-2">{inputById.get(w.id)?.input ? <CheckBadge correct={inputById.get(w.id)!.correct} /> : <span className="text-muted-foreground/50">—</span>}</td>
                      <td className="p-2">
                        <TypingDots level={inputById.get(w.id)?.typing_level ?? 0} />
                      </td>
                      <td className="p-2">
                        <RecallCell r={retention(inputById.get(w.id), c, now)} />
                      </td>
                      <td className="p-2">{st === 'none' ? <span className="rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground">Chưa học</span> : <StatusBadge status={st} />}</td>
                      <td className={cn('whitespace-nowrap p-2 text-xs tabular-nums', next === 'Đến hạn' ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{next}</td>
                      <td className={cn('p-2 text-right tabular-nums', c && c.lapses > 0 ? 'font-semibold text-destructive' : 'text-muted-foreground')}>{c ? c.lapses : '—'}</td>
                    </tr>
                    {isOpen && (
                      <tr className="bg-muted/20">
                        <td colSpan={3} />
                        <td colSpan={11} className="space-y-3 p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button variant="outline" size="sm" asChild>
                              <Link to={practiceHref([w.id])}>
                                <Keyboard /> Luyện gõ từ này
                              </Link>
                            </Button>
                            {c && (
                              <span className="text-xs text-muted-foreground">
                                Bắt đầu học {new Date(c.learned_on).toLocaleDateString('vi-VN')} · khoảng ôn {c.interval_days < 1 ? 'dưới 1 ngày' : `${Math.round(c.interval_days)} ngày`}
                              </span>
                            )}
                          </div>
                          {w.ex.length === 0 && <p className="text-muted-foreground">Chưa có câu ví dụ.</p>}
                          {w.ex.map((e) => (
                            <div key={e.zh} className="space-y-0.5">
                              <p className="text-lg" lang="zh">
                                <Annotated text={e.zh} notes={e.notes} />
                                <button type="button" className="ml-1 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => speech.play(`e:${e.zh}`, e.zh, 0.85)} aria-label="Nghe câu">
                                  <Volume2 className="size-4" />
                                </button>
                              </p>
                              <p className="text-muted-foreground">{toPinyin(e.zh)}</p>
                              <p>{e.vi}</p>
                            </div>
                          ))}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
          {words.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {inLevel.length === 0 ? `Chưa có từ HSK${level} nào. Bấm “Thêm ${ADD} từ” để học ${ADD} từ đầu tiên, học xong chúng sẽ hiện ở đây.` : 'Không có từ nào khớp. Thử bỏ bớt bộ lọc.'}
            </p>
          )}
        </div>
        {words.length > limit && (
          <div className="text-center">
            <Button variant="outline" onClick={() => setLimit(limit + SHOW * 2)}>
              Xem thêm ({words.length - limit} từ)
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

/** "Ôn từ vựng" cell, like the English sheet: type the characters from memory; saved on Enter or leaving the cell. */
function ReviewInput({ word, saved }: { word: HskWord; saved: HskReviewInput | undefined }) {
  const save = useSaveReviewInput();
  const [value, setValue] = useState(saved?.input ?? '');
  const composing = useRef(false);
  const commit = () => {
    const v = value.trim().slice(0, 100);
    if (v === (saved?.input ?? '')) return;
    if (!v && !saved) return;
    save.mutate({ word_id: word.id, input: v, correct: Boolean(v) && normalizeHan(v) === normalizeHan(word.hz) }, { onError: (e) => toast.error(toUserMessage(e)) });
  };
  return (
    <input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onCompositionStart={() => (composing.current = true)}
      onCompositionEnd={() => (composing.current = false)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && !composing.current && !e.nativeEvent.isComposing && e.keyCode !== 229) {
          e.preventDefault();
          commit();
          (e.currentTarget.closest('tr')?.nextElementSibling?.querySelector('input[data-review]') as HTMLInputElement | null)?.focus();
        }
      }}
      data-review
      lang="zh"
      maxLength={100}
      autoComplete="off"
      spellCheck={false}
      aria-label={`Ôn từ vựng: ${word.vi}`}
      placeholder="gõ lại chữ Hán…"
      className="w-full min-w-28 rounded border border-transparent bg-transparent px-1.5 py-1 text-base hover:border-input focus:border-primary focus:bg-background focus:outline-none"
    />
  );
}

/** Estimated chance of typing the word right now (forgetting curve); red below 80 % = due for typing practice. */
function RecallCell({ r }: { r: number }) {
  const pct = Math.round(r * 100);
  return (
    <span className={cn('text-xs font-medium tabular-nums', r >= 0.9 ? 'text-success' : r >= RECALL_TARGET ? 'text-warning' : 'text-destructive')} title={r < RECALL_TARGET ? 'Sắp quên — sẽ vào lượt luyện gõ' : 'Còn nhớ tốt'}>
      {pct}%
    </span>
  );
}
