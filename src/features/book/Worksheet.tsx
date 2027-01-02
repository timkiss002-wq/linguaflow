import { RotateCcw } from 'lucide-react';
import { Fragment, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { ProgressRing } from '@/components/ProgressRing';
import { bookTask, countLabel, fieldOf, marksOf, readSaved, spotText, writeSaved, type Answers, type Exercise, type Mark, type Part, type Saved } from '@/lib/book';
import { savePractice } from '@/lib/practice/results';
import { Blocks } from './Rich';
import { Choice, Cloze, Gap, Match, Open, Spot, Write } from './parts';

type Sheet = Omit<Saved, 'at'>;
const EMPTY: Sheet = { answers: {} };

/** The fields of the answers that are still wrong are emptied, so that only they are done again. */
function emptied(parts: Part[], answers: Answers, right: string[]): Answers {
  const keep = new Set<string>();
  parts.forEach((part, p) => {
    if (part.kind === 'spot')
      for (const x of part.items)
        for (const t of spotText(x.text).tokens) {
          const f = fieldOf(p, x.n);
          if (t.mark !== undefined && right.includes(`${f}#${t.mark}`)) keep.add(`${f}.${t.i}`);
        }
    else if (part.kind === 'open') part.items.forEach((x, i) => keep.add(fieldOf(p, x.n ?? `o${i}`)));
  });
  return Object.fromEntries(Object.entries(answers).filter(([k]) => right.includes(k) || keep.has(k)));
}

/** How many answers of a part are filled in. */
function filledIn(part: Part, p: number, answers: Answers): number {
  if (part.kind === 'open') return 0;
  if (part.kind === 'spot')
    return part.items.reduce((n, x) => {
      const { tokens, marks } = spotText(x.text);
      return n + Math.min(marks.length, tokens.filter((t) => answers[`${fieldOf(p, x.n)}.${t.i}`]?.trim()).length);
    }, 0);
  return part.items.filter((x) => answers[fieldOf(p, x.n)]?.trim()).length;
}

/**
 * One exercise of the book as a worksheet: everything is filled in, then checked once — that check is the score — and the key
 * with its reasons is right there. After that only the wrong answers are done again. What was typed stays in the browser.
 * Writing and speaking have no score: the model answer opens when the learner says she is done.
 */
export function Worksheet({ ex, next, onSaved }: { ex: Exercise; next?: ReactNode; onSaved?: () => void }) {
  const parts = ex.parts ?? [];
  const [sheet, setSheet] = useState<Sheet>(() => readSaved(ex.id) ?? EMPTY);
  const form = useRef<HTMLFormElement>(null);
  const { answers, first, checked = false } = sheet;
  const right = sheet.right ?? [];
  const accepted = sheet.accepted ?? [];

  const save = (s: Sheet) => {
    setSheet(s);
    writeSaved(ex.id, s);
  };
  const set = (key: string, value: string | undefined) =>
    // several fields can change at once (another word chosen in a sentence), so each change starts from the latest sheet
    setSheet((s) => {
      const a = { ...s.answers };
      if (value === undefined) delete a[key];
      else a[key] = value;
      const now = { ...s, answers: a };
      writeSaved(ex.id, now);
      return now;
    });

  const marks: Mark[] = parts.flatMap((part, p) => marksOf(part, p, answers)).map((m) => (accepted.includes(m.key) ? { ...m, ok: true } : m));
  const byKey = new Map(marks.map((m) => [m.key, m]));
  const mark = (key: string) => (checked || right.includes(key) ? byKey.get(key) : undefined);
  const total = marks.length;
  const filled = parts.reduce((n, part, p) => n + filledIn(part, p, answers), 0);
  const wrong = total - marks.filter((m) => m.ok).length;
  const unit = countLabel(ex).endsWith('câu') ? 'câu' : 'chỗ';

  const keep = (s: Sheet, ok: string[]) => {
    save(s);
    savePractice(bookTask(ex.id), s.first!.ok.length, total, ok.length === total || s.first!.ok.length / total >= 0.5);
    onSaved?.();
  };
  const check = () => {
    const ok = marks.filter((m) => m.ok).map((m) => m.key);
    keep({ ...sheet, checked: true, right: ok, first: first ?? { ok, total }, round: (sheet.round ?? 0) + 1 }, ok);
  };
  /** "Câu của tôi cũng đúng": another correct wording; in the first round it also counts for the score. */
  const accept = (key: string) => {
    const ok = [...right, key];
    keep({ ...sheet, accepted: [...accepted, key], right: ok, first: sheet.round === 1 ? { ...first!, ok: [...first!.ok, key] } : first }, ok);
  };
  const redo = () => {
    save({ ...sheet, checked: false, answers: emptied(parts, answers, right) });
    setTimeout(toFirst);
  };
  const restart = () => {
    setSheet(EMPTY);
    writeSaved(ex.id, undefined);
    setTimeout(toFirst);
  };
  const seen = (p: number) => {
    save({ ...sheet, seen: [...new Set([...(sheet.seen ?? []), p])] });
    // nothing to mark: reading the model ends the exercise
    if (!total) {
      savePractice(bookTask(ex.id), 1, 1, true);
      onSaved?.();
    }
  };

  /** To the first question that is open. */
  const toFirst = () => {
    const el = form.current?.querySelector<HTMLElement>('[data-box]:not(:disabled), [data-first]:not(:disabled), textarea');
    el?.focus({ preventScroll: true });
    el?.scrollIntoView?.({ block: 'center' });
  };
  /** Enter goes to the next box, and from the last one to the button. */
  const onEnter = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
    e.preventDefault();
    const boxes = [...(form.current?.querySelectorAll<HTMLElement>('[data-box]:not(:disabled)') ?? [])];
    (boxes[boxes.indexOf(e.currentTarget) + 1] ?? form.current?.querySelector<HTMLElement>('[data-check]'))?.focus();
  };
  const common = { answers, set, mark, done: checked, onEnter };
  // the button and the score stand under the last part that is marked; writing comes after them
  const lastMarked = parts.reduce((at, x, i) => (x.kind === 'open' ? at : i), -1);
  const writing = parts.some((x) => x.kind === 'open');
  const allSeen = parts.every((x, p) => x.kind !== 'open' || !x.model || sheet.seen?.includes(p));

  return (
    <form ref={form} className="space-y-6" onSubmit={(e) => e.preventDefault()}>
      {parts.map((part, p) => (
        <Fragment key={p}>
          <section className="space-y-3">
            {part.ask && <h2 className="font-semibold">{part.ask}</h2>}
            {part.figure && <Blocks blocks={[part.figure]} />}
            {part.kind === 'choice' && <Choice part={part} p={p} {...common} />}
            {part.kind === 'gap' && <Gap part={part} p={p} {...common} />}
            {part.kind === 'cloze' && <Cloze part={part} p={p} {...common} />}
            {part.kind === 'match' && <Match part={part} p={p} {...common} />}
            {part.kind === 'spot' && <Spot part={part} p={p} {...common} />}
            {part.kind === 'write' && <Write part={part} p={p} {...common} onAccept={accept} />}
            {part.kind === 'open' && (
              <Open part={part} p={p} answers={answers} set={set} seen={Boolean(sheet.seen?.includes(p))} onSeen={() => seen(p)} model={part.model && <Blocks blocks={part.model} />} />
            )}
          </section>
          {p === lastMarked &&
            (checked ? (
              <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-soft" role="status" data-testid="sheet-result">
                <div className="flex items-center gap-4">
                  <ProgressRing value={first!.ok.length} max={total} size={64} stroke={7}>
                    <span className="text-sm font-bold tabular-nums" aria-hidden>
                      {Math.round((first!.ok.length / total) * 100)}%
                    </span>
                  </ProgressRing>
                  <div className="min-w-0">
                    <p className="text-lg font-semibold tabular-nums">
                      Đúng ngay lần đầu {first!.ok.length}/{total}
                    </p>
                    <p className="text-sm text-muted-foreground">{wrong ? `Còn ${wrong} ${unit} sai. Đọc đáp án ở trên rồi làm lại riêng những ${unit} đó.` : 'Đã đúng hết.'}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {wrong > 0 && (
                    <Button type="button" onClick={redo}>
                      <RotateCcw /> Làm lại {wrong} {unit} sai
                    </Button>
                  )}
                  {!writing && next}
                  <Button type="button" variant="ghost" onClick={restart}>
                    Làm lại từ đầu
                  </Button>
                </div>
                {ex.after && ex.after.length > 0 && <Blocks blocks={ex.after} className="border-t pt-4 text-[15px]" />}
              </section>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button type="button" size="lg" data-check onClick={check}>
                  Kiểm tra
                </Button>
                <span className="text-sm tabular-nums text-muted-foreground">
                  Đã làm {filled}/{total}
                  {filled < total && `. ${unit === 'câu' ? 'Câu' : 'Chỗ'} để trống tính là sai.`}
                </span>
              </div>
            ))}
        </Fragment>
      ))}

      {writing && allSeen && (
        <div className="flex flex-wrap gap-2">
          {next}
          {total === 0 && (
            <Button type="button" variant="ghost" onClick={restart}>
              Xóa bài viết, làm lại
            </Button>
          )}
        </div>
      )}
    </form>
  );
}
