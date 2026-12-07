import { ArrowRight, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  BLANK_LABEL,
  blanksOf,
  fullSentence,
  isRight,
  itemById,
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
import { cn } from '@/lib/utils';

const PASS = 0.5;

/** The theory of a structure: formulas, notes and examples. */
export function StructureLesson({ structure, className }: { structure: Structure; className?: string }) {
  return (
    <div className={cn('space-y-3 text-sm', className)}>
      <ul className="space-y-1">
        {structure.formulas.map((f) => (
          <li key={f} className="rounded-md bg-primary/5 px-3 py-1.5 font-medium" lang="en">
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
    <div className="space-y-4">
      {openedStructure && (
        <details className="rounded-xl border border-primary/30 bg-primary/5 p-4" open={k === 0 && run.round === 1 && !Object.keys(run.first).length}>
          <summary className="flex cursor-pointer items-center gap-2 font-semibold">
            <BookOpen className="size-4" aria-hidden /> Cấu trúc mới hôm nay: {openedStructure.name}
          </summary>
          <StructureLesson structure={openedStructure} className="mt-3" />
        </details>
      )}
      <div className="flex items-center gap-3">
        <Progress value={(run.done.filter((id) => list.includes(id)).length / list.length) * 100} className="h-2 flex-1" />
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
        onAccept={(i) => {
          // "my answer is right too": counts as right on the first try
          const r = readRun(date);
          const res = r.first[item!.id];
          if (r.round !== 1 || !res) return;
          update({ ...r, first: { ...r.first, [item!.id]: res.map((x, j) => (j === i ? true : x)) } });
        }}
        onDone={() => {
          const r = readRun(date);
          // the spaced-repetition step: right only when every blank was right on the first try
          if (r.round === 1 && r.first[item!.id]) recordAnswer(item!.id, r.first[item!.id]!.every(Boolean), date);
          update({ ...r, done: [...r.done.filter((x) => x !== item!.id), item!.id] });
        }}
      />
    </div>
  );
}

function Sentence({
  item,
  structure,
  isNew,
  graded,
  onChecked,
  onAccept,
  onDone,
}: {
  item: GapItem;
  structure: Structure;
  isNew: boolean;
  graded: boolean;
  onChecked: (firstTry: boolean[]) => void;
  onAccept: (blank: number) => void;
  onDone: () => void;
}) {
  // whether this sentence counts is fixed when it appears (the first check would change it)
  const [counts] = useState(graded);
  const blanks = useMemo(() => blanksOf(item), [item]);
  const [values, setValues] = useState<string[]>(() => blanks.map(() => ''));
  /** null = not checked yet; else whether each blank is right now */
  const [ok, setOk] = useState<boolean[] | null>(null);
  const [showLesson, setShowLesson] = useState(false);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const next = useRef<HTMLButtonElement | null>(null);
  const allOk = ok?.every(Boolean) ?? false;

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);
  useEffect(() => {
    if (allOk) next.current?.focus();
  }, [allOk]);

  const check = () => {
    const res = blanks.map((b, i) => isRight(b, values[i] ?? ''));
    if (!ok) onChecked(res);
    setOk(res);
    const firstWrong = res.findIndex((x) => !x);
    if (firstWrong >= 0) setTimeout(() => inputs.current[firstWrong]?.focus(), 0);
  };
  const onKey = (i: number) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    // before the first check: Enter walks through the blanks, then checks; after it: Enter checks again
    const nextEmpty = blanks.findIndex((_, j) => j > i && (!ok || !ok[j]));
    if (!ok && nextEmpty >= 0) inputs.current[nextEmpty]?.focus();
    else check();
  };

  let n = -1;
  return (
    <section className="space-y-4 rounded-xl border bg-card p-5">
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

      <p className="text-lg leading-[2.6rem]" lang="en">
        {item.parts.map((p, idx) => {
          if (typeof p === 'string') return <Fragment key={idx}>{p}</Fragment>;
          const i = ++n;
          const good = ok?.[i];
          return (
            <span key={idx} className="relative mx-0.5 inline-flex flex-col items-center align-baseline">
              <input
                ref={(el) => {
                  inputs.current[i] = el;
                }}
                value={values[i]}
                readOnly={good === true}
                aria-label={`Ô trống ${i + 1}`}
                aria-invalid={good === false}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                size={Math.max(9, (values[i]?.length ?? 0) + 2)}
                onChange={(e) => {
                  const v = [...values];
                  v[i] = e.target.value;
                  setValues(v);
                }}
                onKeyDown={onKey(i)}
                className={cn(
                  'h-9 rounded-md border-b-2 bg-muted/40 px-2 text-center font-medium outline-none focus:bg-primary/5 focus:ring-2 focus:ring-ring',
                  good === true && 'border-success bg-success/10 text-success',
                  good === false && 'border-destructive bg-destructive/10',
                  good === undefined && 'border-primary/40',
                )}
              />
              {ok && !ok[i] && (
                <span className="text-center text-xs font-medium leading-tight text-destructive">
                  {p.a.join(' / ')} <span className="font-normal text-muted-foreground">· {BLANK_LABEL[p.t]}</span>
                  <button
                    type="button"
                    className="block w-full text-[11px] font-normal text-muted-foreground underline underline-offset-2 hover:text-foreground"
                    onClick={() => {
                      const res = [...ok];
                      res[i] = true;
                      setOk(res);
                      onAccept(i);
                    }}
                  >
                    Từ của mình cũng đúng
                  </button>
                </span>
              )}
            </span>
          );
        })}
      </p>

      {ok && (
        <div className="space-y-2 border-t pt-3">
          <p className="text-sm" lang="en">
            <span className="font-semibold">Câu đúng: </span>
            {fullSentence(item)}
          </p>
          <p className="flex flex-wrap gap-1.5 text-xs text-muted-foreground">
            {blanks.map((b, i) => (
              <span key={i} className={cn('rounded-full border px-2 py-0.5', ok[i] ? 'border-success/40' : 'border-destructive/40')}>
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
          <Button onClick={check} variant={ok ? 'outline' : 'default'}>
            {ok ? 'Kiểm tra lại (gõ lại ô sai)' : 'Kiểm tra'}
          </Button>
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
