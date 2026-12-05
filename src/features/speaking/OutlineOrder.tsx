import { Brain, CheckCircle2, RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { METHODS, shuffleOutline, type SpeakSection } from '@/lib/speaking';
import { cn } from '@/lib/utils';

/**
 * Step 1 — the thinking: the outline of the answer is shuffled; click the points in the order the answer should go.
 * A wrong click is counted (the first pass is the score) and shakes; at the end the method is explained.
 */
export function OutlineOrder({ section, onDone }: { section: SectionWithKey; onDone: (score: number, total: number) => void }) {
  const shuffled = useMemo(() => shuffleOutline(section.outline, section.key), [section]);
  const [picked, setPicked] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState<string | null>(null);
  const done = picked.length === section.outline.length;
  const m = METHODS[section.method];
  const left = shuffled.filter((p) => !picked.includes(p));

  // keyboard: press 1, 2, 3… to pick the n-th point still on the list
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!Number.isInteger(n) || n < 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      const p = left[n - 1];
      if (p) {
        e.preventDefault();
        pick(p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const pick = (p: string) => {
    if (done || picked.includes(p)) return;
    if (p === section.outline[picked.length]) {
      const next = [...picked, p];
      setPicked(next);
      setWrong(null);
      if (next.length === section.outline.length) onDone(Math.max(0, section.outline.length - misses), section.outline.length);
    } else {
      setMisses((n) => n + 1);
      setWrong(p);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Brain className="size-3.5" aria-hidden /> Phương pháp: <b className="text-foreground">{m.name}</b>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">{m.how}</p>
      </div>
      <p className="text-sm font-medium">Bấm (hoặc gõ số 1, 2, 3…) các ý theo đúng thứ tự câu trả lời nên đi:</p>
      <ol className="space-y-1.5" aria-label="Dàn ý đã xếp">
        {picked.map((p, i) => (
          <li key={p} className="flex items-start gap-2 rounded-lg border border-success/40 bg-success/5 px-3 py-2 text-sm">
            <span className="font-semibold tabular-nums">{i + 1}.</span> {p}
          </li>
        ))}
      </ol>
      {!done && (
        <ul className="grid gap-1.5" aria-label="Các ý chưa xếp">
          {left.map((p, n) => (
              <li key={p}>
                <button
                  type="button"
                  onClick={() => pick(p)}
                  className={cn('w-full rounded-lg border bg-card px-3 py-2 text-left text-sm hover:border-primary/50', wrong === p && 'border-rose-400 bg-rose-50 dark:bg-rose-500/10')}
                >
                  <kbd className="mr-2 rounded border bg-muted px-1.5 text-xs tabular-nums">{n + 1}</kbd>
                  {p}
                </button>
              </li>
            ))}
        </ul>
      )}
      {wrong && !done && <p className="text-sm text-rose-700 dark:text-rose-300">Chưa đúng thứ tự — nghĩ xem ý nào nên nói trước.</p>}
      {done && (
        <div className="space-y-2 rounded-xl border border-success/40 bg-success/5 p-4">
          <p className="flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="size-5 text-success" aria-hidden /> Xếp xong · sai {misses} lần
          </p>
          {section.why && <p className="text-sm">💡 {section.why}</p>}
          <Button size="sm" variant="ghost" onClick={() => (setPicked([]), setMisses(0), setWrong(null))}>
            <RotateCcw /> Xếp lại
          </Button>
        </div>
      )}
    </div>
  );
}

export type SectionWithKey = SpeakSection & { key: string };
