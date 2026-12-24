import { Check, Lightbulb, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { Highlight } from '@/features/ielts/highlights';
import { Passage, type TextSize } from '@/features/ielts/Passage';
import { Feedback } from '@/features/ielts/QuestionGroups';
import { useWordLookup } from '@/features/vocabulary/useWordLookup';
import { locateQuote } from '@/lib/ielts/locate';
import { PRACTICE_PASS } from '@/lib/practice/results';
import { recordAnswer } from '@/lib/practice-daily';
import { cn } from '@/lib/utils';
import { clearGap, gapId, putAnswer, splitSummary, type VocabSet } from '@/lib/vocab-context';

const LETTERS = 'ABCDEFGHIJKLMNOP';

/** The text size the learner chose for the Reading tests; smaller by default because the passage shares the screen. */
function textSize(): TextSize {
  try {
    return (localStorage.getItem('ielts:text-size') as TextSize | null) ?? 'sm';
  } catch {
    return 'sm';
  }
}

/** Enter and Space press a span that acts as a button (a real <button> cannot be dragged in every browser). */
const pressOnKey = (run: () => void) => (e: ReactKeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  run();
};

/**
 * IELTS "complete the summary" with a box of phrases: drag a phrase into a gap, or click the phrase and then the gap
 * (or the gap first), or press its letter. The first check is scored; under 50 % only the wrong gaps are done again.
 * After checking, every gap shows the sentence of the passage it comes from with the paraphrases in matching colours.
 */
export function SummaryDrag({ set, onFinish, extra }: { set: VocabSet; onFinish: (score: number, total: number, passed: boolean) => void; extra?: ReactNode }) {
  const data = set.summary;
  const nums = data.questions.map((q) => q.n);
  const [placed, setPlaced] = useState<Record<number, string>>({});
  // the gap clicked before any phrase: the next phrase goes there
  const [gap, setGap] = useState<number | null>(null);
  // the phrase clicked, or being dragged
  const [held, setHeld] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [first, setFirst] = useState<Record<number, boolean> | null>(null);
  // gaps already right when the wrong ones are done again
  const [locked, setLocked] = useState<number[]>([]);
  const [evidence, setEvidence] = useState<number | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [size] = useState(textSize);
  const checkButton = useRef<HTMLButtonElement>(null);
  const lookup = useWordLookup('en');

  const answerOf = (n: number) => data.questions.find((q) => q.n === n)!.answer;
  const isRight = (n: number) => placed[n] === answerOf(n);
  const empty = nums.filter((n) => !placed[n]);
  const wrong = nums.filter((n) => !isRight(n));
  const score = first ? Object.values(first).filter(Boolean).length : 0;
  const passed = first !== null && (score / nums.length >= PRACTICE_PASS || (checked && !wrong.length));

  const put = (n: number, phrase: string) => {
    if (locked.includes(n)) return;
    setPlaced((p) => putAnswer(p, n, phrase));
    setHeld(null);
    setGap(null);
    setOver(null);
  };
  const pressPhrase = (phrase: string) => {
    if (Object.values(placed).includes(phrase)) return;
    if (gap !== null) put(gap, phrase);
    else setHeld((h) => (h === phrase ? null : phrase));
  };
  const pressGap = (n: number) => {
    if (locked.includes(n)) return;
    if (held) return put(n, held);
    if (placed[n]) setPlaced((p) => clearGap(p, n));
    setGap((g) => (g === n && !placed[n] ? null : n));
  };

  const check = () => {
    const marks = Object.fromEntries(nums.map((n) => [n, isRight(n)]));
    if (!first) {
      setFirst(marks);
      for (const n of nums) recordAnswer(gapId(set, n), marks[n]!);
    }
    setChecked(true);
    setHeld(null);
    setGap(null);
    const s = Object.values(first ?? marks).filter(Boolean).length;
    onFinish(s, nums.length, s / nums.length >= PRACTICE_PASS || Object.values(marks).every(Boolean));
  };
  const redo = () => {
    const ok = nums.filter(isRight);
    setLocked(ok);
    setPlaced(Object.fromEntries(ok.map((n) => [n, answerOf(n)])));
    setChecked(false);
    setEvidence(null);
  };
  const showEvidence = (n: number) => {
    setEvidence(n);
    setTimeout(() => document.getElementById(`ev-${n}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };

  // everything filled in: Enter checks, without reaching for the mouse
  const full = !checked && empty.length === 0;
  useEffect(() => {
    if (full) checkButton.current?.focus({ preventScroll: true });
  }, [full]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (checked || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable))) return;
      const open = nums.filter((n) => !locked.includes(n));
      const letter = e.key.length === 1 ? LETTERS.indexOf(e.key.toUpperCase()) : -1;
      const phrase = letter >= 0 ? data.box[letter]?.t : undefined;
      if (phrase) {
        const to = gap ?? empty[0];
        if (to !== undefined && !Object.values(placed).includes(phrase)) put(to, phrase);
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const at = gap === null ? (e.key === 'ArrowRight' ? -1 : 0) : open.indexOf(gap);
        setGap(open[(at + (e.key === 'ArrowRight' ? 1 : -1) + open.length) % open.length] ?? null);
      } else if (e.key === 'Backspace' && gap !== null) {
        // only a chosen gap: a Vietnamese keyboard sends its own Backspace when two letters become one (a + j → ạ)
        setPlaced((p) => clearGap(p, gap));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      {lookup.popover}
      <article className="rounded-xl border bg-card p-5 lg:sticky lg:top-16 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto" lang="en" aria-label={data.passageTitle}>
        <h2 className="mb-1 text-lg font-bold">{data.passageTitle}</h2>
        <p className="mb-4 text-xs text-muted-foreground" lang="vi">
          Bôi đen chữ trong bài để tô vàng, bấm chỗ đã tô để bỏ.
        </p>
        <Passage
          part={{ id: set.id, title: data.passageTitle, heading: data.passageTitle, paragraphs: data.passage, groups: [] }}
          highlights={highlights}
          onChange={setHighlights}
          size={size}
          evidence={checked ? { marks: data.questions.map((q) => ({ n: q.n, quote: q.evidence })), active: evidence } : undefined}
        />
        {checked && (
          <div className="mt-5 border-t pt-4" data-testid="passage-vocab">
            <h3 className="text-sm font-semibold" lang="vi">
              Từ trong vocab của bạn có trong bài
            </h3>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-sm">
              {data.vocab.map((v) => (
                <li key={v.w} className="rounded-md bg-muted px-2 py-0.5">
                  <b className="font-semibold">{v.w}</b>{' '}
                  <span className="text-muted-foreground" lang="vi">
                    {v.vi}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>

      <div className="space-y-4">
        <section className="rounded-xl border bg-card p-5" lang="en" aria-label={`Tóm tắt: ${data.title}`}>
          <h2 className="mb-2 text-center text-lg font-bold">{data.title}</h2>
          <div className="leading-[2.6rem]">
            {splitSummary(data.text).map((p, i) => {
              if (p.t === 'txt') return <span key={i}>{p.v}</span>;
              const { n } = p;
              const phrase = placed[n];
              const right = isRight(n);
              const fixed = checked || locked.includes(n);
              const box = 'mx-0.5 inline-flex min-h-9 max-w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1 align-middle text-base font-medium leading-snug';
              if (fixed)
                return (
                  <span key={i} data-gap={n} data-mark={right ? 'right' : 'wrong'}>
                    <span className={cn(box, right ? 'border-success bg-success/10' : 'border-destructive bg-destructive/10')}>
                      <span className="text-xs font-bold text-muted-foreground">{n}</span>
                      {right ? <Check className="size-4 shrink-0 text-success" aria-label="Đúng" /> : <X className="size-4 shrink-0 text-destructive" aria-label="Sai" />}
                      {right ? phrase : phrase && <s>{phrase}</s>}
                    </span>
                    {!right && <b className="ml-1 text-success">{answerOf(n)}</b>}
                  </span>
                );
              return (
                <span
                  key={i}
                  role="button"
                  tabIndex={0}
                  data-gap={n}
                  aria-label={phrase ? `Ô ${n}: ${phrase}. Bấm để bỏ ra` : `Ô ${n}, trống`}
                  aria-pressed={gap === n}
                  draggable={Boolean(phrase)}
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', phrase ?? '');
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => setOver(null)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (over !== n) setOver(n);
                  }}
                  onDragLeave={() => setOver((o) => (o === n ? null : o))}
                  onDrop={(e) => {
                    e.preventDefault();
                    const t = e.dataTransfer.getData('text/plain');
                    if (data.box.some((b) => b.t === t)) put(n, t);
                  }}
                  onClick={() => pressGap(n)}
                  onKeyDown={pressOnKey(() => pressGap(n))}
                  className={cn(
                    box,
                    'min-w-36 cursor-pointer select-none transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    phrase ? 'cursor-grab border-primary/40 bg-accent text-accent-foreground' : 'border-dashed border-input bg-muted/60 font-bold text-primary',
                    held && !phrase && 'border-primary bg-accent',
                    (gap === n || over === n) && 'border-solid border-primary ring-2 ring-primary/30',
                  )}
                >
                  {phrase ?? n}
                </span>
              );
            })}
          </div>
        </section>

        {!checked ? (
          <>
            <p className="flex gap-1.5 text-sm text-muted-foreground">
              <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              Kéo đáp án thả vào ô trống, hoặc bấm đáp án rồi bấm ô trống.
            </p>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Các đáp án"
              lang="en"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                // dropped back into the box
                const t = e.dataTransfer.getData('text/plain');
                const n = nums.find((k) => placed[k] === t);
                if (n !== undefined && !locked.includes(n)) setPlaced((p) => clearGap(p, n));
              }}
            >
              {data.box.map((b, i) => {
                const used = Object.values(placed).includes(b.t);
                return (
                  <span
                    key={b.t}
                    role="button"
                    tabIndex={used ? -1 : 0}
                    data-phrase={b.t}
                    aria-disabled={used}
                    aria-pressed={held === b.t}
                    draggable={!used}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', b.t);
                      e.dataTransfer.effectAllowed = 'move';
                      // after the browser has taken its picture of the phrase
                      setTimeout(() => setHeld(b.t));
                    }}
                    onDragEnd={() => {
                      setHeld(null);
                      setOver(null);
                    }}
                    onClick={() => pressPhrase(b.t)}
                    onKeyDown={pressOnKey(() => pressPhrase(b.t))}
                    className={cn(
                      'inline-flex select-none items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      used ? 'border-dashed text-muted-foreground opacity-50' : 'cursor-grab border-input/60 bg-card shadow-sm hover:border-primary hover:bg-accent active:cursor-grabbing',
                      held === b.t && 'border-primary bg-accent ring-2 ring-primary/30',
                    )}
                  >
                    <span className="text-xs font-bold text-muted-foreground" aria-hidden>
                      {LETTERS[i]}
                    </span>
                    {b.t}
                  </span>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="text-xs text-muted-foreground">
                Phím tắt: A–{LETTERS[data.box.length - 1]} để điền lần lượt, ← → để chọn ô, Backspace để xóa ô đang chọn.
              </p>
              <Button ref={checkButton} onClick={check} variant={full ? 'default' : 'outline'} data-check>
                {empty.length ? `Kiểm tra (còn ${empty.length} ô trống)` : 'Kiểm tra'}
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className={cn('rounded-xl border p-4', passed ? 'border-success/40 bg-success/5' : 'border-destructive/40 bg-destructive/5')} role="status" data-testid="summary-result">
              <p className="text-lg font-bold tabular-nums">
                {score}/{nums.length} câu đúng ngay lần đầu
              </p>
              <p className="text-sm text-muted-foreground">{passed ? 'Đạt yêu cầu, đã xong phần này.' : `Chưa đạt 50%. Làm lại ${wrong.length} câu sai, điền đúng là qua.`}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {wrong.length > 0 && (
                  <Button onClick={redo} variant={passed ? 'outline' : 'default'} autoFocus={!passed}>
                    <RotateCcw /> Làm lại {wrong.length} câu sai
                  </Button>
                )}
                {extra}
              </div>
            </div>

            <ol className="space-y-3">
              {data.questions.map((q) => (
                <li key={q.n} className="rounded-xl border bg-card p-4" data-feedback={q.n}>
                  <p className="text-sm font-semibold">Câu {q.n}</p>
                  <Feedback q={q} type="gap" mark={isRight(q.n) ? 'correct' : placed[q.n] ? 'wrong' : 'empty'} location={locateQuote(data.passage, q.evidence)} onShowEvidence={() => showEvidence(q.n)} onWord={lookup.open} />
                </li>
              ))}
            </ol>

            <section className="rounded-xl border bg-card p-4" aria-labelledby="box-meanings">
              <h3 id="box-meanings" className="text-sm font-semibold">
                Nghĩa của {data.box.length} đáp án
              </h3>
              <ul className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                {data.box.map((b) => (
                  <li key={b.t}>
                    <span className="font-medium" lang="en">
                      {b.t}
                    </span>{' '}
                    <span className="text-muted-foreground">{b.vi}</span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
