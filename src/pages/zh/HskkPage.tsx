import { ArrowRight, CheckCircle2, ChevronDown, Clock, MessagesSquare, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ErrorState } from '@/components/ErrorState';
import { PageBanner } from '@/features/hub/Hub';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { HskkHint } from '@/features/hsk/HskkHint';
import { useDeleteHskkAnswer, useHskBook, useHskkAnswers, useLearntWords, type HskkAnswer } from '@/features/hsk/api';
import { toUserMessage } from '@/lib/errors';
import { hanCount, HSKK_LEVELS, mmss, promptById, PROMPTS, suggest, type HskkLevel } from '@/lib/hsk/hskk';
import { levelOf } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

/** HSKK speaking prompts at the learner's HSK level: 1 minute of ideas, 7 minutes to type, saved without grading. */
export default function HskkPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const answers = useHskkAnswers();
  const del = useDeleteHskkAnswer();
  const [picked, setPicked] = useState<HskkLevel | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [removing, setRemoving] = useState<HskkAnswer | null>(null);

  // the level being learnt now = the level of the next new word of the road (HSK3: the HSK4 prompts, the easiest there are)
  const current = useMemo<HskkLevel>(() => {
    if (!book.data || !words.data) return 4;
    const started = new Set(words.data.map((c) => c.word_id));
    const next = book.data.all.find((w) => !started.has(w.id));
    return next && levelOf(next.id) < 5 ? 4 : 5;
  }, [book.data, words.data]);
  const level = picked ?? current;

  const failed = words.error ?? answers.error;
  if (failed) return <ErrorState error={failed} onRetry={() => void Promise.all([words.refetch(), answers.refetch()])} />;
  if (!book.data || !words.data || !answers.data) return <Skeleton className="h-96" />;

  const learned = new Set([...Object.values(book.data.known).flat(), ...words.data.flatMap((c) => book.data.byId.get(c.word_id) ?? [])].map((w) => w.hz));
  const done = new Set(answers.data.map((a) => a.prompt_id));
  const today = suggest(level, learned, done);
  const list = PROMPTS.filter((p) => p.level === level);

  return (
    <div className="space-y-6">
      <PageBanner
        icon={MessagesSquare}
        tone="rose"
        title="Ôn luyện HSKK"
        description="Đề nói theo cấp HSK bạn đang học. 8 phút: 1 phút xem gợi ý cách triển khai, rồi gợi ý ẩn đi và 7 phút gõ bài. Bài chỉ được lưu lại, không chấm điểm, không cần micro."
        aside={`Đã lưu ${answers.data.length} bài`}
      />

      <div className="flex gap-1 rounded-lg bg-muted p-1 w-fit" role="tablist">
        {HSKK_LEVELS.map((l) => (
          <button key={l} role="tab" aria-selected={level === l} onClick={() => setPicked(l)} className={cn('rounded-md px-3 py-1.5 text-sm font-medium', level === l ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            HSK{l}
            {l === current && <span className="ml-1 text-xs text-primary">· hợp với bạn</span>}
          </button>
        ))}
      </div>

      {today && (
        <Card className="flex flex-col gap-4 rounded-2xl border-primary/40 bg-primary/5 p-5 sm:flex-row sm:items-center" data-testid="hskk-today">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">Đề gợi ý hôm nay · {today.topic}</p>
            <p className="mt-1 text-2xl" lang="zh">
              {today.q}
            </p>
            <p className="text-sm text-muted-foreground">
              {today.qvi} · đã biết {today.words.filter((w) => learned.has(w.hz)).length}/{today.words.length} từ gợi ý
            </p>
          </div>
          <Button asChild size="lg">
            <Link to={`/zh/hskk/lam/${today.id}`}>
              <Clock /> Làm đề (8 phút) <ArrowRight />
            </Link>
          </Button>
        </Card>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Card className="overflow-hidden rounded-2xl p-0">
          <h2 className="border-b px-4 py-3 font-semibold">
            Đề HSK{level} <span className="text-sm font-normal text-muted-foreground">({list.filter((p) => done.has(p.id)).length}/{list.length} đã làm)</span>
          </h2>
          <div className="divide-y">
            {list.map((p) => (
              <Link key={p.id} to={`/zh/hskk/lam/${p.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-muted/50">
                {done.has(p.id) ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Đã làm" /> : <span className="size-4 shrink-0 rounded-full border" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate" lang="zh">
                    {p.q}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.topic} · {p.qvi}
                  </span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden rounded-2xl p-0">
          <h2 className="border-b px-4 py-3 font-semibold">Bài đã lưu ({answers.data.length})</h2>
          {answers.data.length === 0 && <p className="p-4 text-sm text-muted-foreground">Chưa có bài nào. Làm một đề để bài được lưu ở đây.</p>}
          <div className="divide-y">
            {answers.data.map((a) => {
              const p = promptById(a.prompt_id);
              const isOpen = open === a.id;
              return (
                <div key={a.id}>
                  <button type="button" onClick={() => setOpen(isOpen ? null : a.id)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/50">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm" lang="zh">
                        {p?.q ?? a.prompt_id}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {new Date(a.created_at).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })} · {hanCount(a.content)} chữ · gõ {mmss(a.write_seconds)}
                      </span>
                    </span>
                    <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', isOpen && 'rotate-180')} />
                  </button>
                  {isOpen && (
                    <div className="space-y-3 bg-muted/30 px-4 py-3">
                      <p className="whitespace-pre-wrap text-base leading-relaxed" lang="zh">
                        {a.content || '(trống)'}
                      </p>
                      {p && (
                        <details className="text-sm">
                          <summary className="cursor-pointer font-medium">Gợi ý của đề</summary>
                          <div className="pt-3">
                            <HskkHint prompt={p} />
                          </div>
                        </details>
                      )}
                      <div className="flex gap-2">
                        {p && (
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/zh/hskk/lam/${p.id}`}>Làm lại đề này</Link>
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => setRemoving(a)}>
                          <Trash2 /> Xoá
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Xoá bài đã lưu?"
        description="Bài gõ này sẽ bị xoá hẳn, không khôi phục được."
        confirmLabel="Xoá"
        destructive
        onConfirm={() => {
          if (removing) del.mutate(removing.id, { onError: (e) => toast.error(toUserMessage(e)) });
          setRemoving(null);
        }}
      />
    </div>
  );
}
