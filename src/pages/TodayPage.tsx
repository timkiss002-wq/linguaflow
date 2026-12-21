import { CalendarClock, FastForward, Flame, Layers, Timer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDashboardSummary } from '@/features/dashboard/api';
import { ContinueHero } from '@/features/hub/Hub';
import { greeting } from '@/features/hub/greeting';
import { ChapterRow } from '@/features/path/ChapterRow';
import { FeatureTiles } from '@/features/path/FeatureTiles';
import { PathPanel } from '@/features/path/PathPanel';
import { usePath } from '@/features/path/usePath';
import { useProfile } from '@/features/profile/api';
import { DayTasks, TaskCard } from '@/features/roadmap/DayTasks';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { DAYS, START, dayByDate, formatDay, todayKey, type TaskKind } from '@/lib/roadmap/plan';
import { backlog, dayStatus, hrefFor, isStartable, lessonsOf, isDone, nextOpenDay } from '@/lib/roadmap/progress';
import { EXAM_END } from '@/lib/exam/schedule';
import { EXAM_DATE } from '@/lib/exam1912';
import { dueCount } from '@/lib/wordform-srs';

/**
 * /dashboard — the home page: shortcuts by skill, the plan of the day split into the grammar and vocabulary tracks
 * (the current chapter first), and on the right the path to the target band.
 */
export default function TodayPage() {
  const ctx = useRoadmapContext();
  const store = usePath();
  const profile = useProfile();
  const today = todayKey();
  const day = dayByDate(today) ?? (today < START ? DAYS[0]! : DAYS[DAYS.length - 1]!);
  const s = dayStatus(day, ctx);
  const owed = backlog(ctx).slice(0, 6);
  const owedTotal = backlog(ctx).length;
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.data?.display_name;
  const todayLessonsDone = lessonsOf(day).every((t) => isDone(t, ctx));
  const ahead = owedTotal === 0 && todayLessonsDone ? nextOpenDay(ctx) : undefined;
  // The single next step: the first task that can be opened now, in the order the page lists them.
  const next = [...owed, ...day.tasks.map((task) => ({ day, task })), ...(ahead ? ahead.tasks.map((task) => ({ day: ahead, task })) : [])].find(({ day: d, task }) => isStartable(task, d, ctx));
  const nextId = next?.task.id ?? '';
  const streak = useDashboardSummary().data?.streak ?? 0;
  const wordFormDue = dueCount(today);

  const groups = GROUPS.map((g) => ({ ...g, day: { ...day, tasks: day.tasks.filter((t) => groupOf(t.kind) === g.id) } }));

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        <header className="flex flex-wrap items-end justify-between gap-3" data-testid="today-hero">
          <div>
            <p className="text-sm text-muted-foreground first-letter:uppercase">{date}</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">{name ? `${greeting(new Date().getHours())}, ${name}` : 'Hôm nay'}</h1>
          </div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-warm-soft px-3 py-1 text-sm font-semibold text-warm-foreground" data-testid="streak">
            <Flame className="size-4" aria-hidden /> Chuỗi {streak} ngày
          </p>
        </header>

        {todayKey() <= EXAM_DATE && (
          <Link to="/thi-19-12" className="flex items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-primary/5 px-4 py-3 transition-colors hover:border-primary" data-testid="exam-banner">
            <span>
              <span className="block font-semibold">Thi Writing 19/12</span>
              <span className="block text-sm text-muted-foreground">Lộ trình theo khung của thầy, mỗi ngày một ít</span>
            </span>
            <Timer className="size-5 shrink-0 text-primary" aria-hidden />
          </Link>
        )}

        <ContinueHero
          done={s.done}
          total={s.total}
          next={next && { title: next.task.title, detail: next.day.date === today ? undefined : `${next.day.date < today ? 'Còn nợ từ' : 'Học vượt'} ${formatDay(next.day.date)}`, to: hrefFor(next.task)! }}
          finishedDetail={ahead ? `Muốn học thêm thì mở ngày ${formatDay(ahead.date)} ở bên dưới.` : 'Nghỉ ngơi đi, mai gặp lại.'}
        />

        <FeatureTiles />

        <section className="space-y-4 rounded-2xl border bg-card p-4 shadow-soft sm:p-5" aria-labelledby="today-tasks">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="today-tasks" className="text-lg font-bold">
              Kế hoạch hôm nay {day.date !== today && `(${formatDay(day.date)})`}
              <span className="ml-2 rounded-full bg-muted px-2.5 py-0.5 text-sm font-semibold tabular-nums">
                {s.done}/{s.total}
              </span>
            </h2>
          </div>

          {owedTotal > 0 && (
            <details className="rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-500/40 dark:bg-amber-500/10">
              <summary className="flex cursor-pointer items-center gap-1.5 text-sm font-semibold">
                <CalendarClock className="size-4" aria-hidden /> Còn từ những ngày trước · {owedTotal} việc
              </summary>
              <ul className="mt-3 space-y-2.5">
                {owed.map(({ day: d, task }) => (
                  <li key={task.id}>
                    <TaskCard task={task} day={d} ctx={ctx} compact showDate={formatDay(d.date)} emphasis={task.id === nextId ? 'next' : 'quiet'} />
                  </li>
                ))}
              </ul>
              {owedTotal > owed.length && <p className="mt-2 text-xs text-muted-foreground">và {owedTotal - owed.length} việc khác — xem trong Lộ trình.</p>}
            </details>
          )}
          {wordFormDue > 0 && (
            <Link to="/word-form-on-lai" className="flex items-center justify-between gap-2 rounded-xl border bg-muted/40 px-4 py-2.5 text-sm hover:underline" data-testid="wordform-due">
              <span>
                <b>Ôn lại word form:</b> {wordFormDue} câu từng sai ngay lần đầu đến hạn ôn hôm nay.
              </span>
              <Layers className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
          {today <= EXAM_END && (
            <p className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm dark:border-rose-500/30 dark:bg-rose-500/10" data-testid="exam-ahead">
              <FastForward className="size-4 shrink-0" aria-hidden />
              <span>
                <b>Trước buổi kiểm tra 19/12:</b> có thời gian thì làm trước bài của các ngày sau, theo thứ tự nào cũng được.
              </span>
            </p>
          )}

          {groups.map((g) => (
            <section key={g.id} aria-label={g.title} className="space-y-2.5" data-group={g.id}>
              {(g.id !== 'other' || g.day.tasks.length > 0) && <h3 className="text-sm font-semibold text-muted-foreground">{g.title}</h3>}
              {g.id !== 'other' && <ChapterRow track={g.id} store={store} />}
              {g.day.tasks.length > 0 && <DayTasks day={g.day} ctx={ctx} nextId={nextId} />}
            </section>
          ))}
        </section>

        {ahead && (
          <section aria-labelledby="ahead" className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="ahead" className="flex items-center gap-1.5 text-sm font-semibold text-primary">
                <FastForward className="size-4" aria-hidden /> Xong bài hôm nay · học vượt sang {formatDay(ahead.date)}
              </h2>
              <Link to={`/lo-trinh/${ahead.date}`} className="text-sm font-medium text-primary hover:underline">
                Mở ngày này
              </Link>
            </div>
            <p className="text-xs text-muted-foreground">Không bắt buộc. Học xong ngày này thì ngày sau nữa tự mở.</p>
            <DayTasks day={ahead} ctx={ctx} nextId={nextId} />
          </section>
        )}
      </div>

      <aside>
        <PathPanel />
      </aside>
    </div>
  );
}

const GROUPS = [
  { id: 'grammar', title: 'Chặng Ngữ pháp' },
  { id: 'vocab', title: 'Chặng Từ vựng' },
  { id: 'other', title: 'Luyện thi và ôn lại' },
] as const;

const VOCAB_KINDS: TaskKind[] = ['vocab-new', 'vocab-review', 'vocab-active', 'vocab-translate', 'wordform-week', 'reading-short'];
const GRAMMAR_KINDS: TaskKind[] = ['grammar-mcq', 'translate-dialogue', 'gapfill', 'grammar-weak'];
const groupOf = (kind: TaskKind) => (VOCAB_KINDS.includes(kind) ? 'vocab' : GRAMMAR_KINDS.includes(kind) ? 'grammar' : 'other');
