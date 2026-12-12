import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { McqRunner } from '@/features/daily/McqRunner';
import { readWrong, recordAnswer } from '@/lib/practice-daily';
import { masteredIds, retryItems, weakRules, type GrammarRule } from './review';
import type { Mcq } from '@/lib/practice-daily';

/** The grammar rules answered wrong in the mixed sets, practised again with new sentences (the missed questions + 3 per rule). */
export function GrammarRetry() {
  const [practising, setPractising] = useState<{ rules: GrammarRule[]; items: Mcq[] } | null>(null);
  const wrong = readWrong();
  const weak = weakRules(wrong);
  const items = weak.flatMap((r) => retryItems(r, wrong));

  if (practising)
    return (
      <div className="max-w-3xl space-y-3">
        <Button variant="ghost" onClick={() => setPractising(null)}>
          ← Danh sách ngữ pháp sai
        </Button>
        <McqRunner
          items={practising.items}
          doneText="Đạt yêu cầu — đã luyện xong. Quy tắc còn sai vẫn nằm trong danh sách."
          onFinish={() => {
            for (const id of masteredIds(practising.rules, practising.items, readWrong())) recordAnswer(id, true);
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
      <Button onClick={() => setPractising({ rules: weak, items })}>
        Luyện lại {weak.length} ngữ pháp ({items.length} câu: câu đã sai + câu mới)
      </Button>
    </div>
  );
}
