import { ArrowRight, CheckCircle2, Lock, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { PageHeader } from '@/components/PageHeader';
import { ProgressRing } from '@/components/ProgressRing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useKoCards } from '@/features/ko/api';
import { localDay } from '@/lib/hsk/plan';
import { isCourseId } from '@/lib/ko/course';
import { ITEMS, LESSONS, lessonItems } from '@/lib/ko/hangul';
import { cn } from '@/lib/utils';

/** Korean "Hôm nay": review what is due, then the next Hangul lesson (each lesson opens when the one before is learnt). */
export default function KoHomePage() {
  const cards = useKoCards();
  if (cards.error) return <ErrorState error={cards.error} onRetry={() => void cards.refetch()} />;
  if (!cards.data) return <Skeleton className="h-96" />;

  const hangul = cards.data.filter((c) => !isCourseId(c.word_id));
  const now = new Date();
  const byId = new Map(hangul.map((c) => [c.word_id, c]));
  const due = hangul.filter((c) => new Date(c.due_at) <= now);
  const start = new Date(`${localDay(now)}T00:00:00`).getTime();
  const reviewedToday = hangul.filter((c) => c.last_reviewed_at && Date.parse(c.last_reviewed_at) >= start).length;
  const lessonDone = (n: number) => lessonItems(n).every((i) => byId.has(i.id));
  const nextLesson = LESSONS.find((l) => !lessonDone(l.n));
  const mastered = hangul.filter((c) => c.status === 'mastered').length;

  return (
    <div className="space-y-6">
      <PageHeader title="Tiếng Hàn · Hangul" description="Học bảng chữ cái từ con số 0: 8 bài ngắn, mỗi bài luyện 4 bước (nghe, nhìn chữ, gõ, ghép khối) rồi ôn lại theo lặp lại ngắt quãng." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4 p-6" data-testid="ko-review">
          <div className="flex items-start gap-4">
            <ProgressRing value={reviewedToday} max={Math.max(1, reviewedToday + due.length)} size={72}>
              <RotateCcw className="size-5 text-primary" />
            </ProgressRing>
            <div>
              <h2 className="text-lg font-semibold">Ôn tập</h2>
              <p className="text-sm text-muted-foreground">
                {due.length ? `${due.length} chữ đến hạn ôn` : 'Không còn chữ nào đến hạn.'}
                {reviewedToday ? ` · đã ôn ${reviewedToday} hôm nay` : ''}
              </p>
            </div>
          </div>
          {due.length > 0 ? (
            <Button asChild size="lg" className="mt-auto">
              <Link to="/ko/hoc/on">
                Ôn {due.length} chữ <ArrowRight />
              </Link>
            </Button>
          ) : (
            <p className="mt-auto rounded-lg bg-success/10 px-3 py-2 text-sm text-success">{hangul.length ? 'Xong phần ôn hôm nay.' : 'Học bài 1 để bắt đầu.'}</p>
          )}
        </Card>

        <Card className="flex flex-col gap-4 p-6" data-testid="ko-next">
          <div className="flex items-start gap-4">
            <ProgressRing value={hangul.length} max={ITEMS.length} size={72}>
              <span className="text-sm font-semibold tabular-nums">
                {hangul.length}/{ITEMS.length}
              </span>
            </ProgressRing>
            <div>
              <h2 className="text-lg font-semibold">{nextLesson ? `Bài ${nextLesson.n}: ${nextLesson.title}` : 'Đã học xong 8 bài'}</h2>
              <p className="text-sm text-muted-foreground">{nextLesson ? nextLesson.intro : `Thuộc chắc ${mastered} chữ. Tiếp tục ôn mỗi ngày.`}</p>
              {nextLesson && (
                <p className="mt-1 text-2xl tracking-wide" lang="ko">
                  {lessonItems(nextLesson.n)
                    .map((i) => i.text)
                    .join(' ')}
                </p>
              )}
            </div>
          </div>
          {nextLesson && (
            <Button asChild size="lg" className="mt-auto" variant={due.length ? 'outline' : 'default'}>
              <Link to={`/ko/hoc/bai-${nextLesson.n}`}>
                Học bài {nextLesson.n} <ArrowRight />
              </Link>
            </Button>
          )}
        </Card>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 border-primary/30 bg-primary/5 p-5">
        <div>
          <h2 className="font-semibold">Sơ cấp 1 · 30 bài</h2>
          <p className="text-sm text-muted-foreground">{nextLesson ? 'Học xong Hangul rồi chuyển sang đây: từ vựng, ngữ pháp, hội thoại.' : 'Đã xong Hangul — học tiếp sơ cấp 1 mỗi ngày 15–20 phút.'}</p>
        </div>
        <Button asChild variant={nextLesson ? 'outline' : 'default'}>
          <Link to="/ko/so-cap">
            Mở sơ cấp 1 <ArrowRight />
          </Link>
        </Button>
      </Card>

      <Card className="p-0">
        <h2 className="border-b px-4 py-3 font-semibold">Các bài học</h2>
        <ol className="divide-y">
          {LESSONS.map((l) => {
            const items = lessonItems(l.n);
            const learnt = items.filter((i) => byId.has(i.id)).length;
            const done = learnt === items.length;
            const open = done || l.n === nextLesson?.n;
            return (
              <li key={l.n} className={cn('flex items-center gap-4 px-4 py-3', !open && 'opacity-60')}>
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold', done ? 'bg-success/15 text-success' : open ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                  {done ? <CheckCircle2 className="size-4" /> : open ? l.n : <Lock className="size-3.5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    Bài {l.n}: {l.title}
                  </span>
                  <span className="block truncate text-lg" lang="ko">
                    {items.map((i) => i.text).join(' ')}
                  </span>
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {learnt}/{items.length}
                </span>
                {open && (
                  <Button asChild size="sm" variant={done ? 'ghost' : 'default'}>
                    <Link to={`/ko/hoc/bai-${l.n}`}>{done ? 'Học lại' : 'Học'}</Link>
                  </Button>
                )}
              </li>
            );
          })}
        </ol>
      </Card>
      <p className="text-xs text-muted-foreground">
        Gõ chữ Hàn: cài bàn phím Korean (Windows: Cài đặt → Ngôn ngữ → thêm 한국어, chuyển bằng Win + Space, phím Right Alt đổi Hàn/Anh) hoặc dùng bàn phím trên màn hình trong bài.
      </p>
    </div>
  );
}
