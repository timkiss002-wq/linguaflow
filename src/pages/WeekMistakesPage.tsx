import { ArrowRight, CalendarClock, CheckCircle2, Check } from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { WeakPoints } from '@/features/daily/WeakPoints';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { useRoadmapContext } from '@/features/roadmap/useRoadmap';
import { practicePassed } from '@/lib/practice/results';
import { formatDay } from '@/lib/roadmap/plan';
import { backlog } from '@/lib/roadmap/progress';
import { sectionByKey } from '@/lib/speaking';
import { dueOn } from '@/lib/speaking/srs';
import { weekMistakeItems, weekReviewRunKey, weekdaysBefore } from '@/lib/week-review';

const INTRO = (
  <>
    Cuối tuần không học bài mới. Hôm nay: <b>làm lại các câu sai trong tuần</b> (dịch hội thoại, Writing, Speaking) cho đến khi đúng, xem lại điểm ngữ pháp hay sai, rồi{' '}
    <b>làm bù</b> những việc còn thiếu.
  </>
);

/** /on-tap-tuan/:date — Saturday / Sunday: redo the week's wrong sentences, see the weak grammar points and what is owed. */
export default function WeekMistakesPage() {
  const { date = '' } = useParams();
  const ctx = useRoadmapContext();
  const items = useMemo(() => weekMistakeItems(date), [date]);
  const days = weekdaysBefore(date);
  const owed = backlog(ctx);

  return (
    <PracticeShell date={date} kind="week-mistakes" title="Xem lại lỗi sai trong tuần" intro={INTRO} empty="Bài ôn lỗi sai có vào thứ Bảy và Chủ nhật.">
      {({ task, save }) => (
        <div className="space-y-6">
          <section className="space-y-2" aria-labelledby="redo">
            <h2 id="redo" className="text-sm font-semibold">
              1 · Câu sai trong tuần <span className="font-normal text-muted-foreground">({formatDay(days[0]!)} – {formatDay(days[4]!)})</span>
            </h2>
            {items.length ? (
              <WriteRunner key={date} items={items} mode="translate" heading={`${items.length} câu sai cần làm lại`} onFinish={(s, t, a, passed) => save(s, t, a, passed)} storageKey={weekReviewRunKey(date)} />
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/40 bg-success/5 p-4">
                <p className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="size-5 text-success" aria-hidden /> Không có câu nào còn sai trong tuần này.
                </p>
                {!practicePassed(task.id) && (
                  <Button size="sm" onClick={() => save(0, 0, undefined, true)}>
                    <Check /> Đánh dấu đã ôn xong
                  </Button>
                )}
              </div>
            )}
          </section>

          <section className="space-y-2" aria-labelledby="owed">
            <h2 id="owed" className="flex items-center gap-1.5 text-sm font-semibold">
              <CalendarClock className="size-4" aria-hidden /> 2 · Làm bù {owed.length ? `· còn ${owed.length} việc` : ''}
            </h2>
            {owed.length ? (
              <ul className="space-y-1.5">
                {owed.slice(0, 8).map(({ day, task: t }) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
                    <span>
                      <span className="mr-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">{formatDay(day.date)}</span>
                      {t.title}
                    </span>
                    {t.href && (
                      <Button asChild size="sm" variant="outline">
                        <Link to={t.href}>
                          Làm <ArrowRight />
                        </Link>
                      </Button>
                    )}
                  </li>
                ))}
                {owed.length > 8 && <li className="text-xs text-muted-foreground">và {owed.length - 8} việc khác ở trang Hôm nay.</li>}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Không còn việc nào phải làm bù.</p>
            )}
          </section>

          {dueOn(date).length > 0 && (
            <section className="space-y-2" aria-labelledby="speak-due">
              <h2 id="speak-due" className="text-sm font-semibold">
                3 · Speaking đến hạn ôn · {dueOn(date).length} câu
              </h2>
              <ul className="space-y-1.5">
                {dueOn(date).map((k) => {
                  const x = sectionByKey(k);
                  return x ? (
                    <li key={k} className="flex items-center justify-between gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
                      <span lang="en">{x.section.question}</span>
                      <Button asChild size="sm" variant="outline">
                        <Link to={`/speaking/${x.topic.id}/${x.section.id}?on-tap=1`}>
                          Ôn <ArrowRight />
                        </Link>
                      </Button>
                    </li>
                  ) : null;
                })}
              </ul>
            </section>
          )}

          <WeakPoints />
        </div>
      )}
    </PracticeShell>
  );
}
