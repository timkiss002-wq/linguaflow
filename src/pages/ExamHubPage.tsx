import { CalendarDays, CheckCircle2, Circle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { EXAM_DAY, EXAM_DAYS, stillWrong } from '@/lib/exam';
import { dayByDate, daysBetween, formatDay, todayKey } from '@/lib/roadmap/plan';
import { isDone } from '@/lib/roadmap/progress';
import { cn } from '@/lib/utils';

/** /on-thi — the exam sprint at a glance: days left, every day's tasks and what is still wrong. */
export default function ExamHubPage() {
  const ctx = useRoadmapContext();
  const today = todayKey();
  const left = daysBetween(today, EXAM_DAY);
  return (
    <div className="space-y-6">
      <PageHeader
        title="Ôn thi Speaking + Writing · 19/12"
        description="Mỗi ngày (cả cuối tuần): dịch trọn 1 bài Writing, 1 phần của chủ đề Speaking, 1 nhóm cụm từ. Sai câu nào gõ lại ngay; câu sai được giữ lại để dịch lại trước ngày thi."
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Còn lại</p>
          <p className="text-2xl font-bold tabular-nums">{left > 0 ? `${left} ngày` : left === 0 ? 'Hôm nay thi!' : 'Đã thi'}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Câu Writing còn sai</p>
          <p className="text-2xl font-bold tabular-nums">{stillWrong('w:').length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-xs text-muted-foreground">Cụm từ còn sai</p>
          <p className="text-2xl font-bold tabular-nums">{stillWrong('p:').length}</p>
        </div>
      </div>
      <ol className="space-y-2">
        {EXAM_DAYS.map((d) => {
          const tasks = (dayByDate(d)?.tasks ?? []).filter((t) => t.kind.startsWith('exam-'));
          return (
            <li key={d} className={cn('rounded-xl border bg-card p-3', d === today && 'border-primary ring-1 ring-primary/30')}>
              <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold">
                <CalendarDays className="size-4 text-muted-foreground" aria-hidden /> {formatDay(d)}
                {d === today && <span className="rounded-full bg-primary px-2 text-xs text-primary-foreground">hôm nay</span>}
              </p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <Link to={t.href!} className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-muted">
                      {isDone(t, ctx) ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="xong" /> : <Circle className="size-4 shrink-0 text-input" aria-label="chưa xong" />}
                      {t.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
