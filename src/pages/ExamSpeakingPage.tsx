import { ArrowRight, Check, CheckCircle2, Circle, Repeat } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { examSpeakingKeys } from '@/lib/roadmap/progress';
import { METHODS, STEPS, progressOf, sectionByKey, topicById } from '@/lib/speaking';
import { dueOn, learnedOn } from '@/lib/speaking/srs';
import { memorizedOf, unitsOf } from '@/lib/speaking/memorize';
import { practicePassed } from '@/lib/practice/results';
import { todayKey } from '@/lib/roadmap/plan';

const INTRO = <>5 chủ đề trước ngày 19/12, mỗi chủ đề 2 ngày: ngày 1 Part 1 + Part 2, ngày 2 Part 3. Ba ngày cuối ôn lại cả chủ đề.</>;

/** /on-thi/speaking/:date — the answers of the day (one topic's Part 1 + 2, or Part 3), or the whole-topic review. */
export default function ExamSpeakingPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="exam-speaking" title="Ôn thi Speaking" intro={INTRO} empty="Không có bài Speaking ôn thi vào ngày này.">
      {({ task, save }) => {
        const sp = task.exam!.speaking!;
        if ('learn' in sp) {
          const topic = topicById(sp.learn.topic)!;
          const keys = examSpeakingKeys(sp.learn.topic, sp.learn.part);
          return (
            <div className="space-y-4">
              <div className="rounded-xl border bg-card p-4">
                <p className="text-xs text-muted-foreground">{sp.learn.part === 'p12' ? 'Part 1 + Part 2' : 'Part 3'}</p>
                <p className="font-semibold">{topic.title}</p>
                {sp.learn.part === 'p12' && (
                  <p className="mt-1 text-sm" lang="en">
                    Cue card: {topic.cue}
                  </p>
                )}
              </div>
              <ul className="space-y-2">
                {keys.map((k) => {
                  const x = sectionByKey(k)!;
                  const pr = progressOf(topic.id, x.section.id);
                  return (
                    <li key={k}>
                      <Link to={`/speaking/${topic.id}/${x.section.id}`} className="flex items-start gap-3 rounded-xl border bg-card p-3 hover:border-primary/40">
                        {learnedOn(k) ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-label="đã xong" /> : <Circle className="mt-0.5 size-5 shrink-0 text-input" aria-label="chưa xong" />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs text-muted-foreground">
                            Part {x.section.part} · {METHODS[x.section.method].name} · {STEPS.filter((s) => pr[s.id]).length}/3 bước
                          </span>
                          <span className="block text-sm font-medium" lang="en">
                            {x.section.question}
                          </span>
                        </span>
                        <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="space-y-1.5 rounded-xl border border-dashed p-3">
                <p className="text-sm font-semibold">Sau đó: học thuộc (chữ biến mất dần)</p>
                <div className="flex flex-wrap gap-2">
                  {unitsOf(topic)
                    .filter((u) => (sp.learn.part === 'p12' ? u.part <= 2 : u.part === 3))
                    .map((u) => (
                      <Link key={u.id} to={`/speaking/${topic.id}/thuoc/${u.id}`} className="inline-flex items-center gap-1 rounded-full border bg-card px-3 py-1 text-sm hover:border-primary/40">
                        {memorizedOf(topic.id, u.id) && <CheckCircle2 className="size-3.5 text-success" aria-label="đã học thuộc" />}
                        {u.id === 'p2' ? 'Part 2 (cả bài)' : `Part ${u.part} · ${u.title.slice(0, 30)}${u.title.length > 30 ? '…' : ''}`}
                      </Link>
                    ))}
                </div>
              </div>
            </div>
          );
        }
        const due = dueOn(date < todayKey() ? date : todayKey());
        return (
          <div className="space-y-4">
            <p className="text-sm">Với mỗi chủ đề: mở "Ôn cả chủ đề", tự nói từng câu hỏi theo dàn ý (Part 1 → Part 2 → Part 3), mở câu mẫu để so. Xong thì đánh dấu đã ôn.</p>
            <ul className="space-y-2">
              {sp.review.map((id) => {
                const t = topicById(id)!;
                return (
                  <li key={id} className="flex items-center justify-between gap-3 rounded-xl border bg-card p-3">
                    <span className="text-sm font-medium">{t.title}</span>
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/speaking/${id}/on-tap-chu-de`}>
                        <Repeat /> Ôn cả chủ đề
                      </Link>
                    </Button>
                  </li>
                );
              })}
            </ul>
            {due.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">Câu đến hạn ôn ({due.length})</p>
                {due.map((k) => {
                  const x = sectionByKey(k);
                  return x ? (
                    <Link key={k} to={`/speaking/${x.topic.id}/${x.section.id}?on-tap=1`} className="block rounded-lg border bg-card px-3 py-2 text-sm hover:border-primary/40" lang="en">
                      {x.section.question}
                    </Link>
                  ) : null;
                })}
              </div>
            )}
            {!practicePassed(task.id) ? (
              <Button onClick={() => save(1, 1, undefined, true)}>
                <Check /> Đã ôn xong hôm nay
              </Button>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-success">
                <CheckCircle2 className="size-4" aria-hidden /> Đã ôn xong hôm nay
              </p>
            )}
          </div>
        );
      }}
    </PracticeShell>
  );
}
