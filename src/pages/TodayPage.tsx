import { ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CafeHome, type ReceiptLine } from '@/features/cafe/CafeHome';
import { useDashboardSummary } from '@/features/dashboard/api';
import { ChapterRow } from '@/features/path/ChapterRow';
import { TRACKS } from '@/features/path/PathPanel';
import { usePath } from '@/features/path/usePath';
import { useProfile } from '@/features/profile/api';
import { DailyGoalReminder } from '@/features/review/DailyGoalReminder';
import { DayTasks, TaskCard } from '@/features/roadmap/DayTasks';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { daysToExam, trackState, type PathStore } from '@/lib/path';
import { DAYS, START, TARGET_BAND, dayByDate, formatDay, todayKey, type Task, type TaskKind } from '@/lib/roadmap/plan';
import { backlog, dayStatus, isStartable, lessonsOf, isDone, nextOpenDay, tasksOf } from '@/lib/roadmap/progress';
import { dueCount } from '@/lib/wordform-srs';

/**
 * /dashboard — the home page: the café with the grammar question of the day and the day's plan as a receipt; under it the same plan with
 * everything there is to do with a task, and the way to the target band.
 */
export default function TodayPage() {
  const ctx = useRoadmapContext();
  const store = usePath();
  const profile = useProfile();
  const today = useToday();
  const day = dayByDate(today) ?? (today < START ? DAYS[0]! : DAYS[DAYS.length - 1]!);
  const s = dayStatus(day, ctx);
  const allOwed = backlog(ctx);
  const owed = allOwed.slice(0, 6);
  const todayLessonsDone = lessonsOf(day).every((t) => isDone(t, ctx));
  const ahead = allOwed.length === 0 && todayLessonsDone ? nextOpenDay(ctx) : undefined;
  // The single next step: the first task that can be opened now, in the order the page lists them.
  const next = [...owed, ...day.tasks.map((task) => ({ day, task })), ...(ahead ? ahead.tasks.map((task) => ({ day: ahead, task })) : [])].find(({ day: d, task }) => isStartable(task, d, ctx));
  const nextId = next?.task.id ?? '';
  const streak = useDashboardSummary().data?.streak ?? 0;
  const wordFormDue = dueCount(today);
  const [owedOpen, setOwedOpen] = useState(false);

  const groups = GROUPS.map((g) => ({ ...g, day: { ...day, tasks: day.tasks.filter((t) => groupOf(t.kind) === g.id) } }));
  const lines: ReceiptLine[] = tasksOf(day, ctx)
    .filter((t) => t.kind !== 'rest')
    .map((t) => ({ id: t.id, label: shortTitle(t), minutes: t.minutes, done: isDone(t, ctx), to: isStartable(t, day, ctx) || isDone(t, ctx) ? t.href : undefined }));

  return (
    <div data-testid="today">
      <CafeHome
        key={today}
        date={today}
        name={profile.data?.display_name ?? undefined}
        streak={streak}
        lines={lines}
        next={
          next && {
            to: next.task.href!,
            label: next.day.date < today ? 'Làm việc còn nợ' : next.day.date > day.date ? 'Học vượt' : 'Học tiếp',
            note: next.day === day ? undefined : `${shortTitle(next.task)}, ${formatDay(next.day.date)}`,
          }
        }
        after={day.tasks.some((t) => t.kind === 'rest') ? 'Hôm nay không có bài.' : 'Nghỉ ngơi đi, mai gặp lại.'}
        owed={allOwed.length}
        onOwed={() => setOwedOpen(true)}
      />

      <div className="grid items-start gap-x-16 gap-y-10 px-4 py-9 sm:px-6 lg:px-[3.4%] xl:grid-cols-[minmax(0,1fr)_312px]">
        <section aria-labelledby="today-tasks" className="min-w-0 max-w-[1100px]">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 id="today-tasks" className="text-2xl font-bold tracking-tight">
              Việc hôm nay {day.date !== today && `(${formatDay(day.date)})`}
            </h2>
            <p className="text-sm text-muted-foreground tabular-nums">
              Xong {s.done}/{s.total}
            </p>
          </div>

          {allOwed.length > 0 && (
            <details id="viec-con-no" className="mt-5 scroll-mt-16 border-t-2 border-warning pt-3" open={owedOpen} onToggle={(e) => setOwedOpen(e.currentTarget.open)}>
              <summary className="cursor-pointer font-bold text-warning">Còn {allOwed.length} việc từ những ngày trước</summary>
              <ul className="mt-1 divide-y">
                {owed.map(({ day: d, task }) => (
                  <li key={task.id}>
                    <TaskCard task={task} day={d} ctx={ctx} compact flat showDate={formatDay(d.date)} emphasis={task.id === nextId ? 'next' : 'quiet'} />
                  </li>
                ))}
              </ul>
              {allOwed.length > owed.length && <p className="mt-2 text-sm text-muted-foreground">Còn {allOwed.length - owed.length} việc nữa, xem ở Lộ trình.</p>}
            </details>
          )}

          {groups.map((g) => (
            <section key={g.id} aria-label={g.title} className="mt-7" data-group={g.id}>
              {g.id !== 'other' ? <ChapterRow track={g.id} title={g.title} store={store} /> : g.day.tasks.length > 0 && <h3 className="border-b-2 border-foreground/80 pb-2 font-bold">{g.title}</h3>}
              {g.day.tasks.length > 0 && <DayTasks day={g.day} ctx={ctx} nextId={nextId} flat />}
              {g.id === 'vocab' && wordFormDue > 0 && (
                <Link to="/word-form-on-lai" className="flex items-center justify-between gap-3 border-t py-4 text-[15px] hover:underline" data-testid="wordform-due">
                  <span>
                    <b>Ôn lại word form:</b> {wordFormDue} câu từng sai ngay lần đầu, đến hạn ôn hôm nay.
                  </span>
                  <ArrowRight className="size-4 shrink-0" aria-hidden />
                </Link>
              )}
            </section>
          ))}

          {ahead && (
            <section aria-labelledby="ahead" className="mt-9">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-foreground/80 pb-2">
                <h3 id="ahead" className="font-bold">
                  Học vượt sang {formatDay(ahead.date)}
                </h3>
                <Link to={`/lo-trinh/${ahead.date}`} className="text-sm font-medium text-primary hover:underline">
                  Mở ngày này
                </Link>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Không bắt buộc. Học xong ngày này thì ngày sau nữa tự mở.</p>
              <DayTasks day={ahead} ctx={ctx} nextId={nextId} flat />
            </section>
          )}
        </section>

        <aside className="grid gap-9 sm:grid-cols-2 xl:grid-cols-1">
          <DailyGoalReminder />
          <ToBand store={store} />
        </aside>
      </div>
    </div>
  );
}

/** Today's date; a page left open overnight has the new day's question and plan in the morning. */
function useToday() {
  const [today, set] = useState(() => todayKey());
  useEffect(() => {
    const look = () => set(todayKey());
    const t = setInterval(look, 60_000);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', look);
    };
  }, []);
  return today;
}

/** How far it is to the target band; the chapters themselves are on /lo-trinh. */
function ToBand({ store }: { store: PathStore }) {
  const tracks = TRACKS.map((t) => ({ ...t, ...trackState(t.chapters, store) }));
  // each track is half of the way
  const overall = Math.floor(tracks.reduce((n, t) => n + t.pct, 0) / tracks.length);
  return (
    <section aria-labelledby="to-band" data-testid="path-panel">
      <h2 id="to-band" className="border-b-2 border-foreground/80 pb-2 font-bold">
        Đường tới Band {TARGET_BAND.toFixed(1)}
      </h2>
      <p className="mt-3 flex items-baseline gap-2.5">
        <span className="text-4xl font-bold tabular-nums tracking-tight" data-testid="path-overall">
          {overall}%
        </span>
        <span className="text-sm text-muted-foreground">còn {daysToExam(todayKey())} ngày đến 15/04/2027</span>
      </p>
      <dl className="mt-3 space-y-3">
        {tracks.map((t) => (
          <div key={t.id} data-track={t.id}>
            <div className="flex justify-between text-sm">
              <dt className="font-medium">{t.title}</dt>
              <dd className="text-muted-foreground tabular-nums">
                {t.done}/{t.total} chương
              </dd>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-sm bg-foreground/10" role="progressbar" aria-label={`Chặng ${t.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.pct}>
              <div className="h-full bg-primary" style={{ width: `${t.pct}%` }} />
            </div>
          </div>
        ))}
      </dl>
      <Link to="/lo-trinh" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        Xem lộ trình <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

/** "Câu đục lỗ Writing & Speaking · 5 câu" is too long for one line of the receipt. */
const shortTitle = (t: Task) => (t.title.length > 26 ? t.title.split(' · ')[0]! : t.title);

const GROUPS = [
  { id: 'grammar', title: 'Ngữ pháp' },
  { id: 'vocab', title: 'Từ vựng' },
  { id: 'other', title: 'Luyện thi và ôn lại' },
] as const;

const VOCAB_KINDS: TaskKind[] = ['vocab-new', 'vocab-review', 'vocab-active', 'vocab-translate', 'wordform-week', 'reading-short'];
const GRAMMAR_KINDS: TaskKind[] = ['grammar-mcq', 'translate-dialogue', 'gapfill', 'grammar-weak', 'grammar-ways'];
const groupOf = (kind: TaskKind) => (VOCAB_KINDS.includes(kind) ? 'vocab' : GRAMMAR_KINDS.includes(kind) ? 'grammar' : 'other');
