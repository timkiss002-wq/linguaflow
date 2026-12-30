import { useEffect, useRef, useState } from 'react';
import { Progress } from '@/components/ui/progress';
import { sameText, type Item } from '@/lib/grammar-ways';
import { cn } from '@/lib/utils';
import { Actions } from './CardsRun';
import { Note, inputClass } from './Parts';

type ErrorItem = Extract<Item, { way: 'errors' }>;

/** Way 2: one sentence, one mistake — press the wrong word, then type it right. */
export function ErrorsRun({ items, onFirst, onDone }: { items: ErrorItem[]; onFirst: (key: string, right: boolean) => void; onDone: () => void }) {
  const [pos, setPos] = useState(0);
  const item = items[pos]!;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={(pos / items.length) * 100} className="h-2.5 flex-1" label="Tiến độ" />
        <span className="text-xs tabular-nums text-muted-foreground">
          Câu {pos + 1}/{items.length}
        </span>
      </div>
      <Sentence
        key={item.key}
        item={item}
        onFirst={(right) => onFirst(item.key, right)}
        onNext={() => (pos + 1 >= items.length ? onDone() : setPos(pos + 1))}
      />
    </div>
  );
}

const split = (s: string) => s.split(/\s+/).filter(Boolean);

function Sentence({ item, onFirst, onNext }: { item: ErrorItem; onFirst: (right: boolean) => void; onNext: () => void }) {
  const { error, point } = item;
  // the punctuation after the mistake stays with its last word on the screen
  const tail = /^\S+/.exec(error.after)?.[0] ?? '';
  const words = [
    ...split(error.before).map((text) => ({ text, bad: false })),
    ...split(error.wrong).map((text, i, a) => ({ text: i === a.length - 1 ? text + tail : text, bad: true })),
    ...split(error.after.slice(tail.length)).map((text) => ({ text, bad: false })),
  ];
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [first, setFirst] = useState<boolean | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const found = picked !== null && words[picked]!.bad;
  const ok = error.right.some((r) => sameText(r, typed));

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
  };
  useEffect(() => {
    if (picked !== null) input.current?.focus();
  }, [picked]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = '123456789'.indexOf(e.key);
      if (picked === null && first === null && i >= 0 && i < words.length) {
        // the same key press must not land in the box that opens
        e.preventDefault();
        pick(i);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const settle = (right: boolean) => {
    setFirst(right);
    onFirst(right);
  };
  const check = () => {
    if (first === null) {
      if (!typed.trim()) return;
      settle(found && ok);
    } else if (ok) onNext();
  };
  const show = picked !== null || first !== null;

  return (
    <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft">
      <p className="text-sm font-medium text-muted-foreground">{show ? 'Sửa lại chỗ sai' : 'Câu này có một lỗi. Bấm vào chỗ sai (hoặc phím số).'}</p>
      <p className="flex flex-wrap gap-x-1 gap-y-3 text-xl" lang="en">
        {words.map((w, i) => (
          <button
            key={i}
            type="button"
            disabled={show}
            onClick={() => pick(i)}
            className={cn(
              'flex flex-col items-center rounded-lg px-1.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              !show && 'hover:bg-accent',
              show && w.bad && 'bg-destructive/10 text-destructive line-through decoration-2',
              show && i === picked && !w.bad && 'bg-muted text-muted-foreground',
            )}
          >
            {w.text}
            <span className={cn('text-xs font-normal text-muted-foreground', (show || i > 8) && 'invisible')} aria-hidden>
              {i + 1}
            </span>
          </button>
        ))}
      </p>
      {picked !== null && !found && first === null && <p className="text-sm text-destructive">Chỗ sai là phần gạch đỏ. Bạn thử sửa nhé (câu này tính là sai).</p>}
      {show && (
        <input
          ref={input}
          value={typed}
          lang="en"
          aria-label="Sửa thành"
          placeholder="Sửa thành…"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          readOnly={first === true}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            e.preventDefault();
            check();
          }}
          className={cn(inputClass(first === null ? undefined : ok ? 'right' : 'wrong'), 'max-w-sm')}
        />
      )}
      {first !== null && (
        <Note ok={first}>
          <p lang="en">
            {error.before}
            <b>{error.right[0]}</b>
            {error.after}
          </p>
          <p className="text-muted-foreground">{point.rule}</p>
          {!first && !ok && <p>Gõ lại cho đúng để đi tiếp.</p>}
        </Note>
      )}
      <Actions checked={first !== null} ready={ok} onCheck={check} onGiveUp={() => (settle(false), setTimeout(() => input.current?.focus()))} />
    </section>
  );
}
