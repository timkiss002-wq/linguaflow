import { ArrowRight, CalendarClock, CheckCircle2, Circle, Mic } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { METHODS, STEPS, progressOf, sectionByKey } from '@/lib/speaking';
import { INTERVALS, dueOn, learnedOn, stageOf } from '@/lib/speaking/srs';
import { todayKey } from '@/lib/roadmap/plan';

const INTRO = <>Mỗi ngày một câu trả lời Speaking mới (tư duy → nghe chậm gõ lại → dịch) và các câu đã học đến hạn ôn sau 1, 3, 7, 14 ngày.</>;

/** /speaking-hom-nay/:date — the day's new Speaking answer and the answers due for review. */
export default function SpeakingDayPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="speaking-daily" title="Speaking hôm nay" intro={INTRO} empty="Speaking có vào các ngày từ thứ Hai đến thứ Sáu.">
      {({ task }) => {
        const learn = task.speaking?.learn ? sectionByKey(task.speaking.learn) : undefined;
        const due = dueOn(date < todayKey() ? date : todayKey()).filter((k) => k !== task.speaking?.learn);
        const pr = learn ? progressOf(learn.topic.id, learn.section.id) : {};
        return (
          <div className="space-y-6">
            <section className="space-y-2" aria-labelledby="new">
              <h2 id="new" className="flex items-center gap-1.5 text-sm font-semibold">
                <Mic className="size-4" aria-hidden /> 1 · Câu trả lời mới
              </h2>
              {learn ? (
                <Link to={`/speaking/${learn.topic.id}/${learn.section.id}`} className="flex items-start gap-3 rounded-xl border bg-card p-4 hover:border-primary/40">
                  {learnedOn(learn.key) ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="đã xong" /> : <Circle className="mt-0.5 size-5 shrink-0 text-input" aria-label="chưa xong" />}
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted-foreground">
                      {learn.topic.title} · Part {learn.section.part} · {METHODS[learn.section.method].name}
                    </span>
                    <span className="block font-medium" lang="en">
                      {learn.section.question}
                    </span>
                    <span className="block text-xs text-muted-foreground">{STEPS.filter((s) => pr[s.id]).length}/3 bước</span>
                  </span>
                  <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              ) : (
                <p className="text-sm text-muted-foreground">Đã học hết các câu trả lời hiện có — hôm nay chỉ ôn.</p>
              )}
            </section>

            <section className="space-y-2" aria-labelledby="due">
              <h2 id="due" className="flex items-center gap-1.5 text-sm font-semibold">
                <CalendarClock className="size-4" aria-hidden /> 2 · Ôn lại đến hạn {due.length ? `· ${due.length} câu` : ''}
              </h2>
              {due.length ? (
                <ul className="space-y-2">
                  {due.map((k) => {
                    const x = sectionByKey(k);
                    if (!x) return null;
                    return (
                      <li key={k} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3">
                        <span className="min-w-0">
                          <span className="block text-xs text-muted-foreground">
                            Ôn lần {stageOf(k) + 1}/{INTERVALS.length} · {METHODS[x.section.method].name}
                          </span>
                          <span className="block text-sm font-medium" lang="en">
                            {x.section.question}
                          </span>
                        </span>
                        <Button asChild size="sm">
                          <Link to={`/speaking/${x.topic.id}/${x.section.id}?on-tap=1`}>
                            Ôn <ArrowRight />
                          </Link>
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Không có câu nào đến hạn ôn.</p>
              )}
            </section>
          </div>
        );
      }}
    </PracticeShell>
  );
}
