import { Check, CheckCircle2, ThumbsUp, X, XCircle } from 'lucide-react';
import { Fragment, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { DiffView } from '@/features/dictation/DiffView';
import { fieldOf, spotText, type Answers, type ChoicePart, type ClozePart, type GapPart, type Mark, type MatchPart, type OpenPart, type SpotPart, type Token, type WritePart } from '@/lib/book';
import { cn } from '@/lib/utils';
import { Rich } from './Rich';

/** What every part of a worksheet gets from it. */
export interface PartProps<P> {
  part: P;
  p: number;
  answers: Answers;
  set: (key: string, value: string | undefined) => void;
  /** the marks by key once the sheet is checked, and for answers that were right in an earlier round */
  mark: (key: string) => Mark | undefined;
  /** the sheet is checked: nothing can be changed until the wrong ones are done again */
  done: boolean;
  onEnter: (e: KeyboardEvent<HTMLElement>) => void;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E'];
const row = 'px-4 py-3.5 sm:px-5';
const list = 'divide-y rounded-2xl border bg-card shadow-soft';

/** Right or wrong under an answer: the key when it was wrong, the reason, then anything more. */
function Result({ ok, answer, why, children, more }: { ok: boolean; answer?: ReactNode; why?: string; children?: ReactNode; more?: ReactNode }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div className="flex gap-2 text-sm" data-result={ok ? 'right' : 'wrong'}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', ok ? 'text-success' : 'text-destructive')} aria-label={ok ? 'Đúng' : 'Sai'} />
      <div className="min-w-0 space-y-1">
        {!ok && answer !== undefined && (
          <p>
            Đáp án: <b lang="en">{answer}</b>
          </p>
        )}
        {children}
        {why && (
          <p className="text-muted-foreground">
            <Rich text={why} />
          </p>
        )}
        {more}
      </div>
    </div>
  );
}

const Num = ({ n }: { n?: string }) => (n ? <span className="mr-1.5 font-semibold tabular-nums text-muted-foreground">{/^\d+$/.test(n) ? `${n}.` : n}</span> : null);

const boxTone = (m?: Mark) => cn(m && (m.ok ? 'border-success bg-success/10' : 'border-destructive bg-destructive/10'));

function Box({ k, value, label, mark, set, onEnter, onFocus, wide }: { k: string; value: string; label: string; mark?: Mark; set: (v: string) => void; onEnter: PartProps<unknown>['onEnter']; onFocus?: () => void; wide?: boolean }) {
  return (
    <input
      data-box={k}
      aria-label={label}
      lang="en"
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      value={value}
      disabled={Boolean(mark)}
      onChange={(e) => set(e.target.value)}
      onFocus={onFocus}
      onKeyDown={onEnter}
      style={wide ? undefined : { width: `${Math.max(11, value.length + 3)}ch` }}
      className={cn(
        'h-9 max-w-full rounded-md border border-input bg-background px-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-100',
        wide ? 'w-full sm:max-w-md' : 'mx-0.5 inline-block text-center align-middle',
        boxTone(mark),
      )}
    />
  );
}

/** The word bank. Pressing a word puts it into the box that was last used, or into the first empty one. */
function Bank({ words, used, onPick }: { words: string[]; used: string[]; onPick: (w: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl border bg-muted/50 p-3" role="group" aria-label="Từ cho sẵn">
      {words.map((w) => {
        // also when its ending was changed: exaggerate → exaggerated
        const taken = used.some((u) => u.trim().toLowerCase().startsWith(w.slice(0, -1).toLowerCase()));
        return (
          <button
            key={w}
            type="button"
            lang="en"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(w)}
            className={cn('rounded-lg border bg-card px-2.5 py-1 text-sm font-medium hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', taken && 'text-muted-foreground line-through')}
          >
            {w}
          </button>
        );
      })}
    </div>
  );
}

/** Keeps which box was used last, for the bank. */
function useBank(keys: string[], { answers, set, mark }: Pick<PartProps<unknown>, 'answers' | 'set' | 'mark'>) {
  const [last, setLast] = useState<string | null>(null);
  const pick = (w: string) => {
    const open = keys.filter((k) => !mark(k));
    const key = last && open.includes(last) ? last : open.find((k) => !answers[k]?.trim());
    if (!key) return;
    set(key, w);
    const next = open.find((k) => k !== key && !answers[k]?.trim());
    setLast(next ?? null);
    if (next) document.querySelector<HTMLElement>(`[data-box="${CSS.escape(next)}"]`)?.focus({ preventScroll: true });
  };
  return { pick, onFocus: (k: string) => () => setLast(k), used: keys.map((k) => answers[k] ?? '') };
}

export function Choice({ part, p, answers, set, mark }: PartProps<ChoicePart>) {
  return (
    <ol className={list}>
      {part.items.map((x) => {
        const k = fieldOf(p, x.n);
        const m = mark(k);
        const mine = answers[k];
        return (
          <li key={x.n} className={cn(row, 'space-y-3')}>
            <p className="leading-relaxed" lang="en">
              <Num n={x.n} />
              <Rich text={x.q.replace('___', '______')} />
            </p>
            <div className={cn('flex gap-2', part.stack ? 'flex-col' : 'flex-wrap')} role="group" aria-label={`Lựa chọn câu ${x.n}`}>
              {x.o.map((o, i) => {
                const picked = mine === String(i);
                return (
                  <button
                    key={o}
                    type="button"
                    data-first={i === 0 || undefined}
                    aria-pressed={picked}
                    disabled={Boolean(m)}
                    onClick={() => set(k, String(i))}
                    className={cn(
                      'flex min-h-10 items-center gap-2 rounded-lg border px-3 py-1.5 text-left text-[15px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      !m && (picked ? 'border-primary bg-primary text-primary-foreground' : 'bg-background hover:border-primary/50 hover:bg-accent/60'),
                      m && i === x.a && 'border-success bg-success/10',
                      m && picked && i !== x.a && 'border-destructive bg-destructive/10',
                      m && !picked && i !== x.a && 'text-muted-foreground',
                    )}
                  >
                    {x.o.length > 2 && <span className={cn('text-xs font-bold', picked && !m ? 'opacity-80' : 'text-muted-foreground')}>{LETTERS[i]}</span>}
                    <span lang="en">{o}</span>
                  </button>
                );
              })}
            </div>
            {m && <Result ok={m.ok} answer={x.o[x.a]} why={x.w} />}
          </li>
        );
      })}
    </ol>
  );
}

export function Gap(props: PartProps<GapPart>) {
  const { part, p, answers, set, mark, onEnter } = props;
  const keys = part.items.map((x) => fieldOf(p, x.n));
  const bank = useBank(keys, props);
  return (
    <div className="space-y-3">
      {part.bank && <Bank words={part.bank} used={bank.used} onPick={bank.pick} />}
      <ol className={list}>
        {part.items.map((x) => {
          const k = fieldOf(p, x.n);
          const m = mark(k);
          const cut = x.q.split('___');
          const box = <Box k={k} label={`Câu ${x.n}`} value={answers[k] ?? ''} mark={m} set={(v) => set(k, v)} onEnter={onEnter} onFocus={bank.onFocus(k)} wide={cut.length !== 2} />;
          return (
            <li key={x.n} className={cn(row, 'space-y-2.5')}>
              <div className="leading-loose" lang="en">
                <Num n={x.n} />
                {cut.length === 2 ? (
                  <>
                    <Rich text={cut[0]!} />
                    {box}
                    <Rich text={cut[1]!} />
                  </>
                ) : (
                  <Rich text={x.q.replaceAll('___', '______')} />
                )}
              </div>
              {cut.length !== 2 && box}
              {m && <Result ok={m.ok} answer={x.a[0]} why={x.w} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Cloze(props: PartProps<ClozePart>) {
  const { part, p, answers, set, mark, onEnter } = props;
  const bank = useBank(part.items.map((x) => fieldOf(p, x.n)), props);
  const shown = part.items.some((x) => mark(fieldOf(p, x.n)));
  const gap = (n: string) => {
    const k = fieldOf(p, n);
    const m = mark(k);
    return (
      <span key={`g${n}`} className="whitespace-nowrap">
        <span className="text-xs font-semibold text-muted-foreground">({n})</span>
        {part.options ? (
          <select
            data-box={k}
            aria-label={`Chỗ trống ${n}`}
            value={answers[k] ?? ''}
            disabled={Boolean(m)}
            onChange={(e) => set(k, e.target.value || undefined)}
            className={cn('mx-1 h-9 rounded-md border border-input bg-background px-1.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-100', boxTone(m))}
          >
            <option value="">…</option>
            {part.options.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        ) : (
          <Box k={k} label={`Chỗ trống ${n}`} value={answers[k] ?? ''} mark={m} set={(v) => set(k, v)} onEnter={onEnter} onFocus={bank.onFocus(k)} />
        )}
      </span>
    );
  };
  const filled = (s: string) => s.split(/(\{\d+\})/).map((t, i) => (/^\{\d+\}$/.test(t) ? gap(t.slice(1, -1)) : <Rich key={i} text={t} />));
  return (
    <div className="space-y-3">
      {part.bank && <Bank words={part.bank} used={bank.used} onPick={bank.pick} />}
      <div className={cn(list, 'divide-y-0 overflow-hidden')} lang="en">
        {part.text && (
          <div className="space-y-3 p-4 leading-[2.6rem] sm:p-5">
            {part.text.map((t) => (
              <p key={t}>{filled(t)}</p>
            ))}
          </div>
        )}
        {part.table && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-[15px]">
              <thead className="bg-muted/60 text-left text-sm">
                <tr>
                  {part.table.head.map((h) => (
                    <th key={h} className="px-3 py-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {part.table.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c, j) => (
                      <td key={j} className="px-3 py-2 align-baseline leading-loose">
                        {filled(c)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {shown && (
        <ol className={cn(list, 'grid divide-y-0 p-4 sm:grid-cols-2 sm:gap-x-6 sm:p-5')}>
          {part.items.map((x) => {
            const m = mark(fieldOf(p, x.n));
            return m ? (
              <li key={x.n} className="py-1.5">
                <Result ok={m.ok} why={x.w}>
                  <p>
                    <Num n={x.n} />
                    <b lang="en">{x.a.join(' / ')}</b>
                  </p>
                </Result>
              </li>
            ) : null;
          })}
        </ol>
      )}
    </div>
  );
}

export function Match({ part, p, answers, set, mark }: PartProps<MatchPart>) {
  // options that say more than their letter are listed once, above the questions
  const long = part.options.some(([, t]) => t.length > 14);
  return (
    <div className="space-y-3">
      {long && (
        <ul className="space-y-1 rounded-xl border bg-muted/50 px-4 py-3 text-[15px]" lang="en">
          {part.options.map(([k, t]) => (
            <li key={k} className="flex gap-2">
              <b className="w-4 shrink-0">{k}</b> {t}
            </li>
          ))}
        </ul>
      )}
      <ol className={list}>
        {part.items.map((x) => {
          const k = fieldOf(p, x.n);
          const m = mark(k);
          return (
            <li key={x.n} className={cn(row, 'space-y-2.5')}>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <p className="leading-relaxed" lang="en">
                  <Num n={x.n} />
                  <Rich text={x.q} />
                </p>
                <div className="w-32 shrink-0">
                  <NativeSelect data-box={k} aria-label={`Câu ${x.n}`} value={answers[k] ?? ''} disabled={Boolean(m)} onChange={(e) => set(k, e.target.value || undefined)} className={cn('disabled:opacity-100', boxTone(m))}>
                    <option value="">Chọn…</option>
                    {part.options.map(([o, t]) => (
                      <option key={o} value={o}>
                        {long ? o : t}
                      </option>
                    ))}
                  </NativeSelect>
                </div>
              </div>
              {m && <Result ok={m.ok} answer={long ? `${x.a}. ${part.options.find(([o]) => o === x.a)![1]}` : part.options.find(([o]) => o === x.a)![1]} why={x.w} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Write({ part, p, answers, set, mark, onEnter, onAccept }: PartProps<WritePart> & { onAccept: (key: string) => void }) {
  return (
    <ol className={list}>
      {part.items.map((x) => {
        const k = fieldOf(p, x.n);
        const m = mark(k);
        const mine = answers[k];
        /** the accepted answer nearest to what was written */
        const best = m?.checked?.closest ?? x.a[0]!;
        return (
          <li key={x.n} className={cn(row, 'space-y-2.5')}>
            <p className="leading-relaxed" lang="en">
              <Num n={x.n} />
              <Rich text={x.q} />
            </p>
            {(x.start || x.use) && (
              <p className="text-sm">
                <span className="text-muted-foreground">{x.start ? 'Bắt đầu bằng: ' : 'Dùng: '}</span>
                <b lang="en">{x.start ? `${x.start} …` : x.use}</b>
              </p>
            )}
            <Textarea
              data-box={k}
              aria-label={`Câu ${x.n}`}
              lang="en"
              rows={2}
              // a sentence to correct is there already, so only the mistake has to be changed
              value={mine ?? (part.fix ? x.q : '')}
              disabled={Boolean(m)}
              onChange={(e) => set(k, e.target.value)}
              onKeyDown={onEnter}
              autoComplete="off"
              spellCheck={false}
              className={cn('text-base disabled:opacity-100', boxTone(m))}
            />
            {m && (
              <Result
                ok={m.ok}
                why={x.w}
                more={
                  <>
                    {x.a.length > 1 && (
                      <details>
                        <summary className="cursor-pointer text-muted-foreground">Cách viết khác cũng đúng</summary>
                        <ul className="mt-1 list-disc pl-5" lang="en">
                          {x.a
                            .filter((a) => a !== best)
                            .map((a) => (
                              <li key={a}>{a}</li>
                            ))}
                        </ul>
                      </details>
                    )}
                    {!m.ok && m.checked && (
                      <Button type="button" size="sm" variant="ghost" className="-ml-2" onClick={() => onAccept(k)}>
                        <ThumbsUp /> Câu của tôi cũng đúng
                      </Button>
                    )}
                  </>
                }
              >
                {m.ok ? (
                  m.checked?.verdict === 'spelling' && (
                    <p>
                      Đúng, chỉ sai chính tả. Đáp án: <b lang="en">{best}</b>
                    </p>
                  )
                ) : (
                  <>
                    {m.checked && <DiffView result={m.checked.diff} language="en" reveal />}
                    <p>
                      Đáp án: <b lang="en">{best}</b>
                    </p>
                  </>
                )}
              </Result>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Spot({ part, p, ...rest }: PartProps<SpotPart>) {
  return (
    <ol className={list}>
      {part.items.map((x) => (
        <li key={x.n || 'p'} className={cn(row, 'space-y-3')}>
          <SpotItem item={x} field={fieldOf(p, x.n)} {...rest} />
        </li>
      ))}
    </ol>
  );
}

function SpotItem({ item, field, answers, set, mark, done, onEnter }: Omit<PartProps<SpotPart>, 'part' | 'p'> & { item: SpotPart['items'][number]; field: string }) {
  const { tokens, marks } = useMemo(() => spotText(item.text), [item.text]);
  const [full, setFull] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const wanted = useRef<string | null>(null);
  const key = (t: Token) => `${field}.${t.i}`;
  const markOf = (k: number | undefined) => (k === undefined ? undefined : mark(`${field}#${k}`));
  const chosen = tokens.filter((t) => t.pick && answers[key(t)] !== undefined);
  /** mistakes corrected in an earlier round stay as they are */
  const settled = (t: Token) => Boolean(markOf(t.mark)?.ok);
  const locked = marks.every((_, k) => markOf(k)?.ok);
  const segments = item.text.includes('{');

  const press = (t: Token) => {
    if (answers[key(t)] !== undefined) {
      set(key(t), undefined);
      setFull(false);
      return;
    }
    const open = chosen.filter((c) => !settled(c));
    const room = marks.filter((_, k) => !markOf(k)?.ok).length;
    // one mistake in the sentence: another choice replaces the first
    if (marks.length === 1) for (const c of open) set(key(c), undefined);
    else if (open.length >= room) {
      setFull(true);
      return;
    }
    set(key(t), '');
    wanted.current = key(t);
  };
  // within the press itself, or a phone would not open its keyboard
  useLayoutEffect(() => {
    if (!wanted.current) return;
    box.current?.querySelector<HTMLInputElement>(`[data-box="${CSS.escape(wanted.current)}"]`)?.focus();
    wanted.current = null;
  });
  /** Arrow keys walk from word to word, so the text is one stop for the Tab key. */
  const walk = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const all = [...(box.current?.querySelectorAll<HTMLButtonElement>('button[data-word]:not(:disabled)') ?? [])];
    all[all.indexOf(e.currentTarget) + step]?.focus();
  };
  const firstWord = tokens.find((t) => t.pick)?.i;

  return (
    <>
      <div ref={box} className={cn(marks.length > 1 && 'text-[17px]', 'leading-[2.4rem]')} lang="en">
        <Num n={item.n} />
        {tokens.map((t) => {
          if (t.br) return <span key={t.i} className="block h-2" aria-hidden />;
          const m = markOf(t.mark);
          const mine = answers[key(t)];
          const on = mine !== undefined;
          const lastOfMark = t.mark !== undefined && tokens[t.i + 1]?.mark !== t.mark;
          if (!t.pick) return <span key={t.i}>{t.text + t.after}</span>;
          // a full stop stays with what stands before it, or it can go to the next line alone
          const [, stop = '', rest = ''] = /^(\S*)([\s\S]*)$/.exec(t.after)!;
          const entry = on && !done && !m;
          const right = m && lastOfMark;
          return (
            <Fragment key={t.i}>
              <span className={cn(!entry && !right && 'whitespace-nowrap')}>
                <button
                  type="button"
                  data-word={t.i}
                  data-first={t.i === firstWord || undefined}
                  tabIndex={t.i === firstWord ? 0 : -1}
                  aria-pressed={on}
                  disabled={done || locked || settled(t)}
                  onClick={() => press(t)}
                  onKeyDown={walk}
                  className={cn(
                    // the words stand as close as in any text; a finger has more room than the word itself
                    "relative -mx-0.5 rounded px-0.5 text-left align-baseline leading-snug after:absolute after:-inset-x-0.5 after:-inset-y-1.5 after:content-[''] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    segments && 'underline decoration-muted-foreground/60 underline-offset-4',
                    !m && !done && !on && 'hover:bg-accent',
                    !m && !done && on && 'bg-destructive/10 text-destructive line-through decoration-2',
                    m && 'line-through decoration-2',
                    m && (m.ok ? 'text-success' : 'bg-destructive/10 text-destructive'),
                    done && !m && on && 'bg-muted text-muted-foreground',
                  )}
                >
                  {t.text}
                </button>
                {entry && (
                  <span className="whitespace-nowrap">
                    <Box k={key(t)} label={`Sửa “${t.text}” thành`} value={mine} set={(v) => set(key(t), v)} onEnter={onEnter} />
                    {stop}
                  </span>
                )}
                {right && <b className={cn('ml-1', !stop && 'mr-1', m.ok ? 'text-success' : 'text-foreground')}>{marks[t.mark!]!.right[0]}</b>}
                {!entry && stop}
              </span>
              {rest}
            </Fragment>
          );
        })}
      </div>
      {!done && marks.length > 1 && (
        <p className="text-sm text-muted-foreground" role="status">
          Đã chọn {chosen.length}/{marks.length} chỗ{full && '. Bấm lại vào một chỗ đã chọn để bỏ bớt, rồi chọn chỗ khác'}.
        </p>
      )}
      {done && (
        <ol className={cn('space-y-2', marks.length > 1 && 'border-t pt-3')}>
          {marks.map((w, k) => {
            const m = markOf(k);
            const typed = tokens.find((t) => t.mark === k && answers[key(t)])?.i;
            return m ? (
              <li key={k}>
                <Result ok={m.ok} why={item.w[k]}>
                  {/* with one mistake the sentence itself already shows the correction */}
                  {marks.length > 1 && (
                    <p lang="en">
                      {w.wrong} → <b>{w.right[0]}</b>
                    </p>
                  )}
                  {!m.ok && typed !== undefined && (
                    <p>
                      Bạn viết: <span lang="en">{answers[`${field}.${typed}`]}</span>
                    </p>
                  )}
                </Result>
              </li>
            ) : null;
          })}
          {chosen
            .filter((t) => t.mark === undefined)
            .map((t) => (
              <li key={`x${t.i}`} className="flex gap-2 text-sm text-muted-foreground">
                <X className="mt-0.5 size-4 shrink-0" aria-hidden /> “{t.text}” không sai.
              </li>
            ))}
        </ol>
      )}
    </>
  );
}

const countWords = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function Open({ part, p, answers, set, seen, onSeen, model }: Pick<PartProps<OpenPart>, 'part' | 'p' | 'answers' | 'set'> & { seen: boolean; onSeen: () => void; model: ReactNode }) {
  return (
    <div className="space-y-3">
      <ol className={list}>
        {part.items.map((x, i) => {
          const k = fieldOf(p, x.n ?? `o${i}`);
          const mine = answers[k] ?? '';
          const n = countWords(mine);
          return (
            <li key={k} className={cn(row, 'space-y-2')}>
              <p className="leading-relaxed" lang="en">
                <Num n={x.n} />
                <Rich text={x.q} />
              </p>
              {x.hint && (
                <p className="text-sm text-muted-foreground">
                  <Rich text={x.hint} />
                </p>
              )}
              <Textarea aria-label={x.n ? `Câu ${x.n}` : x.q} lang="en" rows={x.rows ?? 2} value={mine} onChange={(e) => set(k, e.target.value || undefined)} className="text-base leading-relaxed" />
              {x.words && (
                <p className={cn('text-right text-xs tabular-nums text-muted-foreground', n >= x.words[0] && (!x.words[1] || n <= x.words[1]) && 'font-medium text-success')}>
                  {n} từ · cần {x.words[1] ? `${x.words[0]}–${x.words[1]}` : `ít nhất ${x.words[0]}`}
                </p>
              )}
            </li>
          );
        })}
      </ol>
      {part.model &&
        (seen ? (
          model
        ) : (
          <Button type="button" variant="outline" onClick={onSeen}>
            <Check /> Xong, xem bài mẫu
          </Button>
        ))}
    </div>
  );
}
