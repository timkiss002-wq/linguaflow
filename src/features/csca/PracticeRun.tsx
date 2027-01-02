import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import type { CscaQuestion } from '@/lib/csca/content';
import { QuestionCard } from './Question';

/** Exam-style questions one by one, answered and explained at once; a missed one comes back at the end. Keys: 1–4 or A–D, Enter goes on. */
export function PracticeRun({ questions, onFinish }: { questions: CscaQuestion[]; onFinish: (first: Record<string, boolean>) => void }) {
  const [queue, setQueue] = useState(questions);
  const [pos, setPos] = useState(0);
  const [picked, setPicked] = useState<number>();
  const [first, setFirst] = useState<Record<string, boolean>>({});
  const next = useRef<HTMLButtonElement>(null);
  const q = queue[pos]!;
  const shown = picked !== undefined;
  const pick = (k: number) => {
    if (shown) return;
    setPicked(k);
    if (!(q.id in first)) setFirst((f) => ({ ...f, [q.id]: k === q.a }));
    if (k !== q.a) setQueue((all) => [...all, q]);
  };
  const go = () => {
    if (pos + 1 >= queue.length) return onFinish(first);
    setPos(pos + 1);
    setPicked(undefined);
  };
  useEffect(() => {
    if (shown) next.current?.focus({ preventScroll: true });
  }, [shown]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || shown) return;
      const k = '1234'.includes(e.key) ? Number(e.key) - 1 : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && k < 4) pick(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Progress value={(pos / queue.length) * 100} className="h-1.5 flex-1" />
        <span className="tabular-nums">{pos + 1}/{queue.length}</span>
      </div>
      <Card className="space-y-4 rounded-2xl p-5 sm:p-6">
        <QuestionCard key={pos} q={q} picked={picked} onPick={pick} reveal={shown} />
        {shown && (
          <Button ref={next} className="w-full" onClick={go}>
            {picked !== q.a && 'Câu này sẽ hỏi lại ở cuối · '}Tiếp (Enter) <ArrowRight />
          </Button>
        )}
      </Card>
    </div>
  );
}
