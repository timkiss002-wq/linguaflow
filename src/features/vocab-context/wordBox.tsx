import { Check, Lightbulb, X } from 'lucide-react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { cn } from '@/lib/utils';
import { LETTERS, type WordBox } from './useWordBox';

/** Enter and Space press a span that acts as a button (a real <button> cannot be dragged in every browser). */
const pressOnKey = (run: () => void) => (e: ReactKeyboardEvent) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  run();
};

const GAP = 'mx-0.5 inline-flex min-h-9 max-w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1 align-middle text-base font-medium leading-snug';

/** A gap that takes a word; empty, it shows its number. */
export function DropGap({ box, n, className }: { box: WordBox; n: number; className?: string }) {
  const { placed, gap, held, over, setOver } = box;
  const word = placed[n];
  return (
    <span
      role="button"
      tabIndex={0}
      data-gap={n}
      aria-label={word ? `Ô ${n}: ${word}. Bấm để bỏ ra` : `Ô ${n}, trống`}
      aria-pressed={gap === n}
      draggable={Boolean(word)}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', word ?? '');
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
        if (box.words.includes(t)) box.put(n, t);
      }}
      onClick={() => box.pressGap(n)}
      onKeyDown={pressOnKey(() => box.pressGap(n))}
      className={cn(
        GAP,
        'min-w-36 cursor-pointer select-none transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        word ? 'cursor-grab border-primary/40 bg-accent text-accent-foreground' : 'border-dashed border-input bg-muted/60 font-bold text-primary',
        held && !word && 'border-primary bg-accent',
        (gap === n || over === n) && 'border-solid border-primary ring-2 ring-primary/30',
        className,
      )}
    >
      {word ?? n}
    </span>
  );
}

/** A gap after checking: the word chosen, right or wrong, and the answer when it was wrong. */
export function MarkedGap({ n, word, answer, className }: { n: number; word: string | undefined; answer: string; className?: string }) {
  const right = word === answer;
  return (
    <span data-gap={n} data-mark={right ? 'right' : 'wrong'}>
      <span className={cn(GAP, right ? 'border-success bg-success/10' : 'border-destructive bg-destructive/10', className)}>
        <span className="text-xs font-bold text-muted-foreground">{n}</span>
        {right ? <Check className="size-4 shrink-0 text-success" aria-label="Đúng" /> : <X className="size-4 shrink-0 text-destructive" aria-label="Sai" />}
        {right ? word : word && <s>{word}</s>}
      </span>
      {!right && <b className="ml-1 text-success">{answer}</b>}
    </span>
  );
}

/** The box itself: the words with their letters. A word dropped back into it leaves its gap. */
export function WordChips({ box, lang, className }: { box: WordBox; lang: string; className?: string }) {
  const { held, setHeld, setOver } = box;
  return (
    <div
      className="flex flex-wrap gap-1.5"
      role="group"
      aria-label="Các đáp án"
      lang={lang}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => box.takeBack(e.dataTransfer.getData('text/plain'))}
    >
      {box.words.map((word, i) => {
        const used = box.isUsed(word);
        return (
          <span
            key={word}
            role="button"
            tabIndex={used ? -1 : 0}
            data-phrase={word}
            aria-disabled={used}
            aria-pressed={held === word}
            draggable={!used}
            onDragStart={(e) => {
              e.dataTransfer.setData('text/plain', word);
              e.dataTransfer.effectAllowed = 'move';
              // after the browser has taken its picture of the word
              setTimeout(() => setHeld(word));
            }}
            onDragEnd={() => {
              setHeld(null);
              setOver(null);
            }}
            onClick={() => box.pressWord(word)}
            onKeyDown={pressOnKey(() => box.pressWord(word))}
            className={cn(
              'inline-flex select-none items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              used ? 'border-dashed text-muted-foreground opacity-50' : 'cursor-grab border-input/60 bg-card shadow-sm hover:border-primary hover:bg-accent active:cursor-grabbing',
              held === word && 'border-primary bg-accent ring-2 ring-primary/30',
              className,
            )}
          >
            <span className="text-xs font-bold text-muted-foreground" aria-hidden>
              {LETTERS[i]}
            </span>
            {word}
          </span>
        );
      })}
    </div>
  );
}

/** How to move a word, said above the box. */
export function WordBoxHelp() {
  return (
    <p className="flex gap-1.5 text-sm text-muted-foreground">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
      Kéo đáp án thả vào ô trống, hoặc bấm đáp án rồi bấm ô trống.
    </p>
  );
}

/** The keys that do the same. */
export function WordBoxKeys({ words }: { words: number }) {
  return (
    <p className="text-xs text-muted-foreground">
      Phím tắt: A–{LETTERS[words - 1]} để điền lần lượt, ← → để chọn ô, Backspace để xóa ô đang chọn.
    </p>
  );
}
