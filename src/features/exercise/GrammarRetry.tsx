import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { McqRunner } from '@/features/daily/McqRunner';
import { readWrong, recordAnswer } from '@/lib/practice-daily';
import { masteredRules, weakRules, type GrammarRule } from './review';

/** The grammar rules answered wrong in the mixed sets, practised again with new sentences (3 per rule). */
export function GrammarRetry() {
  const [practising, setPractising] = useState<GrammarRule[] | null>(null);
  const weak = weakRules(readWrong());

  if (practising)
    return (
      <div className="max-w-3xl space-y-3">
        <Button variant="ghost" onClick={() => setPractising(null)}>
          ← Danh sách ngữ pháp sai
        </Button>
        <McqRunner
          items={practising.flatMap((r) => r.items)}
          doneText="Đạt yêu cầu — đã luyện xong. Quy tắc còn sai vẫn nằm trong danh sách."
          onFinish={() => {
            for (const r of masteredRules(practising, readWrong())) for (const id of r.from) recordAnswer(id, true);
          }}
        />
      </div>
    );

  if (!weak.length)
    return <p className="max-w-3xl rounded-xl border bg-card p-5 text-muted-foreground">Chưa có ngữ pháp nào bị sai. Làm Đề 1 hoặc Đề 2, câu ngữ pháp sai sẽ được gom vào đây.</p>;

  return (
    <div className="max-w-3xl space-y-4">
      <ul className="divide-y rounded-xl border bg-card">
        {weak.map((r) => (
          <li key={r.id} className="px-4 py-3">
            <p className="font-medium">{r.title}</p>
            <p className="text-sm text-muted-foreground">{r.tip}</p>
          </li>
        ))}
      </ul>
      <Button onClick={() => setPractising(weak)}>
        Luyện lại {weak.length} ngữ pháp ({weak.length * 3} câu mới)
      </Button>
    </div>
  );
}
