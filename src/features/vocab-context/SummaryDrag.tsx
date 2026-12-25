import { RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { Highlight } from '@/features/ielts/highlights';
import { Passage, type TextSize } from '@/features/ielts/Passage';
import { Feedback } from '@/features/ielts/QuestionGroups';
import { useWordLookup } from '@/features/vocabulary/useWordLookup';
import { locateQuote } from '@/lib/ielts/locate';
import { PRACTICE_PASS } from '@/lib/practice/results';
import { recordAnswer } from '@/lib/practice-daily';
import { cn } from '@/lib/utils';
import { gapId, splitSummary, type VocabSet } from '@/lib/vocab-context';
import { useWordBox } from './useWordBox';
import { DropGap, MarkedGap, WordBoxHelp, WordBoxKeys, WordChips } from './wordBox';

/** The text size the learner chose for the Reading tests; smaller by default because the passage shares the screen. */
function textSize(): TextSize {
  try {
    return (localStorage.getItem('ielts:text-size') as TextSize | null) ?? 'sm';
  } catch {
    return 'sm';
  }
}

/**
 * IELTS "complete the summary" with a box of phrases: drag a phrase into a gap, or click the phrase and then the gap
 * (or the gap first), or press its letter. The first check is scored; under 50 % only the wrong gaps are done again.
 * After checking, every gap shows the sentence of the passage it comes from with the paraphrases in matching colours.
 */
export function SummaryDrag({ set, onFinish, extra }: { set: VocabSet; onFinish: (score: number, total: number, passed: boolean) => void; extra?: ReactNode }) {
  const data = set.summary;
  const nums = data.questions.map((q) => q.n);
  const [checked, setChecked] = useState(false);
  const [first, setFirst] = useState<Record<number, boolean> | null>(null);
  // gaps already right when the wrong ones are done again
  const [locked, setLocked] = useState<number[]>([]);
  const [evidence, setEvidence] = useState<number | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [size] = useState(textSize);
  const box = useWordBox({ gaps: nums, words: data.box.map((b) => b.t), locked, off: checked });
  const { placed, setPlaced, empty } = box;
  const checkButton = useRef<HTMLButtonElement>(null);
  const lookup = useWordLookup('en');

  const answerOf = (n: number) => data.questions.find((q) => q.n === n)!.answer;
  const isRight = (n: number) => placed[n] === answerOf(n);
  const wrong = nums.filter((n) => !isRight(n));
  const score = first ? Object.values(first).filter(Boolean).length : 0;
  const passed = first !== null && (score / nums.length >= PRACTICE_PASS || (checked && !wrong.length));

  const check = () => {
    const marks = Object.fromEntries(nums.map((n) => [n, isRight(n)]));
    if (!first) {
      setFirst(marks);
      for (const n of nums) recordAnswer(gapId(set, n), marks[n]!);
    }
    setChecked(true);
    box.letGo();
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
              return checked || locked.includes(n) ? <MarkedGap key={i} n={n} word={placed[n]} answer={answerOf(n)} /> : <DropGap key={i} box={box} n={n} />;
            })}
          </div>
        </section>

        {!checked ? (
          <>
            <WordBoxHelp />
            <WordChips box={box} lang="en" />
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <WordBoxKeys words={data.box.length} />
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
