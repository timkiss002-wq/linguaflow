import { ArrowRight, BookOpenCheck, CheckCircle2, Languages, Map as MapIcon, RotateCcw, Route } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { LessonMap, type MapNode } from '@/components/LessonMap';
import { ProgressRing } from '@/components/ProgressRing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useLearnToday, useLearntWords } from '@/features/hsk/api';
import { KnownWords } from '@/features/hsk/KnownWords';
import { learntIds } from '@/features/hsk/notebook';
import { PageBanner, TaskRow } from '@/features/hub/Hub';
import { dayDone, DAILY_NEW, PART_MINUTES, partDone, roadOf } from '@/lib/hsk/roadmap';
import type { HskLevel, Lesson } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

const ICON = { review: RotateCcw, new1: BookOpenCheck, new2: BookOpenCheck, grammar: Languages } as const;
/** The road is shown in three stretches: what is missing of HSK3 with HSK4, then HSK5, then HSK6. */
const STRETCHES: { id: string; title: string; levels: HskLevel[] }[] = [
  { id: 'hsk4', title: 'HSK3 → HSK4', levels: [3, 4] },
  { id: 'hsk5', title: 'HSK5', levels: [5] },
  { id: 'hsk6', title: 'HSK6', levels: [6] },
];

/** /zh/lo-trinh: the road to HSK6 by topics, two lessons of 10 words a day in four parts of 15 minutes. */
export default function ZhRoadPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const learn = useLearnToday();
  const [picked, setPicked] = useState<string | null>(null);
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!book.data || !words.data) return <Skeleton className="h-96" />;

  const started = learntIds(words.data);
  const road = roadOf(book.data);
  const today = road.find((d) => !dayDone(d, started));
  const doneDays = road.filter((d) => dayDone(d, started)).length;
  const stretch = STRETCHES.find((s) => (picked ? s.id === picked : s.levels.includes(today?.level ?? 6)))!;
  const daysOf = (s: (typeof STRETCHES)[number]) => road.filter((d) => s.levels.includes(d.level));
  const nodes: MapNode[] = daysOf(stretch).map((d) => {
    const wordParts = d.parts.filter((p) => p.words.length);
    const done = wordParts.filter((p) => partDone(p, started)).length;
    const topics = d.lessons.map((l) => l.topic).join(' · ');
    return {
      id: d.n,
      n: d.n,
      title: d.lessons[0]!.topic,
      sub: d.lessons[1]?.topic,
      hint: `Ngày ${d.n}: ${topics} · ngữ pháp ${d.point.title}`,
      to: '/zh/on-tap',
      state: dayDone(d, started) ? 'done' : d.n === today?.n ? 'current' : 'open',
      progress: { done, total: wordParts.length },
    };
  });
  const lessons = book.data.lessons.filter((l) => stretch.levels.includes(l.level));

  return (
    <div className="space-y-6">
      <PageBanner
        icon={Route}
        tone="violet"
        title="Lộ trình HSK 3.0 tới HSK6"
        description={`${road.length} ngày theo đề thi HSK 3.0 (dùng từ 12/2026): học nốt từ HSK3 còn thiếu, rồi HSK4, HSK5, HSK6. Mỗi ngày ${DAILY_NEW} từ mới = 2 bài theo chủ đề, chia 4 phần ${PART_MINUTES} phút: ôn từ, hai bài từ mới, một điểm ngữ pháp. Câu ví dụ chỉ dùng chữ bạn đã học; từ HSK6 chưa có câu.`}
        aside={`Đã học ${started.size}/${book.data.all.length} từ`}
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <section className="space-y-3" aria-labelledby="zh-road-today">
          <h2 id="zh-road-today" className="text-lg font-bold">
            {today ? `Ngày ${today.n}: ${today.lessons.map((l) => l.topic).join(' và ')}` : 'Đã học hết HSK6'}
          </h2>
          {today?.parts.map((p, i) => {
            const Icon = ICON[p.id];
            const done = partDone(p, started);
            return (
              <TaskRow key={p.id} testId={`zh-road-${p.id}`} icon={Icon} tone={p.id === 'grammar' ? 'violet' : p.id === 'review' ? 'amber' : 'teal'} area={`Phần ${i + 1} · ${PART_MINUTES} phút`} title={p.title} done={done}>
                <p className={cn('mt-1 text-muted-foreground', p.words.length ? 'text-base' : 'text-sm')} lang={p.words.length ? 'zh' : undefined}>
                  {p.detail}
                </p>
                {p.words.length ? (
                  <Button size="sm" variant="outline" className="mt-3" onClick={learn.go} disabled={learn.busy}>
                    Mở <ArrowRight />
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="outline" className="mt-3">
                    <Link to={p.to}>
                      Mở <ArrowRight />
                    </Link>
                  </Button>
                )}
              </TaskRow>
            );
          })}
        </section>
        <Card className="flex flex-col items-center gap-3 rounded-2xl p-5 text-center">
          <ProgressRing value={doneDays} max={Math.max(1, road.length)} size={96}>
            <span className="text-lg font-semibold tabular-nums">
              {doneDays}/{road.length}
            </span>
          </ProgressRing>
          <p className="text-sm text-muted-foreground">ngày đã xong</p>
          <p className="text-xs text-muted-foreground">Phần ôn và ngữ pháp không tính vào tiến độ, vì chúng lặp lại mỗi ngày.</p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2 border-b pb-2">
        {STRETCHES.map((s) => (
          <Button key={s.id} variant={s === stretch ? 'secondary' : 'ghost'} aria-pressed={s === stretch} onClick={() => setPicked(s.id)}>
            {s.title} · {daysOf(s).length} ngày
          </Button>
        ))}
      </div>
      <section aria-labelledby="zh-road-map" className="space-y-3">
        <h2 id="zh-road-map" className="flex items-center gap-2 font-semibold">
          <MapIcon className="size-4" aria-hidden /> Bản đồ {nodes.length} ngày
        </h2>
        <LessonMap label={`Các ngày học ${stretch.title}`} nodes={nodes} perRow={5} rowTitle={(a, b) => `Ngày ${a.n}–${b.n}`} />
      </section>
      <section aria-labelledby="zh-road-lessons" className="space-y-3">
        <h2 id="zh-road-lessons" className="font-semibold">
          {lessons.length} bài theo chủ đề
        </h2>
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-2">
          {lessons.map((l) => (
            <LessonWords key={l.n} lesson={l} started={started} />
          ))}
        </div>
      </section>
      <KnownWords book={book.data} levels={stretch.levels} />
    </div>
  );
}

/** A lesson of the road: its ten words, with pinyin and meaning when opened. */
function LessonWords({ lesson, started }: { lesson: Lesson; started: Set<string> }) {
  const done = lesson.words.filter((w) => started.has(w.id)).length;
  return (
    <details className="rounded-xl border bg-card" data-testid={`lesson-${lesson.n}`}>
      <summary className="cursor-pointer p-3">
        <span className="font-semibold">
          Bài {lesson.n} · {lesson.topic}
        </span>
        <span className="float-right flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
          {done === lesson.words.length && <CheckCircle2 className="size-4 text-success" aria-label="Đã học" />}
          {done}/{lesson.words.length}
        </span>
        <span className="mt-1 block text-base leading-relaxed text-muted-foreground" lang="zh">
          {lesson.words.map((w) => w.hz).join('、')}
        </span>
      </summary>
      <ul className="divide-y border-t px-3">
        {lesson.words.map((w) => (
          <li key={w.id} className="grid grid-cols-[4.5rem_6rem_minmax(0,1fr)] items-baseline gap-2 py-1.5 text-sm">
            <span className={cn('text-lg', started.has(w.id) && 'text-success')} lang="zh">
              {w.hz}
            </span>
            <span className="text-muted-foreground">{w.py}</span>
            <span>{w.vi}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}
