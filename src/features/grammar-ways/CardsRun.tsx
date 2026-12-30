import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { checkTyped, sameText, type Item, type TypedVerdict } from '@/lib/grammar-ways';
import { cn } from '@/lib/utils';
import { Note, inputClass, swapOf } from './Parts';

type CardItem = Extract<Item, { way: 'cards' }>;
const STEPS = ['Chọn từ đúng', 'Điền vào chỗ trống', 'Gõ cả câu tiếng Anh'];

/** Way 1: every sentence is chosen, then filled in, then typed whole — all sentences one step at a time, so the answer is not still on the screen. */
export function CardsRun({ items, date, onFirst, onDone }: { items: CardItem[]; date: string; onFirst: (key: string, right: boolean) => void; onDone: () => void }) {
  const [pos, setPos] = useState(0);
  const missed = useRef(new Set<string>());
  const total = items.length * STEPS.length;
  const step = Math.floor(pos / items.length);
  const item = items[pos % items.length]!;
  const next = (right: boolean) => {
    if (!right) missed.current.add(item.key);
    // the sentence counts as right only when all three steps were
    if (step === STEPS.length - 1) onFirst(item.key, !missed.current.has(item.key));
    if (pos + 1 >= total) onDone();
    else setPos(pos + 1);
  };
  const Step = [Choose, Fill, Type][step]!;
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Progress value={(pos / total) * 100} className="h-2.5 flex-1" label="Tiến độ" />
        <span className="text-xs tabular-nums text-muted-foreground">
          {pos + 1}/{total}
        </span>
      </div>
      <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft">
        <p className="text-sm font-medium text-muted-foreground">
          Bước {step + 1}/3 · {STEPS[step]}
        </p>
        <p className="text-xl font-semibold leading-relaxed">{item.card.vi}</p>
        <Step key={pos} item={item} date={date} onNext={next} />
      </section>
    </div>
  );
}

interface StepProps {
  item: CardItem;
  date: string;
  onNext: (right: boolean) => void;
}

function Choose({ item, date, onNext }: StepProps) {
  const { card, point } = item;
  const [picked, setPicked] = useState<string | null>(null);
  const options = swapOf(item.key, date) ? [card.wrong, card.answer] : [card.answer, card.wrong];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = '12'.indexOf(e.key);
      if (picked === null && k >= 0) setPicked(options[k]!);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const ok = picked === card.answer;
  return (
    <>
      <p className="text-lg" lang="en">
        {card.before}
        <span className={cn('mx-0.5 inline-block min-w-20 border-b-2 text-center font-semibold', picked === null ? 'border-primary/50' : 'border-success text-success')}>{picked === null ? '\u00a0' : card.answer}</span>
        {card.after}
      </p>
      <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="Các lựa chọn">
        {options.map((o, k) => (
          <button
            key={o}
            type="button"
            disabled={picked !== null}
            onClick={() => setPicked(o)}
            className={cn(
              'flex min-h-14 items-center gap-3 rounded-xl border bg-card px-4 text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              picked === null && 'hover:border-primary/50 hover:bg-accent/60',
              picked !== null && o === card.answer && 'border-success bg-success/10',
              picked === o && o !== card.answer && 'border-destructive bg-destructive/10',
            )}
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-muted-foreground">{k + 1}</span>
            <span lang="en">{o}</span>
          </button>
        ))}
      </div>
      {picked !== null && !ok && (
        <Note ok={false}>
          <p>{point.rule}</p>
        </Note>
      )}
      {picked !== null && <Next onClick={() => onNext(ok)} />}
    </>
  );
}

function Fill({ item, onNext }: StepProps) {
  const { card, point } = item;
  const [typed, setTyped] = useState('');
  /** result of the first check */
  const [first, setFirst] = useState<boolean | null>(null);
  const ok = sameText(typed, card.answer);
  const check = () => {
    if (first === null) {
      if (!typed.trim()) return;
      setFirst(ok);
    } else if (ok) onNext(first);
  };
  return (
    <>
      <div className="text-lg leading-[3.25rem]" lang="en">
        {card.before}
        <input
          autoFocus
          value={typed}
          aria-label="Chỗ trống"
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
          style={{ width: `${Math.max(card.answer.length, typed.length) + 3}ch` }}
          className={cn(inputClass(first === null ? undefined : ok ? 'right' : 'wrong'), 'inline-block h-10 max-w-full px-2 text-center')}
        />
        {card.after}
      </div>
      {first !== null && (
        <Note ok={first}>
          <p>
            Đáp án: <b lang="en">{card.answer}</b>
            {!first && !ok && ' — gõ lại cho đúng để đi tiếp.'}
          </p>
          {!first && <p className="text-muted-foreground">{point.rule}</p>}
        </Note>
      )}
      <Actions checked={first !== null} ready={ok} onCheck={check} onGiveUp={() => setFirst(false)} />
    </>
  );
}

function Type({ item, onNext }: StepProps) {
  const { card, point } = item;
  const [typed, setTyped] = useState('');
  const [first, setFirst] = useState<TypedVerdict | null>(null);
  const now = typed.trim() ? checkTyped(card, typed) : 'wrong';
  const check = () => {
    if (first === null) {
      if (!typed.trim()) return;
      setFirst(now);
    } else if (now !== 'wrong') onNext(first !== 'wrong');
  };
  return (
    <>
      <input
        autoFocus
        value={typed}
        lang="en"
        aria-label="Câu tiếng Anh"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        readOnly={first !== null && first !== 'wrong'}
        onChange={(e) => setTyped(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          check();
        }}
        className={inputClass(first === null ? undefined : now === 'wrong' ? 'wrong' : 'right')}
      />
      {first !== null && (
        <Note ok={first !== 'wrong'}>
          <p lang="en">
            {card.before}
            <b>{card.answer}</b>
            {card.after}
          </p>
          {first === 'close' && <p className="text-muted-foreground">Đúng phần ngữ pháp. Câu của bạn chỉ khác đáp án ở từ khác hoặc lỗi chính tả, nên vẫn tính đúng.</p>}
          {first === 'wrong' && <p className="text-muted-foreground">{point.rule}</p>}
          {first === 'wrong' && now === 'wrong' && <p>Gõ lại cho đúng để đi tiếp.</p>}
        </Note>
      )}
      <Actions checked={first !== null} ready={now !== 'wrong'} onCheck={check} onGiveUp={() => setFirst('wrong')} />
    </>
  );
}

export function Next({ onClick, label = 'Tiếp' }: { onClick: () => void; label?: string }) {
  return (
    <div className="flex justify-end">
      <Button onClick={onClick} autoFocus>
        {label} <ArrowRight />
      </Button>
    </div>
  );
}

export function Actions({ checked, ready, onCheck, onGiveUp }: { checked: boolean; ready: boolean; onCheck: () => void; onGiveUp: () => void }) {
  return (
    <div className="flex flex-wrap justify-end gap-2">
      {!checked && (
        <Button type="button" variant="ghost" onClick={onGiveUp}>
          Chưa biết — xem đáp án
        </Button>
      )}
      <Button onClick={onCheck} disabled={checked && !ready}>
        {checked ? 'Tiếp' : 'Kiểm tra'} {checked && <ArrowRight />}
      </Button>
    </div>
  );
}
