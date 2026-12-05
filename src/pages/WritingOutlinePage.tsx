import { CheckCircle2, LayoutList } from 'lucide-react';
import { useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { practicePassed } from '@/lib/practice/results';
import { ROLE_LABEL, ROLE_TIP, TYPE_LABEL, outlineById, outlineItems, outlineRunKey } from '@/lib/outline-daily';
import { dayByDate } from '@/lib/roadmap/plan';

const INTRO = (
  <>
    Chưa cần viết cả bài: mỗi ngày chỉ dựng <b>khung</b> cho một đề Task 2 — câu quan điểm, rồi <b>Main idea + Explanation</b> cho 2 đoạn thân bài, theo đúng template
    của lớp. Mỗi câu có gợi ý chữ cái đầu của từng từ.
  </>
);

/** /khung-bai/:date — the day's Writing frame: thesis + Main idea / Explanation of both body paragraphs, Việt → Anh. */
export default function WritingOutlinePage() {
  const { date = '' } = useParams();
  const set = useMemo(() => {
    const id = dayByDate(date)?.tasks.find((t) => t.kind === 'writing-outline')?.outline;
    return id ? outlineById(id) : undefined;
  }, [date]);
  const items = useMemo(() => (set ? outlineItems(set) : []), [set]);

  return (
    <PracticeShell date={date} kind="writing-outline" title="Khung bài Writing" intro={INTRO} empty="Khung bài Writing có vào các ngày từ thứ Hai đến thứ Sáu.">
      {({ task, save }) =>
        set && (
          <div className="space-y-5">
            <section className="space-y-2 rounded-xl border bg-card p-4" aria-labelledby="essay">
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <LayoutList className="size-3.5" aria-hidden /> {set.topic} · {TYPE_LABEL[set.type]}
              </p>
              <p id="essay" className="font-semibold leading-snug" lang="en">
                {set.prompt}
              </p>
              <p className="text-sm text-muted-foreground">
                Body 1: <b>{set.a}</b> (phía ít ủng hộ hơn) · Body 2: <b>{set.b}</b> (phía bạn ủng hộ)
              </p>
            </section>

            <details className="rounded-xl border bg-muted/30 p-4 text-sm">
              <summary className="cursor-pointer font-medium">Mẫu câu của từng phần</summary>
              <ul className="mt-2 space-y-1">
                {set.lines.map((l) => (
                  <li key={l.role}>
                    <span className="font-medium">{ROLE_LABEL[l.role]}:</span> <span lang="en">{ROLE_TIP[set.type][l.role]}</span>
                  </li>
                ))}
              </ul>
            </details>

            <WriteRunner key={date} items={items} mode="translate" heading={`Khung bài · ${set.topic}`} onFinish={save} storageKey={outlineRunKey(date)} />

            {practicePassed(task.id) && (
              <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4" aria-labelledby="frame">
                <h2 id="frame" className="flex items-center gap-1.5 text-sm font-semibold">
                  <CheckCircle2 className="size-4 text-success" aria-hidden /> Khung hoàn chỉnh
                </h2>
                <div className="space-y-2 text-sm leading-relaxed" lang="en">
                  <p>{set.lines[0]!.en[0]}</p>
                  <p>
                    {set.lines[1]!.en[0]} {set.lines[2]!.en[0]}
                  </p>
                  <p>
                    {set.lines[3]!.en[0]} {set.lines[4]!.en[0]}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">Muốn luyện thêm: thêm Main idea 2 (Additionally, …) cho mỗi đoạn và một câu kết In conclusion, … .</p>
              </section>
            )}
          </div>
        )
      }
    </PracticeShell>
  );
}
