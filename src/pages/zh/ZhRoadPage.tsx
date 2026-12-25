import { ArrowRight, BookOpenCheck, Languages, Map as MapIcon, RotateCcw, Route } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { LessonMap, type MapNode } from '@/components/LessonMap';
import { PageBanner, TaskRow } from '@/features/hub/Hub';
import { ProgressRing } from '@/components/ProgressRing';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useLearnToday, useLearntWords } from '@/features/hsk/api';
import { dayDone, DAILY_NEW, hsk4Road, hsk4Started, PART_MINUTES, partDone } from '@/lib/hsk/roadmap';
import { SEEDED } from '@/lib/hsk/words';

const ICON = { review: RotateCcw, new1: BookOpenCheck, new2: BookOpenCheck, grammar: Languages } as const;

/** /zh/lo-trinh: the road through the rest of HSK4, 20 new words a day in four parts of 15 minutes. */
export default function ZhRoadPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const learn = useLearnToday();
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!book.data || !words.data) return <Skeleton className="h-96" />;

  const started = new Set(words.data.map((c) => c.word_id));
  const road = hsk4Road(book.data);
  const today = road.find((d) => !dayDone(d, started));
  const doneDays = road.filter((d) => dayDone(d, started)).length;
  const learnt = hsk4Started(started);
  const nodes: MapNode[] = road.map((d) => {
    const wordParts = d.parts.filter((p) => p.words.length);
    const done = wordParts.filter((p) => partDone(p, started)).length;
    return {
      id: d.n,
      n: d.n,
      title: `Ngày ${d.n}`,
      sub: `Từ ${d.from}–${d.to} · ${d.point.title}`,
      hint: `Ngày ${d.n}: từ HSK4 ${d.from}–${d.to} · ngữ pháp ${d.point.title}`,
      to: '/zh/on-tap',
      state: dayDone(d, started) ? 'done' : d.n === today?.n ? 'current' : 'open',
      progress: { done, total: wordParts.length },
    };
  });
  const allWords = book.data.count[4] - SEEDED;

  return (
    <div className="space-y-6">
      <PageBanner
        icon={Route}
        tone="violet"
        title="Lộ trình HSK4"
        description={`${road.length} ngày để học hết HSK4: mỗi ngày ${DAILY_NEW} từ mới theo thứ tự sheet của bạn, mỗi ngày 4 phần ${PART_MINUTES} phút — ôn từ, hai lượt từ mới, một điểm ngữ pháp. Mỗi từ đã có 2 câu ví dụ chỉ dùng chữ bạn đã học.`}
        aside={`Đã học ${learnt}/${allWords} từ`}
      />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
        <section className="space-y-3" aria-labelledby="zh-road-today">
          <h2 id="zh-road-today" className="text-lg font-bold">
            {today ? `Ngày ${today.n}: từ ${today.from}–${today.to}` : 'Đã học hết HSK4'}
          </h2>
          {today?.parts.map((p, i) => {
            const Icon = ICON[p.id];
            const done = partDone(p, started);
            return (
              <TaskRow key={p.id} testId={`zh-road-${p.id}`} icon={Icon} tone={p.id === 'grammar' ? 'violet' : p.id === 'review' ? 'amber' : 'teal'} area={`Phần ${i + 1} · ${PART_MINUTES} phút`} title={p.title} done={done}>
                <p className="mt-1 text-sm text-muted-foreground" lang={p.words.length ? 'zh' : undefined}>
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
          {!today && <p className="text-sm text-muted-foreground">Mở “Hôm nay” để học tiếp HSK5.</p>}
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
      <section aria-labelledby="zh-road-map" className="space-y-3">
        <h2 id="zh-road-map" className="flex items-center gap-2 font-semibold">
          <MapIcon className="size-4" aria-hidden /> Bản đồ {road.length} ngày
        </h2>
        <LessonMap label="Các ngày học HSK4" nodes={nodes} perRow={5} rowTitle={(a, b) => `Ngày ${a.n}–${b.n}`} />
      </section>
    </div>
  );
}
