import { ArrowRight, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  BLANK_LABEL,
  blanksOf,
  isRight,
  itemById,
  normalise,
  readRun,
  recordAnswer,
  score,
  structureOf,
  writeRun,
  wrongIds,
  type GapItem,
  type Run,
  type Structure,
} from '@/lib/gapfill';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';

const PASS = 0.5;

/** The theory of a structure: formulas, notes and examples. */
export function StructureLesson({ structure, className }: { structure: Structure; className?: string }) {
  return (
    <div className={cn('space-y-3 text-sm', className)}>
      <ul className="space-y-1">
        {structure.formulas.map((f) => (
          <li key={f} className="rounded-lg bg-card px-3 py-1.5 font-medium" lang="en">
            {f}
          </li>
        ))}
      </ul>
      {structure.notes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          {structure.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      {structure.examples.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ví dụ</p>
          {structure.examples.map((e) => (
            <p key={e} className="italic" lang="en">
              {e}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The day's gap-fill sentences, one at a time. Type every blank (Enter moves to the next blank, then checks), see the
 * answers, type the wrong blanks again until right, Enter for the next sentence. First-try results count per blank:
 * ≥ 50 % passes; otherwise only the sentences with a mistake come back once more. Progress is kept per day.
 */
export function GapRunner({
  date,
  ids,
  fresh,
  opened,
  onFinish,
}: {
  date: string;
  ids: string[];
  fresh: string[];
  opened?: string;
  onFinish: (score: number, total: number, passed: boolean) => void;
}) {
  const [run, setRun] = useState<Run>(() => readRun(date));
  const update = (r: Run) => {
    writeRun(date, r);
    setRun(r);
  };
  const wideScreen = useMediaQuery('(min-width: 1024px)');
  const list = run.round === 1 ? ids : wrongIds(run).filter((id) => ids.includes(id));
  const current = list.find((id) => !run.done.includes(id));
  const item = current ? itemById(current) : undefined;
  const { right, total } = score(run);
  const roundOver = !current;
  const passedFirst = total > 0 && right / total >= PASS;
  const passed = run.round === 1 ? roundOver && passedFirst : roundOver;
  const openedStructure = opened ? structureOf(`${opened}-1`) : undefined;

  // report once, when a round ends in this visit (a day already finished is not reported again)
  const reported = useRef(roundOver);
  useEffect(() => {
    if (!roundOver || reported.current) return;
    reported.current = true;
    onFinish(right, total, passed);
    if (run.round === 2 && !run.redone) update({ ...run, redone: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundOver]);

  if (!ids.length)
    return (
      <p className="flex items-center gap-1.5 rounded-xl border bg-card p-4 font-medium">
        <CheckCircle2 className="size-5 text-success" aria-hidden /> Hôm nay không có câu nào đến hạn ôn.
      </p>
    );

  if (roundOver)
    return (
      <div className="space-y-4 rounded-xl border bg-card p-5">
        <p className="flex items-center gap-1.5 text-lg font-semibold">
          <CheckCircle2 className="size-5 text-success" aria-hidden /> Xong {ids.length} câu · đúng ngay lần đầu {right}/{total} ô ({total ? Math.round((right / total) * 100) : 0}%)
        </p>
        {passed ? (
          <p className="text-sm text-muted-foreground">
            Đã đạt. Câu sai sẽ quay lại ngay ngày mai, câu đúng quay lại sau vài ngày để ôn — cấu trúc đã học không bị bỏ quên.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">Chưa đạt 50% — chỉ cần làm lại {wrongIds(run).length} câu có ô sai.</p>
            <Button
              autoFocus
              onClick={() => {
                reported.current = false;
                update({ ...run, round: 2, done: [] });
              }}
            >
              <RotateCcw /> Làm lại câu sai
            </Button>
          </div>
        )}
        <Mistakes run={run} />
      </div>
    );

  const k = list.indexOf(current!);
  const structure = structureOf(item!.id)!;
  return (
    <div className={cn('space-y-4', openedStructure && 'lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:space-y-0')}>
      {/* the lesson stays beside the sentences on wide screens, so the question is never pushed below the fold */}
      {openedStructure && (
        <details className="rounded-2xl border bg-accent/50 p-4 lg:sticky lg:top-20 lg:order-2" open={wideScreen || (k === 0 && run.round === 1 && !Object.keys(run.first).length)}>
          <summary className="flex cursor-pointer items-center gap-2 font-semibold">
            <BookOpen className="size-4 shrink-0 text-primary" aria-hidden /> Cấu trúc mới hôm nay: {openedStructure.name}
          </summary>
          <StructureLesson structure={openedStructure} className="mt-3" />
        </details>
      )}
      <div className="min-w-0 space-y-4">
        <div className="flex items-center gap-3">
          <Progress value={(run.done.filter((id) => list.includes(id)).length / list.length) * 100} className="h-2.5 flex-1" />
          <span className="text-xs tabular-nums text-muted-foreground">
            {run.round === 2 && 'Làm lại · '}Câu {k + 1}/{list.length}
          </span>
        </div>
        <Sentence
          key={`${run.round}:${item!.id}`}
          item={item!}
          structure={structure}
          isNew={fresh.includes(item!.id)}
          graded={run.round === 1 && !run.first[item!.id]}
          onChecked={(results) => {
            // the first check of a sentence on round 1 is its score
            if (run.round !== 1 || run.first[item!.id]) return;
            update({ ...run, first: { ...run.first, [item!.id]: results } });
          }}
          onDone={() => {
            const r = readRun(date);
            // the spaced-repetition step: right only when every blank was right on the first try
            if (r.round === 1 && r.first[item!.id]) recordAnswer(item!.id, r.first[item!.id]!.every(Boolean), date);
            update({ ...r, done: [...r.done.filter((x) => x !== item!.id), item!.id] });
          }}
        />
      </div>
    </div>
  );
}

function Sentence({
  item,
  structure,
  isNew,
  graded,
  onChecked,
  onDone,
}: {
  item: GapItem;
  structure: Structure;
  isNew: boolean;
  graded: boolean;
  onChecked: (firstTry: boolean[]) => void;
  onDone: () => void;
}) {
  // whether this sentence counts is fixed when it appears (the first check would change it)
  const [counts] = useState(graded);
  const blanks = useMemo(() => blanksOf(item), [item]);
  /** one box per word of the main answer: "have risen" → 2 boxes */
  const words = useMemo(() => blanks.map((b) => b.a[0]!.split(/\s+/)), [blanks]);
  /** blank index and word index of each box, in reading order */
  const slots = useMemo(() => words.flatMap((ws, i) => ws.map((w, k) => ({ i, k, len: w.length }))), [words]);
  const [values, setValues] = useState<string[][]>(() => words.map((ws) => ws.map(() => '')));
  /** null = not checked yet; else whether each blank is right now */
  const [ok, setOk] = useState<boolean[] | null>(null);
  /** first-try result of each blank (what the colours of the answer show) */
  const [first, setFirst] = useState<boolean[] | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const [hint, setHint] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const next = useRef<HTMLButtonElement | null>(null);
  const allOk = ok?.every(Boolean) ?? false;
  const joined = (v: string[][], i: number) => v[i]!.map((w) => w.trim()).join(' ');
  const slotOf = (i: number, k: number) => slots.findIndex((x) => x.i === i && x.k === k);
  const focusSlot = (n: number) => inputs.current[n]?.focus();
  /** the next box still to type, after box `from` (skips blanks already right) */
  const nextOpen = (from: number) => slots.findIndex((x, n) => n > from && !ok?.[x.i]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);
  useEffect(() => {
    if (allOk) next.current?.focus();
  }, [allOk]);

  /** `giveUp`: check without typing anything — the empty boxes count as wrong, and the answer shows */
  const check = (giveUp = false) => {
    // the first check needs every box filled: an empty box is not a mistake yet
    const empty = slots.findIndex((x) => !values[x.i]![x.k]!.trim());
    if (!ok && !giveUp && empty >= 0) {
      focusSlot(empty);
      return;
    }
    const res = blanks.map((b, i) => isRight(b, joined(values, i)));
    if (!ok) {
      onChecked(res);
      setFirst(res);
    }
    setOk(res);
    const firstWrong = slots.findIndex((x) => !res[x.i]);
    if (firstWrong >= 0) focusSlot(firstWrong);
  };
  const type = (n: number, text: string) => {
    const { i, k, len } = slots[n]!;
    const v = values.map((ws) => [...ws]);
    let word = text.replace(/\s+/g, '');
    const growing = word.length > values[i]![k]!.length;
    const to = nextOpen(n);
    // typing past the word's length: the extra letters go on in the next box
    let spill = '';
    if (growing && word.length > len && to >= 0) {
      spill = word.slice(len);
      word = word.slice(0, len);
    }
    v[i]![k] = word;
    if (spill) {
      const t = slots[to]!;
      v[t.i]![t.k] = spill;
    }
    setValues(v);
    // after the first check, a wrong blank turns green as soon as it is typed right
    if (ok) {
      const res = ok.map((x, j) => x || isRight(blanks[j]!, joined(v, j)));
      if (res.some((x, j) => x !== ok[j])) setOk(res);
    }
    // a word typed to its full length → the next box, at once (so fast typing never lands in the old box)
    if (growing && word.length >= len && to >= 0) inputs.current[to]?.focus();
  };
  const onKey = (n: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    const { i, k } = slots[n]!;
    if (e.key === ' ') {
      // space ends a word: go to the next box
      e.preventDefault();
      const to = nextOpen(n);
      if (to >= 0) focusSlot(to);
      return;
    }
    if (e.key === 'Backspace' && !values[i]![k] && n > 0) {
      e.preventDefault();
      focusSlot(n - 1);
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    // before the first check: Enter goes to the next empty box, then checks; after it: Enter checks again
    const nextEmpty = slots.findIndex((x, m) => m > n && !values[x.i]![x.k]!.trim());
    if (!ok && nextEmpty >= 0) focusSlot(nextEmpty);
    else check();
  };

  let n = -1;
  return (
    <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={item.kind === 'W' ? 'default' : 'accent'}>{item.kind === 'W' ? 'Writing' : 'Speaking'}</Badge>
        <Badge variant="outline">{structure.name}</Badge>
        <Badge variant={isNew ? 'warning' : 'secondary'}>{isNew ? 'Câu mới' : 'Ôn lại'}</Badge>
        {!counts && <span className="text-xs text-muted-foreground">(không tính điểm lần này)</span>}
        <button type="button" className="ml-auto text-xs text-muted-foreground underline-offset-2 hover:underline" onClick={() => setShowLesson((v) => !v)}>
          {showLesson ? 'Ẩn công thức' : 'Xem công thức'}
        </button>
      </div>
      {showLesson && <StructureLesson structure={structure} className="rounded-lg bg-muted/40 p-3" />}

      <p className="text-lg font-medium leading-relaxed">{item.vi}</p>

      <p className="text-lg leading-[3.25rem]" lang="en">
        {item.parts.map((p, idx) => {
          if (typeof p === 'string') return <Fragment key={idx}>{p}</Fragment>;
          const i = ++n;
          return (
            <span key={idx} className="mx-0.5 inline-flex gap-1 align-baseline">
              {words[i]!.map((w, k) => {
                const at = slotOf(i, k);
                const typed = values[i]![k]!;
                // a word is green when its blank is right, or when it is the right word itself
                const good = ok ? ok[i] || normalise(typed) === normalise(w) : undefined;
                return (
                  <input
                    key={k}
                    ref={(el) => {
                      inputs.current[at] = el;
                    }}
                    value={typed}
                    placeholder={hint ? w[0] : undefined}
                    readOnly={ok?.[i] === true}
                    aria-label={`Ô trống ${i + 1}${words[i]!.length > 1 ? `, từ ${k + 1}` : ''}`}
                    aria-invalid={good === false}
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    style={{ width: `${Math.max(w.length, typed.length) + 1.6}ch` }}
                    onChange={(e) => type(at, e.target.value)}
                    onKeyDown={onKey(at)}
                    className={cn(
                      'h-10 rounded-lg border-b-2 bg-muted px-1 text-center outline-none focus:bg-accent focus:ring-2 focus:ring-ring',
                      good === true && 'border-success bg-success/10 text-success',
                      good === false && 'border-destructive bg-destructive/10',
                      good === undefined && 'border-primary/40',
                    )}
                  />
                );
              })}
            </span>
          );
        })}
      </p>

      {ok && (
        <div className="space-y-2 border-t pt-3">
          <p className="text-sm" lang="en">
            <span className="font-semibold">Câu đúng: </span>
            {(() => {
              let m = -1;
              return item.parts.map((part, idx) => {
                if (typeof part === 'string') return <Fragment key={idx}>{part}</Fragment>;
                const j = ++m;
                return (
                  <span key={idx} className={cn('font-semibold', first?.[j] === false ? 'text-destructive underline decoration-2 underline-offset-2' : 'text-success')}>
                    {part.a[0]}
                  </span>
                );
              });
            })()}
          </p>
          <p className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            {blanks.map((b, i) => (
              <span key={i} className={cn('rounded-full border px-2 py-0.5', first?.[i] === false ? 'border-destructive/50 text-destructive' : 'border-success/40')}>
                {b.a[0]} · {BLANK_LABEL[b.t]}
              </span>
            ))}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {allOk ? (
          <Button ref={next} onClick={onDone}>
            Câu tiếp <ArrowRight />
          </Button>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            {!ok && (
              <Button
                type="button"
                variant="ghost"
                disabled={hint}
                onClick={() => {
                  setHint(true);
                  focusSlot(Math.max(0, slots.findIndex((x) => !values[x.i]![x.k]!.trim())));
                }}
              >
                Gợi ý chữ đầu
              </Button>
            )}
            {!ok && (
              <Button type="button" variant="ghost" onClick={() => check(true)}>
                Chưa biết — xem đáp án
              </Button>
            )}
            <Button onClick={() => check()} variant={ok ? 'outline' : 'default'}>
              {ok ? 'Kiểm tra lại (gõ lại ô sai)' : 'Kiểm tra'}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

/** The sentences of the day with a blank wrong on the first try, with the right answers. */
function Mistakes({ run }: { run: Run }) {
  const wrong = wrongIds(run);
  if (!wrong.length) return null;
  return (
    <div className="space-y-2">
      <h2 className="text-sm font-semibold">Câu có ô sai hôm nay ({wrong.length}) — sẽ quay lại vào ngày mai</h2>
      <ul className="space-y-2">
        {wrong.map((id) => {
          const it = itemById(id);
          if (!it) return null;
          const res = run.first[id]!;
          return (
            <li key={id} className="rounded-lg border p-3 text-sm">
              <p className="text-muted-foreground">{it.vi}</p>
              <p lang="en">
                {(() => {
                  let n = -1;
                  return it.parts.map((p, idx) => {
                    if (typeof p === 'string') return <Fragment key={idx}>{p}</Fragment>;
                    const i = ++n;
                    return (
                      <span key={idx} className={cn('font-semibold', res[i] ? 'text-success' : 'text-destructive underline decoration-2')}>
                        {p.a[0]}
                      </span>
                    );
                  });
                })()}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
