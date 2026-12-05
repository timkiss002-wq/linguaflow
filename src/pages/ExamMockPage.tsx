import { AlarmClock, CheckCircle2, Play } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ExamRunner } from '@/features/exam/ExamRunner';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { EssayQuestion } from '@/features/writing-daily/parts';
import { examEssay } from '@/lib/exam';
import { cn } from '@/lib/utils';
import { EssayText, essayLines } from './ExamWritingPage';

const INTRO = <>Thi thử như ngày 19/12: Task 1 trong 20 phút, rồi Task 2 trong 40 phút. Không có gợi ý. Hết giờ vẫn làm tiếp được, nhưng sẽ ghi là quá giờ.</>;

const fmt = (s: number) => `${s < 0 ? '-' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;

/** /on-thi/thi-thu/:date — timed mock: Task 1 (20 min) then Task 2 (40 min), translated without hints. */
export default function ExamMockPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="exam-mock" title="Thi thử Writing" intro={INTRO} empty="Không có bài thi thử vào ngày này.">
      {({ task, save }) => <Mock ids={task.exam!.mock!} onDone={(s, t) => save(s, t, undefined, true)} />}
    </PracticeShell>
  );
}

function Mock({ ids, onDone }: { ids: [string, string]; onDone: (score: number, total: number) => void }) {
  const essays = ids.map((id) => examEssay(id)!);
  const [part, setPart] = useState<-1 | 0 | 1 | 2>(-1);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [results, setResults] = useState<{ score: number; total: number; secs: number }[]>([]);
  useEffect(() => {
    if (part < 0 || part > 1) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [part]);
  const limit = part === 0 ? 20 * 60 : 40 * 60;
  const left = limit - Math.floor((now - startedAt) / 1000);
  const lines = useMemo(() => (part >= 0 && part <= 1 ? essayLines(essays[part]!) : []), [part, essays]);

  const begin = (p: 0 | 1) => {
    setPart(p);
    setStartedAt(Date.now());
    setNow(Date.now());
  };
  const finish = (score: number, total: number) => {
    const r = [...results, { score, total, secs: Math.floor((Date.now() - startedAt) / 1000) }];
    setResults(r);
    if (part === 0) setPart(2); // short pause screen before Task 2
    else {
      setPart(2);
      onDone(
        r.reduce((a, x) => a + x.score, 0),
        r.reduce((a, x) => a + x.total, 0),
      );
    }
  };

  if (part === -1 || (part === 2 && results.length === 1))
    return (
      <div className="space-y-3 rounded-xl border bg-card p-5">
        <p className="font-semibold">{results.length ? 'Xong Task 1 — nghỉ một chút rồi sang Task 2 (40 phút).' : 'Sẵn sàng? Task 1 có 20 phút.'}</p>
        {results[0] && (
          <p className="text-sm text-muted-foreground">
            Task 1: đúng ngay {results[0].score}/{results[0].total} câu · {fmt(results[0].secs)} {results[0].secs > 20 * 60 && '(quá giờ)'}
          </p>
        )}
        <Button autoFocus onClick={() => begin(results.length ? 1 : 0)}>
          <Play /> Bắt đầu Task {results.length ? 2 : 1}
        </Button>
      </div>
    );

  if (part === 2)
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-success/40 bg-success/5 p-4">
          <p className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="size-5 text-success" aria-hidden /> Xong bài thi thử
          </p>
          {results.map((r, i) => (
            <p key={i} className="text-sm">
              Task {i + 1}: đúng ngay {r.score}/{r.total} câu ({Math.round((r.score / Math.max(1, r.total)) * 100)}%) · {fmt(r.secs)}
              {r.secs > (i === 0 ? 20 : 40) * 60 && <b className="text-rose-600"> · quá giờ</b>}
            </p>
          ))}
          <p className="mt-1 text-xs text-muted-foreground">Câu sai đã được giữ lại, sẽ quay lại ở buổi dịch lại câu sai.</p>
        </div>
        {essays.map((e) => (
          <details key={e.id} className="rounded-xl border p-4">
            <summary className="cursor-pointer text-sm font-medium">Bài mẫu Task {e.task}</summary>
            <div className="mt-2">
              <EssayText essay={e} />
            </div>
          </details>
        ))}
      </div>
    );

  return (
    <div className="space-y-4">
      <div className={cn('sticky top-2 z-10 flex items-center justify-between rounded-xl border bg-card px-4 py-2 shadow-sm', left < 0 ? 'border-rose-400' : left < 300 && 'border-amber-400')}>
        <span className="text-sm font-medium">Task {part + 1}</span>
        <span className={cn('flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums', left < 0 ? 'text-rose-600' : left < 300 && 'text-amber-600')} aria-live="off">
          <AlarmClock className="size-5" aria-hidden /> {fmt(left)}
        </span>
      </div>
      <EssayQuestion essay={essays[part]!} />
      <ExamRunner key={essays[part]!.id} lines={lines} hint="none" onFinish={finish} />
    </div>
  );
}
