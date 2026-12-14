import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { PageBanner } from '@/features/hub/Hub';
import { ProgressRing } from '@/components/ProgressRing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useKoCards, useKoParts } from '@/features/ko/api';
import { COURSE, COURSE_WORDS, isCourseId, PARTS } from '@/lib/ko/course';
import { ITEMS } from '@/lib/ko/hangul';
import { cn } from '@/lib/utils';

/** /ko/so-cap — Korean beginner course 1: 30 lessons in three parts each, and the review of their words. */
export default function KoCoursePage() {
  const cards = useKoCards();
  const parts = useKoParts();
  const error = cards.error ?? parts.error;
  if (error) return <ErrorState error={error} onRetry={() => void Promise.all([cards.refetch(), parts.refetch()])} />;
  if (!cards.data || !parts.data) return <Skeleton className="h-96" />;

  const done = new Set(parts.data.map((p) => `${p.lesson}:${p.part}`));
  const lessonDone = (n: number) => PARTS.every((p) => done.has(`${n}:${p.id}`));
  const next = COURSE.find((l) => !lessonDone(l.n));
  const nextPart = next && PARTS.find((p) => !done.has(`${next.n}:${p.id}`));
  const words = cards.data.filter((c) => isCourseId(c.word_id));
  const now = Date.now();
  const due = words.filter((c) => Date.parse(c.due_at) <= now).length;
  const hangulLeft = ITEMS.filter((i) => !cards.data.some((c) => c.word_id === i.id)).length;
  const finished = COURSE.filter((l) => lessonDone(l.n)).length;

  return (
    <div className="space-y-6">
      <PageBanner
        icon={GraduationCap}
        tone="violet"
        title="Tiếng Hàn sơ cấp 1"
        description="30 bài (≈ giáo trình 1A–1B), mỗi bài 3 phần ~15–20 phút: từ vựng → ngữ pháp → hội thoại & câu. Mỗi ngày: ôn từ đến hạn trước, rồi học một phần. Chọn bài nào cũng được."
        aside={`Đã xong ${finished}/${COURSE.length} bài`}
      />
      {hangulLeft > 0 && (
        <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm">
          Bạn còn {hangulLeft} chữ Hangul chưa học. Nên học xong <Link to="/ko" className="font-medium underline">8 bài bảng chữ cái</Link> trước để đọc được các bài này.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4 rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <ProgressRing value={words.length - due} max={Math.max(1, words.length)} size={72}>
              <RotateCcw className="size-5 text-primary" />
            </ProgressRing>
            <div>
              <h2 className="text-lg font-semibold">Ôn từ vựng</h2>
              <p className="text-sm text-muted-foreground">
                {due ? `${due} từ đến hạn ôn` : words.length ? 'Không còn từ nào đến hạn.' : 'Học phần Từ vựng của bài 1 để bắt đầu.'} · đã học {words.length}/{COURSE_WORDS.length} từ
              </p>
            </div>
          </div>
          {due > 0 && (
            <Button asChild size="lg" className="mt-auto">
              <Link to="/ko/so-cap/on">
                Ôn {Math.min(due, 30)} từ <ArrowRight />
              </Link>
            </Button>
          )}
        </Card>
        <Card className="flex flex-col gap-4 rounded-2xl p-5">
          <div className="flex items-start gap-4">
            <ProgressRing value={finished} max={COURSE.length} size={72}>
              <span className="text-sm font-semibold tabular-nums">
                {finished}/{COURSE.length}
              </span>
            </ProgressRing>
            <div>
              <h2 className="text-lg font-semibold">{next ? `Bài ${next.n}: ${next.vi}` : 'Đã học xong sơ cấp 1!'}</h2>
              <p className="text-sm text-muted-foreground" lang="ko">
                {next?.title}
              </p>
              {nextPart && <p className="text-sm text-muted-foreground">Phần tiếp: {nextPart.name}</p>}
            </div>
          </div>
          {next && nextPart && (
            <Button asChild size="lg" className="mt-auto" variant={due ? 'outline' : 'default'}>
              <Link to={`/ko/so-cap/bai-${next.n}?phan=${nextPart.id}`}>
                Học {nextPart.name.toLowerCase()} <ArrowRight />
              </Link>
            </Button>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden rounded-2xl p-0">
        <h2 className="flex items-center gap-2 border-b px-4 py-3 font-semibold">
          <BookOpen className="size-4" aria-hidden /> Các bài học
        </h2>
        <ol className="divide-y">
          {COURSE.map((l) => {
            const all = lessonDone(l.n);
            return (
              <li key={l.n}>
                <Link to={`/ko/so-cap/bai-${l.n}`} className="flex items-center gap-4 px-4 py-3 hover:bg-accent/40">
                  <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold', all ? 'bg-success/15 text-success' : l.n === next?.n ? 'bg-primary text-primary-foreground' : 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200')}>
                    {all ? <CheckCircle2 className="size-4" /> : l.n}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">
                      Bài {l.n}: {l.vi}
                    </span>
                    <span className="block truncate text-sm text-muted-foreground" lang="ko">
                      {l.title} · {l.grammar.map((g) => g.pattern).join(' · ')}
                    </span>
                  </span>
                  <span className="hidden gap-1 sm:flex">
                    {PARTS.map((p) => (
                      <span key={p.id} className={cn('rounded-full border px-2 py-0.5 text-xs', done.has(`${l.n}:${p.id}`) ? 'border-success/40 bg-success/10 text-success' : 'text-muted-foreground')}>
                        {p.name}
                      </span>
                    ))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </Card>
      <p className="text-xs text-muted-foreground">
        Gõ chữ Hàn trên Windows: Cài đặt → Thời gian & ngôn ngữ → Ngôn ngữ → Thêm ngôn ngữ → 한국어. Chuyển bàn phím bằng Win + Space, phím Right Alt (한/영) đổi Hàn ↔ Anh.
      </p>
    </div>
  );
}
