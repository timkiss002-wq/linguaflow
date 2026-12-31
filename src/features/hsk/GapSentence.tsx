import { ArrowRight, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SpeechErrorNotice } from '@/features/audio/SpeechErrorNotice';
import { useSpeech } from '@/features/audio/useSpeech';
import { useWordBox } from '@/features/vocab-context/useWordBox';
import { DropGap, MarkedGap, WordBoxHelp, WordBoxKeys, WordChips } from '@/features/vocab-context/wordBox';
import { answersOf, boxOf, groupsOf, piecesOf, stageOf, textOf, type GapItem } from '@/lib/hsk/gap';
import type { HskBook } from '@/lib/hsk/words';
import { cn } from '@/lib/utils';

/** A sentence with its gaps filled in; `wrong` gaps (1, 2 …) in red. */
export function FilledSentence({ item, wrong = [] }: { item: Pick<GapItem, 'zh'>; wrong?: number[] }) {
  return piecesOf(item).map((p, i) =>
    p.t === 'txt' ? (
      <span key={i}>{p.v}</span>
    ) : (
      <b key={i} className={cn('font-semibold', wrong.includes(p.n) ? 'text-destructive underline decoration-2 underline-offset-4' : 'text-success')}>
        {p.w}
      </b>
    ),
  );
}

/**
 * One gap-fill sentence: move words from the box into the gaps, check, see the answer. The first check is the result; a wrong
 * gap has to be filled again with the right word before the next sentence, as in the English gap-fill.
 */
export function GapSentence({ item, date, isNew, book, onChecked, onDone }: { item: GapItem; date: string; isNew: boolean; book: HskBook; onChecked: (first: boolean[]) => void; onDone: () => void }) {
  // "new" is about the moment the sentence appears: its first check already makes it a known one
  const [asNew] = useState(isNew);
  const answers = useMemo(() => answersOf(item), [item]);
  const gaps = answers.map((_, i) => i + 1);
  const words = useMemo(() => boxOf(item, date), [item, date]);
  const [first, setFirst] = useState<boolean[] | null>(null);
  /** the words that were in the wrong gap at the first check */
  const [mistaken, setMistaken] = useState<string[]>([]);
  const [locked, setLocked] = useState<number[]>([]);
  const allRight = locked.length === gaps.length;
  const box = useWordBox({ gaps, words, locked, off: allRight });
  const { placed, setPlaced } = box;
  const speech = useSpeech('zh');
  const checkButton = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const isRight = (n: number) => placed[n] === answers[n - 1];

  /** keeps the gaps that are right; the other words go back to the box */
  const settle = () => {
    const ok = gaps.filter(isRight);
    setLocked(ok);
    setPlaced(Object.fromEntries(ok.map((n) => [n, answers[n - 1]!])));
  };
  /** `giveUp`: check without filling everything in — an empty gap counts as wrong, and the answer shows */
  const check = (giveUp = false) => {
    if (!giveUp && box.empty.length) return box.setGap(box.empty[0]!);
    const marks = gaps.map(isRight);
    setFirst(marks);
    setMistaken(gaps.flatMap((n) => (placed[n] && !isRight(n) ? [placed[n]!] : [])));
    box.letGo();
    settle();
    onChecked(marks);
  };

  // after the first check a word stays only in its own gap
  useEffect(() => {
    if (first && Object.keys(placed).length > locked.length) settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed]);

  // everything filled in: Enter checks; everything right: Enter goes on
  const full = !first && !box.empty.length;
  useEffect(() => {
    if (full) checkButton.current?.focus({ preventScroll: true });
    else if (allRight) next.current?.focus({ preventScroll: true });
  }, [full, allRight]);

  const meaning = (hz: string) => book.glosses.get(hz);
  const wrong = first ? gaps.filter((n) => !first[n - 1]) : [];

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-5 shadow-soft sm:p-6" data-testid="zh-gap" data-item={item.id}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline">{groupsOf(book)[stageOf(item, book)]!.title}</Badge>
        <Badge variant={asNew ? 'warning' : 'secondary'}>{asNew ? 'Câu mới' : 'Ôn lại'}</Badge>
      </div>

      <p className="text-lg font-medium leading-relaxed">{item.vi}</p>

      <p className="text-2xl leading-[3.5rem]" lang="zh">
        {piecesOf(item).map((p, i) => {
          if (p.t === 'txt') return <span key={i}>{p.v}</span>;
          const size = cn('min-h-11 min-w-20', placed[p.n] && 'text-2xl');
          if (locked.includes(p.n)) return <MarkedGap key={i} n={p.n} word={p.w} answer={p.w} className={size} />;
          return <DropGap key={i} box={box} n={p.n} className={cn(size, wrong.includes(p.n) && !placed[p.n] && 'border-destructive bg-destructive/10 text-destructive')} />;
        })}
      </p>

      {!allRight && (
        <>
          {first ? <p className="text-sm font-medium text-destructive">Kéo lại từ đúng vào ô đỏ để sang câu tiếp.</p> : <WordBoxHelp />}
          <WordChips box={box} lang="zh" className="text-xl" />
        </>
      )}

      {first && (
        <div className="space-y-2 border-t pt-4" data-testid="zh-gap-answer">
          {speech.error && <SpeechErrorNotice error={speech.error} language="zh" />}
          <p className="text-xl leading-relaxed" lang="zh">
            <span className="text-sm font-semibold" lang="vi">
              Câu đúng:{' '}
            </span>
            <FilledSentence item={item} wrong={wrong} />
            <button type="button" className="ml-1.5 inline-flex align-middle text-muted-foreground hover:text-foreground" onClick={() => void speech.play(item.id, textOf(item), 0.85)} aria-label="Nghe câu">
              <Volume2 className="size-4" />
            </button>
          </p>
          <p className="text-sm text-muted-foreground">{item.py}</p>
          <ul className="grid gap-x-4 gap-y-1 pt-1 text-sm sm:grid-cols-2" aria-label="Nghĩa các từ">
            {[...answers, ...item.more].map((hz) => (
              <li key={hz}>
                <span className={cn('text-base', answers.includes(hz) && 'font-semibold')} lang="zh">
                  {hz}
                </span>{' '}
                <span className="text-muted-foreground">
                  {meaning(hz)?.py} · {meaning(hz)?.vi}
                </span>
                {mistaken.includes(hz) && <span className="text-destructive"> ({answers.includes(hz) ? 'bạn đặt nhầm ô' : 'bạn chọn nhầm'})</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        {/* no keyboard on a phone */}
        <div className="hidden sm:block">{!allRight && <WordBoxKeys words={words.length} />}</div>
        {allRight ? (
          <Button ref={next} className="ml-auto" onClick={onDone}>
            Câu tiếp <ArrowRight />
          </Button>
        ) : (
          !first && (
            <div className="ml-auto flex flex-wrap justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => check(true)}>
                Chưa biết — xem đáp án
              </Button>
              <Button ref={checkButton} onClick={() => check()} data-check>
                Kiểm tra
              </Button>
            </div>
          )
        )}
      </div>
    </section>
  );
}
