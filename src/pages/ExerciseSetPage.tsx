import { useState } from 'react';
import set1 from '../../content/exercise-sets/set-1.json';
import set2 from '../../content/exercise-sets/set-2.json';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { McqRunner } from '@/features/daily/McqRunner';
import { GrammarRetry } from '@/features/exercise/GrammarRetry';
import { weakRules } from '@/features/exercise/review';
import { readWrong } from '@/lib/practice-daily';
import { practiceOf, savePractice } from '@/lib/practice/results';

const SETS = [
  { id: 'set-1', title: 'Đề 1', parts: set1.parts },
  { id: 'set-2', title: 'Đề 2', parts: set2.parts },
];

/** /bai-tap — mixed sets (grammar, synonyms/antonyms, cloze, short reading) that can be done at any time. */
export default function ExerciseSetPage() {
  const [setId, setSetId] = useState(SETS[0]!.id);
  const [partId, setPartId] = useState(SETS[0]!.parts[0]!.id);
  const [retry, setRetry] = useState(false);
  const [, setFinished] = useState(0);
  const weakCount = weakRules(readWrong()).length;
  const set = SETS.find((s) => s.id === setId)!;
  const part = set.parts.find((p) => p.id === partId)!;
  const taskId = `bai-tap:${set.id}:${part.id}`;
  const best = practiceOf(taskId);

  return (
    <div className="space-y-5 pb-6">
      <PageHeader title="Bài tập tổng hợp" description="Mỗi đề 32 câu: ngữ pháp, từ vựng, điền từ và đọc hiểu. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại câu sai." />
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn đề">
        {SETS.map((s) => (
          <Button key={s.id} variant={!retry && s.id === setId ? 'secondary' : 'ghost'} aria-pressed={!retry && s.id === setId} onClick={() => { setRetry(false); setSetId(s.id); }}>
            {s.title}
          </Button>
        ))}
        <Button variant={retry ? 'secondary' : 'ghost'} aria-pressed={retry} onClick={() => setRetry(true)}>
          Luyện lại ngữ pháp sai ({weakCount})
        </Button>
      </div>
      {retry ? (
        <GrammarRetry />
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn phần">
            {set.parts.map((p) => (
              <Button key={p.id} variant={p.id === partId ? 'default' : 'outline'} aria-pressed={p.id === partId} onClick={() => setPartId(p.id)}>
                {p.title} ({p.items.length})
              </Button>
            ))}
          </div>
          {best && (
            <p className="text-sm text-muted-foreground tabular-nums">
              Điểm cao nhất phần này: {best.best}/{best.total}
            </p>
          )}
          <div className={part.passage ? 'grid gap-4 lg:grid-cols-2' : 'max-w-3xl'}>
            {part.passage && (
              <article className="rounded-xl border bg-card p-5 lg:sticky lg:top-16 lg:self-start" lang="en">
                <h2 className="mb-2 font-semibold">{part.passageTitle}</h2>
                <p className="whitespace-pre-line leading-relaxed">{part.passage}</p>
              </article>
            )}
            <McqRunner key={taskId} items={part.items} doneText="Đạt yêu cầu — đã xong phần này." onFinish={(score, total, passed) => { savePractice(taskId, score, total, passed); setFinished((n) => n + 1); }} />
          </div>
        </>
      )}
    </div>
  );
}
