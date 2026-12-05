import { ArrowRight, CheckCircle2, Lock, PenLine } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { LevelCard } from '@/features/writing-daily/parts';
import { dayByDate, todayKey } from '@/lib/roadmap/plan';
import { ESSAYS, awarded, levelOn } from '@/lib/writing-daily';
import { cn } from '@/lib/utils';

/** /luyen-viet — Writing: translation only. The level and points, today's Writing, and every essay for extra practice. */
export default function WritingHubPage() {
  const today = todayKey();
  const level = levelOn(today, today);
  const todayTask = dayByDate(today)?.tasks.find((t) => t.kind === 'writing-daily');
  return (
    <div className="space-y-6">
      <PageHeader title="Writing · luyện dịch" description="Viết được bài band 5.5 – 6.5 bằng cách dịch từng câu theo đúng template của lớp: Task 1 và Task 2 xen kẽ, mỗi bài chia 2 ngày." />
      <LevelCard />
      {todayTask && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-accent/40 p-4">
          <p className="text-sm">
            <span className="font-semibold">Hôm nay:</span> {todayTask.title}
          </p>
          <Button asChild>
            <Link to={todayTask.href!}>
              Bắt đầu <ArrowRight />
            </Link>
          </Button>
        </div>
      )}
      {(['5.5', '6.5'] as const).map((band) => {
        const locked = band === '6.5' && level.band === '5.5';
        return (
          <section key={band} className="space-y-2" aria-labelledby={`band-${band}`}>
            <h2 id={`band-${band}`} className="flex items-center gap-2 text-sm font-semibold">
              Bài mẫu band {band}
              {locked && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">
                  <Lock className="size-3" aria-hidden /> vào lộ trình từ cấp 3, vẫn luyện thêm được
                </span>
              )}
            </h2>
            <ul className="grid gap-2 md:grid-cols-2">
              {ESSAYS.filter((e) => e.band === band).map((e) => (
                <li key={e.id}>
                  <Link to={`/luyen-viet/${e.id}`} className={cn('flex items-start gap-3 rounded-xl border bg-card p-3 hover:border-primary/40', locked && 'opacity-80')}>
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300">
                      <PenLine className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs text-muted-foreground">Task {e.task}</span>
                      <span className="block text-sm font-medium">{e.topic}</span>
                    </span>
                    {awarded(`free:${e.id}`) !== undefined && <CheckCircle2 className="size-4 text-success" aria-label="đã luyện" />}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
