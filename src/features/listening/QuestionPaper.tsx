import { Check, X } from 'lucide-react';
import type { ReactNode, RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LETTERS, answerText, numbersOf, rightAnswer, rubricOf, type Segment, type Session } from '@/lib/listening';
import { cn } from '@/lib/utils';
import { ListenMap } from './ListenMap';

export interface PaperState {
  /** the question being answered; none while the sheet is only read */
  current?: Segment;
  /** its answer is shown */
  shown?: boolean;
  /** wrong answers given to it: words or letters */
  slips?: string[];
  /** letters chosen so far, for a question with two answers, and those already found right */
  chosen?: string;
  fixed?: string;
  onLetter?: (letter: string) => void;
  onSend?: () => void;
  typed?: string;
  onType?: (x: string) => void;
  box?: RefObject<HTMLInputElement>;
  /** how another question went: right, missed, or not answered yet */
  resultOf: (g: Segment) => boolean | undefined;
}

const Number = ({ g, on }: { g: Segment; on?: boolean }) => (
  <span className={cn('mr-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded px-1 text-xs font-bold tabular-nums', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground')}>{numbersOf([g])}</span>
);
const Mark = ({ ok, children }: { ok: boolean; children: ReactNode }) => <mark className={cn('rounded px-1.5 font-semibold', ok ? 'bg-success/15 text-success' : 'bg-warning/20 text-foreground')}>{children}</mark>;

/** The question paper of half a lesson: instruction, sheet, and every question in its place; the one being heard can be answered. */
export function QuestionPaper({ session, ...state }: { session: Session } & PaperState) {
  const { paper } = session;
  const { current } = state;
  return (
    <div>
      <p className="text-sm font-bold">Questions {numbersOf(session.segments)}</p>
      <p className="mb-3 text-sm text-muted-foreground">
        {rubricOf(session, current?.q ?? session.segments[0]!.q).map((r) => (
          <span key={r} className="block">
            {r}
          </span>
        ))}
      </p>
      {paper.kind === 'notes' || paper.kind === 'form' ? <Sheet session={session} {...state} /> : paper.kind === 'choice' ? <Choices session={session} {...state} /> : <Picks session={session} {...state} />}
    </div>
  );
}

function Sheet({ session, current, shown, slips = [], typed = '', onType, onSend, box, resultOf }: { session: Session } & PaperState) {
  const { paper, segments } = session;
  const form = paper.kind === 'form';
  const line = (g: Segment) => {
    if (g.q.kind !== 'gap') return null;
    const on = g === current;
    const result = resultOf(g);
    return (
      <span className="leading-9">
        {g.q.before}
        {on && !shown ? (
          <Input ref={box} value={typed} onChange={(e) => onType?.(e.target.value)} aria-label={`Câu ${g.numbers[0]}`} autoComplete="off" autoCapitalize="off" spellCheck={false} className="mx-1 inline-flex h-9 w-40 text-base" />
        ) : on || result !== undefined ? (
          <Mark ok={on ? slips.length === 0 && result !== false : Boolean(result)}>{answerText(g)}</Mark>
        ) : (
          <span className="mx-1 inline-block w-24 border-b-2 border-dotted border-muted-foreground/60" aria-label="chỗ trống" />
        )}
        {g.q.after}
      </span>
    );
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSend?.();
      }}
      className="rounded-xl border-2 px-4 py-3"
    >
      <h3 className="mb-1.5 text-center font-bold">{paper.title}</h3>
      <ul className={cn(form && 'divide-y')}>
        {paper.rows.map((r, i) => {
          if ('head' in r)
            return (
              <li key={i} className="pt-2 font-semibold">
                {r.head}
              </li>
            );
          const g = 'q' in r ? segments[r.q]! : undefined;
          return (
            <li key={i} className={cn('flex gap-2 rounded-lg', !form && 'pl-2', g && g === current && 'bg-primary/5')}>
              {g ? (
                <span className="flex w-9 shrink-0 justify-end pt-1.5">
                  <Number g={g} on={g === current} />
                </span>
              ) : (
                <span className="w-9 shrink-0 pr-1.5 text-right leading-9 text-muted-foreground">•</span>
              )}
              {g ? line(g) : <span className="leading-9 text-muted-foreground">{'text' in r && r.text}</span>}
            </li>
          );
        })}
      </ul>
      {current && !shown && (
        <Button type="submit" size="sm" className="mt-3" disabled={!typed.trim()}>
          Trả lời
        </Button>
      )}
    </form>
  );
}

function Choices({ session, current, shown, slips = [], chosen = '', fixed = '', onLetter, onSend, resultOf }: { session: Session } & PaperState) {
  return (
    <ol className="space-y-2.5">
      {session.segments.map((g) => {
        const { q } = g;
        if (q.kind !== 'choice' && q.kind !== 'two') return null;
        const on = g === current;
        const result = resultOf(g);
        // while the sheet is only read, every question is open, as on paper
        const open = on || !current;
        return (
          <li key={g.id} className={cn(on && 'rounded-xl border-2 p-3')}>
            <p className={cn('leading-snug', on ? 'text-lg font-semibold' : 'text-sm', !open && 'text-muted-foreground')}>
              <Number g={g} on={on} />
              {q.ask}
              {!on && result !== undefined && (
                <span className="ml-1.5">
                  <Mark ok={result}>{answerText(g)}</Mark>
                </span>
              )}
            </p>
            {open && result === undefined && !on && (
              <ul className="ml-8 mt-1 text-sm text-muted-foreground">
                {q.options.map((o, i) => (
                  <li key={o}>
                    <b className="mr-1.5 font-semibold">{LETTERS[i]}</b>
                    {o}
                  </li>
                ))}
              </ul>
            )}
            {on && (
              <ul className="mt-3 space-y-2">
                {q.options.map((o, i) => {
                  const letter = LETTERS[i]!;
                  const right = (shown && rightAnswer(q).includes(letter)) || fixed.includes(letter);
                  const slip = slips.includes(letter);
                  const picked = chosen.includes(letter);
                  return (
                    <li key={o}>
                      <button
                        type="button"
                        disabled={shown || slip || fixed.includes(letter)}
                        aria-pressed={q.kind === 'two' ? picked : undefined}
                        onClick={() => onLetter?.(letter)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl border px-4 py-2.5 text-left',
                          !shown && !slip && 'hover:border-primary/50 hover:bg-accent/50',
                          picked && 'border-primary bg-primary/5',
                          right && 'border-success bg-success/10',
                          slip && 'border-destructive/40 text-muted-foreground line-through',
                        )}
                      >
                        <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold', picked && !right && 'bg-primary text-primary-foreground')}>
                          {right ? <Check className="size-4 text-success" aria-hidden /> : slip ? <X className="size-4 text-destructive" aria-hidden /> : letter}
                        </span>
                        {o}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {on && q.kind === 'two' && !shown && (
              <Button size="sm" className="mt-3" disabled={chosen.length !== 2} onClick={onSend}>
                Trả lời ({chosen.length}/2)
              </Button>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Picks({ session, current, shown, slips = [], onLetter, resultOf }: { session: Session } & PaperState) {
  const { paper, segments } = session;
  const live = Boolean(current) && !shown;
  const letterOf = (g: Segment) => (g === current ? (shown ? rightAnswer(g.q) : '') : resultOf(g) === undefined ? '' : rightAnswer(g.q));
  // a letter that may be used once is gone when its place is found
  const used = paper.reuse ? '' : segments.filter((g) => g !== current).map(letterOf).join('');
  const wrong = slips.join('');
  const right = current && shown ? rightAnswer(current.q) : '';
  const items = (
    <ol className={cn('gap-x-4 gap-y-1.5', paper.kind === 'map' ? 'grid sm:grid-cols-2' : 'space-y-1.5')}>
      {segments.map((g) => {
        if (g.q.kind !== 'pick') return null;
        const on = g === current;
        const letter = letterOf(g);
        return (
          <li key={g.id} className={cn('flex items-center justify-between gap-2 rounded-lg px-2 py-1', on && 'bg-primary/10 font-semibold')}>
            <span>
              <Number g={g} on={on} />
              {g.q.item}
            </span>
            <span className={cn('flex size-7 shrink-0 items-center justify-center rounded border-2 font-bold', letter ? (resultOf(g) ? 'border-success text-success' : 'border-warning') : on ? 'border-primary' : 'border-dashed')}>{letter}</span>
          </li>
        );
      })}
    </ol>
  );
  if (paper.kind === 'map')
    return (
      <div className="space-y-3">
        <h3 className="font-bold">{paper.title}</h3>
        <ListenMap id={paper.map!} wrong={wrong} right={right} used={used} onPick={live ? onLetter : undefined} />
        {items}
      </div>
    );
  return (
    <div className="space-y-3">
      <h3 className="font-semibold leading-snug">{paper.title}</h3>
      <ul className="grid gap-1.5 rounded-xl border-2 p-2">
        {paper.options!.map((o, i) => {
          const letter = LETTERS[i]!;
          const slip = wrong.includes(letter);
          const gone = used.includes(letter);
          return (
            <li key={o}>
              <button
                type="button"
                disabled={!live || slip || gone}
                onClick={() => onLetter?.(letter)}
                className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left', live && !slip && !gone && 'hover:bg-accent', gone && 'text-muted-foreground/60', slip && 'text-muted-foreground line-through', right.includes(letter) && 'bg-success/10 font-medium')}
              >
                <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold', right.includes(letter) && 'bg-success text-white')}>{letter}</span>
                {o}
              </button>
            </li>
          );
        })}
      </ul>
      {items}
    </div>
  );
}
