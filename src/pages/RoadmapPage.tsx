import { CalendarDays, Flag, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PathPanel } from '@/features/path/PathPanel';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { topicById } from '@/lib/grammar/drills';
import { PHASES, TARGET_BAND, WEEKS, WEEKDAY_VI, daysOfWeek, formatDay, toDate, todayKey, type Week } from '@/lib/roadmap/plan';
import { dayLock, dayStatus, type Context, type DayStatus } from '@/lib/roadmap/progress';
import { cn } from '@/lib/utils';

/** /lo-trinh — the two tracks (grammar, vocabulary) toward the target band; the day-by-day calendar is folded below. */
export default function RoadmapPage() {
  const ctx = useRoadmapContext();
  const today = todayKey();
  const nowWeek = [...WEEKS].reverse().find((w) => w.start <= today) ?? WEEKS[0]!;

  return (
    <div className="space-y-6">
      <header className="rounded-2xl border bg-card p-5">
        <p className="text-sm font-medium text-muted-foreground">Lộ trình mới từ 12/12 · tính lại từ 0%</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Đường tới IELTS {TARGET_BAND.toFixed(1)}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Ngữ pháp và từ vựng là hai chặng riêng. Qua bài kiểm tra của chương (đúng từ 50%) là mở chương sau, không phải đợi ngày. Ngày ghi trên mỗi chương là mốc nên xong để còn năm tuần cuối (từ 08/03) luyện đề.
        </p>
      </header>

      <PathPanel wide />

      <details className="rounded-xl border bg-card p-4">
        <summary className="cursor-pointer font-semibold">Lịch bài theo ngày</summary>
        <div className="mt-4 space-y-6">
      {PHASES.map((p) => (
        <section key={p.id} aria-labelledby={`phase-${p.id}`}>
          <h2 id={`phase-${p.id}`} className="mb-2 flex items-center gap-2 text-lg font-semibold">
            <Flag className="size-4 text-muted-foreground" aria-hidden /> {p.name}
          </h2>
          <div className="divide-y rounded-xl border bg-card">
            {WEEKS.filter((w) => w.phase === p.id).map((w) => (
              <WeekRow key={w.n} week={w} ctx={ctx} today={today} current={w.n === nowWeek.n} />
            ))}
          </div>
        </section>
      ))}
        </div>
      </details>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CalendarDays className="size-3.5" aria-hidden /> Tiến độ lưu trong trình duyệt này (cùng chỗ với điểm ngữ pháp và Passage 3). Từ vựng được đọc từ Sổ từ.
      </p>
    </div>
  );
}

const CHIP: Record<DayStatus['state'], string> = {
  done: 'bg-success text-success-foreground border-success',
  partial: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-500/40',
  missed: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-500/10 dark:text-rose-200 dark:border-rose-500/40',
  today: 'bg-primary text-primary-foreground border-primary',
  future: 'bg-card text-muted-foreground border-border',
  empty: 'bg-muted text-muted-foreground border-transparent',
};
const STATE_LABEL: Record<DayStatus['state'], string> = { done: 'xong', partial: 'làm dở', missed: 'chưa làm', today: 'hôm nay', future: 'ngày sau', empty: 'nghỉ' };

function WeekRow({ week, ctx, today, current }: { week: Week; ctx: Context; today: string; current: boolean }) {
  const days = daysOfWeek(week.n);
  const end = days[days.length - 1]!.date;
  const grammar = week.grammar?.map((g) => topicById(g)?.title_vi).join(' · ');
  return (
    <div className={cn('grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center', current && 'bg-primary/5')} data-week={week.n}>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">
          {week.n === 0 ? 'Tuần 0' : `Tuần ${week.n}`} · {formatDay(week.start)} – {formatDay(end)}
        </p>
        <p className="font-semibold">{week.title}</p>
        <p className="text-sm text-muted-foreground">{week.focus}</p>
        {(grammar || week.skill || week.frames) && (
          <p className="mt-1 text-xs text-muted-foreground">
            {grammar && <>Ngữ pháp: {grammar}</>}
            {week.skill && <>Reading: {week.skill.name}</>}
            {week.frames && <> · Writing: {week.frames.join(', ')}</>}
          </p>
        )}
      </div>
      <ol className="flex gap-1.5" aria-label={`Các ngày tuần ${week.n}`}>
        {days.map((d) => {
          const s = dayStatus(d, ctx, today);
          const date = toDate(d.date);
          return (
            <li key={d.date}>
              <Link
                to={`/lo-trinh/${d.date}`}
                title={`${formatDay(d.date)} · ${STATE_LABEL[s.state]}${s.total ? ` · ${s.done}/${s.total} việc` : ''}${d.note ? ` · ${d.note}` : ''}`}
                className={cn('flex h-12 w-11 flex-col items-center justify-center rounded-lg border text-xs font-semibold tabular-nums transition hover:ring-2 hover:ring-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', CHIP[s.state], d.light && s.state === 'future' && 'border-dashed')}
              >
                <span className="text-xs font-medium opacity-80">{WEEKDAY_VI[d.weekday]}</span>
                {s.state === 'future' && dayLock(d, ctx, today) ? (
                  <span className="flex items-center gap-0.5">
                    {date.getDate()}
                    <Lock className="size-2.5 opacity-60" aria-hidden />
                  </span>
                ) : (
                  <span>{date.getDate()}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
