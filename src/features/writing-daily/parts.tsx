import { Flame, Star, TrendingUp } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { todayKey } from '@/lib/roadmap/plan';
import { LEVELS, LEVEL_MIN_DAYS, LEVEL_UP, levelOn, mondayOf, rankOf, totalPoints, weekScore, writingStreak, type Essay, type Figure } from '@/lib/writing-daily';

/** The data of a Task 1 question (a table, the steps of a process, a map before / after), in place of the picture. */
export function EssayFigure({ figure }: { figure: Figure }) {
  if (figure.kind === 'table')
    return (
      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <caption className="bg-muted/60 px-3 py-1.5 text-left text-xs font-medium text-muted-foreground">{figure.title}</caption>
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5 text-left font-medium" />
              {figure.cols.map((c) => (
                <th key={c} className="px-3 py-1.5 text-right font-medium">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y">
            {figure.rows.map((r) => (
              <tr key={String(r[0])}>
                <td className="px-3 py-1.5 font-medium">{r[0]}</td>
                {r.slice(1).map((v, i) => (
                  <td key={i} className="px-3 py-1.5 text-right tabular-nums">
                    {v}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  if (figure.kind === 'steps')
    return (
      <div className="rounded-lg border p-3 text-sm">
        <p className="mb-1.5 text-xs font-medium text-muted-foreground">{figure.title}</p>
        <ol className="flex flex-wrap items-center gap-1.5">
          {figure.items.map((s, i) => (
            <li key={s} className="flex items-center gap-1.5">
              <span className="rounded-md bg-muted px-2 py-1">
                <b className="tabular-nums">{i + 1}.</b> {s}
              </span>
              {i < figure.items.length - 1 && <span className="text-muted-foreground">→</span>}
            </li>
          ))}
        </ol>
      </div>
    );
  return (
    <div className="grid gap-2 text-sm sm:grid-cols-2">
      {(['before', 'after'] as const).map((k) => (
        <div key={k} className="rounded-lg border p-3">
          <p className="mb-1 text-xs font-medium text-muted-foreground">{k === 'before' ? 'Trước' : 'Sau'}</p>
          <ul className="list-disc space-y-0.5 pl-4">
            {figure[k].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function EssayQuestion({ essay }: { essay: Essay }) {
  return (
    <section className="space-y-3 rounded-xl border bg-card p-4" aria-label="Đề bài">
      <p className="text-xs font-medium text-muted-foreground">
        Task {essay.task} · {essay.topic} · band {essay.band}
      </p>
      <p className="font-semibold leading-snug" lang="en">
        {essay.prompt}
      </p>
      {essay.figure && <EssayFigure figure={essay.figure} />}
    </section>
  );
}

/** Level of the week, how close the week is to the next level, points, rank and the Writing streak. */
export function LevelCard({ date = todayKey() }: { date?: string }) {
  const today = todayKey();
  const level = levelOn(date, today);
  const week = weekScore(mondayOf(date));
  const points = totalPoints();
  const rank = rankOf(points);
  const streak = writingStreak(today);
  const pct = Math.round(week.rate * 100);
  return (
    <section className="grid gap-3 sm:grid-cols-3" aria-label="Cấp độ và điểm thưởng">
      <div className="rounded-xl border bg-card p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <TrendingUp className="size-3.5" aria-hidden /> Cấp độ tuần này
        </p>
        <p className="mt-1 text-lg font-bold">
          Cấp {level.n}/{LEVELS.length}
        </p>
        <p className="text-xs text-muted-foreground">{level.name}</p>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-xs font-medium text-muted-foreground">Tuần này: đúng ngay lần đầu</p>
        <p className="mt-1 text-lg font-bold tabular-nums">
          {week.total ? `${pct}%` : '—'} <span className="text-xs font-normal text-muted-foreground">· {week.days} ngày Writing</span>
        </p>
        <Progress value={pct} className="mt-1 h-1.5" label="Tiến độ lên cấp" />
        <p className="mt-1 text-xs text-muted-foreground">
          {level.n < LEVELS.length ? `Cần ≥ ${LEVEL_UP * 100}% trong ít nhất ${LEVEL_MIN_DAYS} ngày để tuần sau lên cấp ${level.n + 1}.` : 'Đã ở cấp cao nhất.'}
        </p>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Star className="size-3.5" aria-hidden /> Điểm thưởng (Writing + Speaking)
        </p>
        <p className="mt-1 text-lg font-bold tabular-nums">
          {points} điểm · {rank.icon} {rank.name}
        </p>
        {rank.next && (
          <>
            <Progress value={((points - rank.min) / (rank.next.min - rank.min)) * 100} className="mt-1 h-1.5" label="Tiến độ hạng tiếp theo" />
            <p className="mt-1 text-xs text-muted-foreground">
              Còn {rank.next.min - points} điểm lên {rank.next.icon} {rank.next.name}
            </p>
          </>
        )}
        <p className="mt-1 flex items-center gap-1 text-xs font-medium text-warm-foreground">
          <Flame className="size-3.5" aria-hidden /> Chuỗi Writing {streak} ngày
        </p>
      </div>
    </section>
  );
}
