import { ArrowRight, CalendarClock, FastForward, Flame, Layers, Map, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ProgressRing } from '@/components/ProgressRing';
import { StudyScene } from '@/components/StudyScene';
import { Button } from '@/components/ui/button';
import { useDashboardSummary, useDueToday } from '@/features/dashboard/api';
import { useProfile } from '@/features/profile/api';
import { DayTasks, TaskCard } from '@/features/roadmap/DayTasks';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { DAYS, START, TARGET, WEEKDAY_VI, daysBetween, dayByDate, daysOfWeek, formatDay, phaseOf, toDate, todayKey, weekByNumber } from '@/lib/roadmap/plan';
import { backlog, dayStatus, hrefFor, isStartable, lessonsOf, isDone, nextOpenDay, type Context, type DayStatus } from '@/lib/roadmap/progress';
import { cn } from '@/lib/utils';
import { EXAM_END } from '@/lib/exam/schedule';
import { dueCount } from '@/lib/wordform-srs';

function greeting(hour: number) {
  if (hour < 11) return 'Chào buổi sáng';
  if (hour < 14) return 'Chào buổi trưa';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/**
 * /dashboard — "Hôm nay": the day of the learning path. Unfinished work from earlier days comes first (the path is
 * linear), then today's tasks; on the right the week's focus, cards due and the countdown.
 */
export default function TodayPage() {
  const ctx = useRoadmapContext();
  const profile = useProfile();
  const due = useDueToday();
  const today = todayKey();
  const day = dayByDate(today) ?? (today < START ? DAYS[0]! : DAYS[DAYS.length - 1]!);
  const week = weekByNumber(day.week)!;
  const s = dayStatus(day, ctx);
  const owed = backlog(ctx).slice(0, 6);
  const owedTotal = backlog(ctx).length;
  const left = Math.max(0, daysBetween(today, TARGET));
  const date = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long' });
  const name = profile.data?.display_name;
  const todayLessonsDone = lessonsOf(day).every((t) => isDone(t, ctx));
  const ahead = owedTotal === 0 && todayLessonsDone ? nextOpenDay(ctx) : undefined;
  // The single next step: the first task that can be opened now, in the order the page lists them.
  const next = [...owed, ...day.tasks.map((task) => ({ day, task })), ...(ahead ? ahead.tasks.map((task) => ({ day: ahead, task })) : [])].find(({ day: d, task }) => isStartable(task, d, ctx));
  const nextId = next?.task.id ?? '';
  const streak = useDashboardSummary().data?.streak ?? 0;
  const wordFormDue = dueCount(today);

  return (
    <div className="space-y-5">
      <header className="relative overflow-hidden rounded-2xl border bg-card p-5 shadow-soft sm:p-6" data-testid="today-hero">
        <div className="grid items-center gap-5 md:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_auto_220px]">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground first-letter:uppercase">{date}</p>
            <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">{name ? `${greeting(new Date().getHours())}, ${name}` : 'Hôm nay'}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {phaseOf(day.phase).name} · Tuần {week.n}: {week.title}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {next && (
                <Button asChild size="lg" data-testid="next-task">
                  <Link to={hrefFor(next.task)!} title={next.task.title}>
                    <Play aria-hidden /> Làm việc tiếp theo
                  </Link>
                </Button>
              )}
              <Button asChild variant="ghost">
                <Link to="/lo-trinh">
                  <Map aria-hidden /> Xem cả lộ trình
                </Link>
              </Button>
            </div>
          </div>

          <div className="flex items-center gap-5 md:border-l md:pl-5">
            <ProgressRing value={s.done} max={s.total} size={84} stroke={8}>
              <span className="text-center leading-tight">
                <span className="block text-lg font-bold tabular-nums">
                  {s.done}/{s.total}
                </span>
                <span className="block text-xs text-muted-foreground">việc</span>
              </span>
            </ProgressRing>
            <div className="space-y-2">
              <p className="text-sm font-semibold">{s.total ? (s.done >= s.total ? 'Xong việc hôm nay' : `Còn ${s.total - s.done} việc hôm nay`) : 'Hôm nay nghỉ'}</p>
              <WeekStrip week={week.n} ctx={ctx} today={today} />
              <p className="inline-flex items-center gap-1.5 rounded-full bg-warm-soft px-2.5 py-0.5 text-xs font-semibold text-warm-foreground" data-testid="streak">
                <Flame className="size-3.5" aria-hidden /> Chuỗi {streak} ngày
              </p>
            </div>
          </div>

          <StudyScene className="hidden h-36 w-full xl:block" />
        </div>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          {owedTotal > 0 && (
            <section aria-labelledby="owed" className="space-y-2.5">
              <h2 id="owed" className="flex items-center gap-1.5 text-sm font-semibold text-amber-800 dark:text-amber-300">
                <CalendarClock className="size-4" aria-hidden /> Làm bù trước · còn {owedTotal} việc của những ngày trước
              </h2>
              <ul className="space-y-2.5">
                {owed.map(({ day: d, task }) => (
                  <li key={task.id}>
                    <TaskCard task={task} day={d} ctx={ctx} compact showDate={formatDay(d.date)} emphasis={task.id === nextId ? 'next' : 'quiet'} />
                  </li>
                ))}
              </ul>
              {owedTotal > owed.length && <p className="text-xs text-muted-foreground">và {owedTotal - owed.length} việc khác — xem trong Lộ trình.</p>}
            </section>
          )}
          {wordFormDue > 0 && (
            <Link to="/word-form-on-lai" className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm hover:underline dark:border-teal-500/30 dark:bg-teal-500/10" data-testid="wordform-due">
              <span>
                <b>Ôn lại word form:</b> {wordFormDue} câu từng sai ngay lần đầu đến hạn ôn hôm nay.
              </span>
              <Layers className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
          {today <= EXAM_END && (
            <Link to="/lo-trinh" className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm hover:underline dark:border-rose-500/30 dark:bg-rose-500/10" data-testid="exam-ahead">
              <span>
                <b>Trước buổi kiểm tra 19/12:</b> có thời gian thì làm trước bài của các ngày sau, theo thứ tự nào cũng được.
              </span>
              <FastForward className="size-4 shrink-0" aria-hidden />
            </Link>
          )}
          <section aria-labelledby="today-tasks" className="space-y-2.5">
            <h2 id="today-tasks" className="text-sm font-semibold">
              Việc hôm nay {day.date !== today && `(${formatDay(day.date)})`}
            </h2>
            <DayTasks day={day} ctx={ctx} nextId={nextId} />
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

        <aside className="space-y-4">
          <section className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium text-muted-foreground">Trọng tâm tuần {week.n}</p>
            <p className="mt-1 text-sm">{week.focus}</p>
          </section>
          <section className="rounded-xl border bg-card p-4">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Layers className="size-3.5" aria-hidden /> Thẻ từ cần ôn hôm nay
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{due ?? '—'}</p>
            <Link to="/review" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
              {due ? 'Ôn ngay' : 'Mở trang Ôn tập'} <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </section>
          <section className="rounded-xl border bg-card p-4">
            <p className="text-xs text-muted-foreground">Đến ngày 15/04/2027</p>
            <p className="mt-1 text-2xl font-bold tabular-nums">{left} ngày</p>
            <p className="text-xs text-muted-foreground">Mục tiêu IELTS 6.5 · Reading và Writing</p>
          </section>
        </aside>
      </div>
    </div>
  );
}

const DOT: Record<DayStatus['state'], string> = {
  done: 'bg-success text-success-foreground',
  partial: 'bg-warm-soft text-warm-foreground ring-1 ring-inset ring-warm/40',
  missed: 'bg-muted text-muted-foreground ring-1 ring-inset ring-input',
  today: 'bg-primary text-primary-foreground',
  future: 'bg-muted text-muted-foreground',
  empty: 'bg-muted/60 text-muted-foreground',
};
const DOT_LABEL: Record<DayStatus['state'], string> = { done: 'xong', partial: 'làm dở', missed: 'chưa làm', today: 'hôm nay', future: 'ngày sau', empty: 'nghỉ' };

/** The seven days of this week as small chips: how far the week has come and how much is left (goal-gradient). */
function WeekStrip({ week, ctx, today }: { week: number; ctx: Context; today: string }) {
  const days = daysOfWeek(week);
  const states = days.map((d) => dayStatus(d, ctx, today));
  const doneDays = states.filter((x) => x.state === 'done').length;
  return (
    <div>
      <ol className="flex gap-1" aria-label={`Tuần ${week}: xong ${doneDays}/${days.length} ngày`}>
        {days.map((d, i) => (
          <li key={d.date}>
            <Link
              to={`/lo-trinh/${d.date}`}
              title={`${formatDay(d.date)} · ${DOT_LABEL[states[i]!.state]}`}
              className={cn('flex size-6 items-center justify-center rounded-md text-xs sm:size-7 font-semibold tabular-nums transition hover:ring-2 hover:ring-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', DOT[states[i]!.state])}
            >
              <span className="sr-only">{WEEKDAY_VI[d.weekday]} </span>
              {toDate(d.date).getDate()}
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-1 text-xs text-muted-foreground">
        Tuần {week}: xong {doneDays}/{days.length} ngày
      </p>
    </div>
  );
}
