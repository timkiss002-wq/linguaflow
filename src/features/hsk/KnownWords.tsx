import { Plus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { useImportWords, useVocabulary } from '@/features/vocabulary/api';
import { toUserMessage } from '@/lib/errors';
import type { HskBook, HskLevel } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';
import { knownRows, zhTerms } from './notebook';

/** The words of the exam the road does not teach, because the learner knew them before. A forgotten one can be learnt after all. */
export function KnownWords({ book, levels }: { book: HskBook; levels: HskLevel[] }) {
  const vocab = useVocabulary();
  const add = useImportWords();
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const have = zhTerms(vocab.data ?? []);
  const toggle = (hz: string) =>
    setChosen((old) => {
      const next = new Set(old);
      if (!next.delete(hz)) next.add(hz);
      return next;
    });
  const save = () => {
    const rows = levels.flatMap((l) => knownRows(book.known[l].filter((w) => chosen.has(w.hz)), l));
    add.mutate(
      { rows, language: 'zh' },
      {
        onSuccess: () => {
          setChosen(new Set());
          toast.success(`Đã đưa ${rows.length} từ vào Sổ từ, học ở trang Ôn tập.`);
        },
        onError: (e) => toast.error(toUserMessage(e)),
      },
    );
  };
  return (
    <section aria-labelledby="zh-known" className="space-y-3">
      <h2 id="zh-known" className="font-semibold">
        Từ coi như bạn đã biết
      </h2>
      <p className="text-sm text-muted-foreground">Có trong đề thi nhưng lộ trình không dạy lại: từ HSK1–3 bản cũ và những từ bạn đã tích là thuộc trong sheet. Từ nào quên thì bấm vào rồi đưa vào Sổ từ để học lại.</p>
      {levels.map((l) => (
        <details key={l} className="rounded-xl border bg-card" data-testid={`known-${l}`}>
          <summary className="cursor-pointer p-3 font-medium">
            {l === 3 ? 'HSK1–3' : `HSK${l}`} · {book.known[l].length} từ
          </summary>
          <div className="flex flex-wrap gap-1.5 border-t p-3" lang="zh">
            {book.known[l].map((w) => (
              <button
                key={w.hz}
                type="button"
                title={`${w.py} · ${w.vi}`}
                aria-pressed={chosen.has(w.hz)}
                disabled={have.has(w.hz)}
                onClick={() => toggle(w.hz)}
                className={cn('rounded-lg border px-2 py-0.5 text-base', chosen.has(w.hz) ? 'border-primary bg-primary text-primary-foreground' : 'hover:border-primary', have.has(w.hz) && 'cursor-default opacity-50')}
              >
                {w.hz}
              </button>
            ))}
          </div>
        </details>
      ))}
      {chosen.size > 0 && (
        <Button onClick={save} disabled={add.isPending} className="sticky bottom-20 shadow-lift sm:bottom-4">
          <Plus /> Đưa {chosen.size} từ vào Sổ từ để học lại
        </Button>
      )}
    </section>
  );
}
