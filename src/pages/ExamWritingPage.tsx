import { Check, CheckCircle2, Clock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ExamRunner, type KeyedLine } from '@/features/exam/ExamRunner';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { EssayQuestion } from '@/features/writing-daily/parts';
import { essayLine, essayLineKey, examEssay, stillWrong } from '@/lib/exam';
import { practicePassed } from '@/lib/practice/results';
import type { Essay } from '@/lib/writing-daily';

export const essayLines = (e: Essay): KeyedLine[] =>
  e.paras.flatMap((para, p) => para.lines.map((l, i) => ({ key: essayLineKey(e, p, i), role: `${para.label} · ${l.r}`, vi: l.vi, en: l.en })));

export function EssayText({ essay }: { essay: Essay }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed" lang="en">
      {essay.paras.map((p) => (
        <p key={p.label}>
          <span className="mr-1 text-xs font-medium text-muted-foreground">[{p.label}]</span>
          {p.lines.map((l) => l.en[0]).join(' ')}
        </p>
      ))}
    </div>
  );
}

const INTRO = <>Đợt ôn thi đến 19/12: dịch trọn một bài mỗi ngày theo đúng template của lớp. Câu nào sai phải gõ lại câu đúng ngay; câu sai được giữ lại để dịch lại vào 16/12 và 18/12.</>;

/** /on-thi/writing/:date — the day's exam essay in full, or (16/12, 18/12) the sentences still wrong. */
export default function ExamWritingPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="exam-writing" title="Ôn thi Writing" intro={INTRO} empty="Không có bài Writing ôn thi vào ngày này.">
      {({ task, save }) => (task.exam?.redo ? <Redo save={save} done={practicePassed(task.id)} /> : <Full essayId={task.exam!.essay!} save={save} done={practicePassed(task.id)} />)}
    </PracticeShell>
  );
}

type Save = (score: number, total: number, answers?: unknown, passed?: boolean) => void;

function Full({ essayId, save, done }: { essayId: string; save: Save; done: boolean }) {
  const essay = examEssay(essayId)!;
  const lines = useMemo(() => essayLines(essay), [essay]);
  const [start] = useState(() => Date.now());
  const [secs, setSecs] = useState<number | null>(null);
  return (
    <div className="space-y-5">
      <EssayQuestion essay={essay} />
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        <Clock className="size-4" aria-hidden /> Thi thật: Task {essay.task} có {essay.task === 1 ? '20' : '40'} phút. Dưới mỗi câu có chữ cái đầu của từng từ; cần thì xem gợi ý đủ.
      </p>
      <ExamRunner
        key={essay.id}
        lines={lines}
        hint="initials"
        onFinish={(score, total) => {
          save(score, total, undefined, true);
          setSecs(Math.round((Date.now() - start) / 1000));
        }}
      />
      {(done || secs !== null) && (
        <section className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold">
            <CheckCircle2 className="size-4 text-success" aria-hidden /> Bài hoàn chỉnh{secs !== null && ` · ${Math.floor(secs / 60)} phút ${secs % 60} giây`}
          </h2>
          <EssayText essay={essay} />
        </section>
      )}
    </div>
  );
}

function Redo({ save, done }: { save: Save; done: boolean }) {
  const lines = useMemo<KeyedLine[]>(
    () =>
      stillWrong('w:').flatMap((k) => {
        const x = essayLine(k);
        return x ? [{ key: k, role: `${x.essay.topic} · ${x.para.label} · ${x.line.r}`, vi: x.line.vi, en: x.line.en }] : [];
      }),
    [],
  );
  useEffect(() => {
    if (!lines.length && !done) save(0, 0, undefined, true);
  }, [lines.length, done, save]);
  if (!lines.length)
    return (
      <p className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/5 p-4 text-sm">
        <CheckCircle2 className="size-5 text-success" aria-hidden /> Không còn câu nào sai trong các bài Writing ôn thi.
      </p>
    );
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{lines.length} câu còn sai, câu sai nhiều lần nhất ở trước. Không có gợi ý chữ cái — như thi thật.</p>
      <ExamRunner lines={lines} hint="none" onFinish={(s, t) => save(s, t, undefined, true)} />
      {done && (
        <p className="flex items-center gap-1.5 text-sm text-success">
          <Check className="size-4" aria-hidden /> Đã xong hôm nay
        </p>
      )}
    </div>
  );
}
