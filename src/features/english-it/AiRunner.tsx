import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { sameAnswer, type AiSet } from '@/lib/english-it';
import { markBatch, MAX_BATCH, MIN_BATCH, type Mark, type Usage } from '@/lib/english-it/gemini';
import { cn } from '@/lib/utils';

interface Work {
  typed: Record<string, string>;
  marks: Record<string, Mark>;
  again: Record<string, string>;
}
const WORK = 'lf.english-it.ai';
const readAll = (): Record<string, Work> => {
  try {
    return JSON.parse(localStorage.getItem(WORK) ?? '{}') as Record<string, Work>;
  } catch {
    return {};
  }
};
const EMPTY: Work = { typed: {}, marks: {}, again: {} };

/**
 * Translate a set, then have it marked in one go. Sentences equal to the model answer are marked here; only the others
 * are sent. Answers and marks are kept in the browser, so nothing is ever paid for twice.
 */
export function AiRunner({ set, hasKey, usage, onUsage, onDone }: { set: AiSet; hasKey: boolean; usage: Usage; onUsage: () => void; onDone: (score: number, total: number) => void }) {
  const [work, setWork] = useState<Work>(() => readAll()[set.id] ?? EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(WORK, JSON.stringify({ ...readAll(), [set.id]: work }));
    } catch {
      /* private mode */
    }
  }, [set.id, work]);

  const settled = (w: Work, id: string) => {
    const m = w.marks[id];
    return Boolean(m && (m.ok || sameAnswer(w.again[id] ?? '', [m.fix ?? '', set.items.find((i) => i.id === id)!.en])));
  };
  const open = set.items.filter((i) => !work.marks[i.id]);
  const ready = open.filter((i) => work.typed[i.id]?.trim()).slice(0, MAX_BATCH);
  const need = Math.min(MIN_BATCH, open.length);
  const done = set.items.every((i) => settled(work, i.id));
  const score = set.items.filter((i) => work.marks[i.id]?.ok).length;

  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current) onDone(score, set.items.length);
    wasDone.current = done;
  }, [done, score, set.items.length, onDone]);

  const grade = async () => {
    setBusy(true);
    setError('');
    const same = ready.filter((i) => sameAnswer(work.typed[i.id]!, [i.en]));
    const rest = ready.filter((i) => !same.includes(i));
    const addMarks = (marks: Record<string, Mark>) => setWork((w) => ({ ...w, marks: { ...w.marks, ...marks } }));
    try {
      const marks = rest.length ? await markBatch(rest.map((i) => ({ id: i.id, model: i.en, typed: work.typed[i.id]! }))) : {};
      addMarks({ ...Object.fromEntries(same.map((i) => [i.id, { ok: true }])), ...marks });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      onUsage();
    }
  };

  return (
    <div className="max-w-4xl space-y-4">
      <p className="text-sm text-muted-foreground">
        Dịch sang tiếng Anh. Viết ít nhất {MIN_BATCH} câu rồi chấm một lần. Câu trùng đáp án mẫu được chấm ngay trong app, chỉ các câu khác mới gửi cho AI.
      </p>
      <ol ref={list} className="space-y-3">
        {set.items.map((item) => {
          const m = work.marks[item.id];
          return (
            <li key={item.id}>
              <Card className={cn(m?.ok && 'border-success/50', m && !m.ok && 'border-destructive/40')}>
                <CardContent className="space-y-3 p-4">
                  <p className="font-medium">
                    <span className="mr-2 text-muted-foreground tabular-nums">{item.id}.</span>
                    {item.vi}
                  </p>
                  <Input
                    data-box
                    aria-label={`Câu ${item.id}`}
                    lang="en"
                    autoComplete="off"
                    spellCheck={false}
                    maxLength={300}
                    className="text-base"
                    disabled={Boolean(m) || busy}
                    value={work.typed[item.id] ?? ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      setWork((w) => ({ ...w, typed: { ...w.typed, [item.id]: value } }));
                    }}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                      const boxes = [...list.current!.querySelectorAll<HTMLElement>('[data-box]:not(:disabled)')];
                      boxes[boxes.indexOf(e.currentTarget) + 1]?.focus();
                    }}
                  />
                  {m?.ok && (
                    <p className="flex gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                      <span>
                        <b>Đúng.</b> Câu mẫu: <span lang="en">{item.en}</span>
                      </span>
                    </p>
                  )}
                  {m && !m.ok && (
                    <div className="space-y-2 text-sm">
                      <p className="flex gap-2">
                        <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
                        <span>
                          Sửa thành: <b lang="en">{m.fix}</b>
                          <br />
                          {m.why}
                        </span>
                      </p>
                      {settled(work, item.id) ? (
                        <p className="font-medium text-success">Đã gõ lại đúng.</p>
                      ) : (
                        <Input
                          aria-label={`Gõ lại câu ${item.id}`}
                          placeholder="Gõ lại câu đã sửa (không tốn token)"
                          autoComplete="off"
                          spellCheck={false}
                          className="text-base"
                          value={work.again[item.id] ?? ''}
                          onChange={(e) => {
                            const value = e.target.value;
                            setWork((w) => ({ ...w, again: { ...w.again, [item.id]: value } }));
                          }}
                        />
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ol>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        {open.length > 0 ? (
          <>
            <Button onClick={() => void grade()} disabled={busy || !hasKey || Boolean(usage.blockedUntil) || ready.length < need}>
              {busy ? 'Đang chấm…' : `Chấm ${ready.length} câu`}
            </Button>
            {!hasKey ? (
              <p className="text-sm text-muted-foreground">Dán API key Gemini ở trên để chấm.</p>
            ) : ready.length < need ? (
              <p className="text-sm text-muted-foreground">Viết thêm {need - ready.length} câu nữa để chấm.</p>
            ) : null}
          </>
        ) : (
          <>
            <p className="font-semibold tabular-nums" role="status">
              Đúng ngay lần đầu {score}/{set.items.length} câu. {done ? 'Đã xong phần này.' : 'Gõ lại các câu sai để hoàn thành.'}
            </p>
            <Button variant="outline" onClick={() => setWork(EMPTY)}>
              <RotateCcw /> Làm lại từ đầu
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
