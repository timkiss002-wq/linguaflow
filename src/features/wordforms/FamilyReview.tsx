import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PosBadge } from '@/features/vocabulary/PosBadge';
import { cn } from '@/lib/utils';
import { FORM_POS, gradeForm, splitExample, type Family, type FamilyIndex, type FormPos } from '@/lib/wordforms';
import { blankPos, formsOf, headOf, matches, saveResult } from '@/lib/wordforms/progress';
import { useRecordWordForm } from './api';

type State = 'right' | 'wrong' | undefined;

/** Review a few families: 1) fill the table, 2) fill the gap in a sentence. A wrong answer is retyped until right. */
export function FamilyReview({ families, index, onExit }: { families: Family[]; index: FamilyIndex; onExit: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [state, setState] = useState<Record<string, State>>({});
  /** families with at least one wrong first answer */
  const [missed, setMissed] = useState<Set<string>>(new Set());
  const tried = useRef(new Set<string>());
  const root = useRef<HTMLDivElement>(null);
  const record = useRecordWordForm();

  const [examples] = useState(() =>
    families.flatMap((f) => (f.examples.length ? [{ family: f, example: f.examples[Math.floor(Math.random() * f.examples.length)]! }] : [])),
  );
  const cells = families.flatMap((f) => blankPos(f).map((p) => `${f.id}:${p}`));
  const keys = step === 1 ? cells : examples.map((e) => `gap:${e.family.id}`);
  const right = keys.filter((k) => state[k] === 'right').length;

  const check = (key: string, family: Family, accepted: string[], pos: FormPos, exercise: 'grid' | 'gap') => {
    const value = typed[key]?.trim();
    if (!value || state[key] === 'right') return state[key] === 'right';
    const ok = matches(accepted, value);
    setState((s) => ({ ...s, [key]: ok ? 'right' : 'wrong' }));
    // only the first answer counts for the results
    if (!tried.current.has(key)) {
      tried.current.add(key);
      if (!ok) setMissed((m) => new Set(m).add(family.id));
      const graded = ok ? ({ result: 'correct', typedPos: null } as const) : gradeForm(index, family, accepted[0]!, value);
      record.mutate({ family_id: family.id, exercise, expected: accepted[0]!, expected_pos: pos, typed: value, typed_pos: graded.typedPos, result: graded.result });
    }
    return ok;
  };

  const focusNext = (from: HTMLInputElement) => {
    const all = [...(root.current?.querySelectorAll<HTMLInputElement>('input[data-cell]') ?? [])];
    all.slice(all.indexOf(from) + 1).find((i) => !i.readOnly)?.focus();
  };

  const field = (key: string, family: Family, accepted: string[], pos: FormPos, exercise: 'grid' | 'gap', label: string) => (
    <input
      data-cell
      aria-label={label}
      value={typed[key] ?? ''}
      readOnly={state[key] === 'right'}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="off"
      spellCheck={false}
      onChange={(e) => {
        setTyped((t) => ({ ...t, [key]: e.target.value }));
        setState((s) => ({ ...s, [key]: undefined }));
      }}
      onBlur={() => check(key, family, accepted, pos, exercise)}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        const input = e.currentTarget;
        // wrong: stay here and select it, ready to retype
        if (check(key, family, accepted, pos, exercise)) focusNext(input);
        else input.select();
      }}
      className={cn(
        'w-full min-w-32 rounded border bg-background px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring',
        state[key] === 'right' && 'border-success bg-success/10 text-success',
        state[key] === 'wrong' && 'border-destructive bg-destructive/10',
      )}
    />
  );
  const answer = (key: string, accepted: string[]) =>
    state[key] === 'wrong' && <p className="mt-1 text-xs text-destructive">Đáp án: {accepted.join(' / ')} — gõ lại</p>;

  const finish = () => {
    families.forEach((f) => saveResult(f.id, !missed.has(f.id)));
    setStep(3);
  };

  if (step === 3)
    return (
      <div className="mx-auto max-w-lg space-y-4 text-center">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h2 className="text-2xl font-semibold">Ôn xong {families.length} họ từ</h2>
        <p className="text-muted-foreground">{families.length - missed.size} họ từ đúng ngay lần đầu</p>
        {missed.size > 0 && <p className="text-sm">Cần ôn lại: {families.filter((f) => missed.has(f.id)).map((f) => headOf(f).word).join(', ')}</p>}
        <Button onClick={onExit}>Về bảng tổng hợp</Button>
      </div>
    );

  return (
    <div ref={root} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{step === 1 ? 'Bước 1 · Điền vào bảng' : 'Bước 2 · Điền từ vào câu'}</h2>
        <span className="text-sm tabular-nums text-muted-foreground">
          Đúng {right}/{keys.length} · Enter để kiểm tra
        </span>
      </div>

      {step === 1 ? (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <table className="w-full min-w-[800px] text-sm">
            <thead className="bg-muted/60 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th className="min-w-32 p-2">Từ gốc</th>
                <th className="min-w-40 p-2">Giải thích</th>
                {FORM_POS.map((p) => (
                  <th key={p} className="p-2">
                    <PosBadge pos={p} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {families.map((f) => {
                const head = headOf(f);
                return (
                  <tr key={f.id} className="align-top">
                    <td className="p-2 font-medium">{head.word}</td>
                    <td className="p-2">{head.meaning_vi}</td>
                    {FORM_POS.map((p) => {
                      const key = `${f.id}:${p}`;
                      const accepted = formsOf(f, p);
                      return (
                        <td key={p} className="p-2">
                          {blankPos(f).includes(p) ? (
                            <>
                              {field(key, f, accepted, p, 'grid', `${head.word} ${p}`)}
                              {answer(key, accepted)}
                              {state[key] === 'right' && accepted.length > 1 && <p className="mt-1 text-xs text-muted-foreground">Cũng có: {accepted.join(', ')}</p>}
                            </>
                          ) : p === head.pos ? (
                            <span className="text-muted-foreground">{head.word}</span>
                          ) : (
                            <span className="text-muted-foreground/50">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Card className="divide-y p-0">
          {examples.map(({ family, example }, i) => {
            const key = `gap:${family.id}`;
            const s = splitExample(example.sentence);
            return (
              <div key={key} className="p-4">
                <p className="flex flex-wrap items-center gap-1.5 leading-relaxed">
                  <span>
                    {i + 1}. {s.before}
                  </span>
                  <span className="inline-block w-44">{field(key, family, [s.answer], example.answer_pos, 'gap', `Câu ${i + 1}`)}</span>
                  <span className="text-primary">({headOf(family).word})</span>
                  <span>{s.after}</span>
                </p>
                {answer(key, [s.answer])}
                {state[key] === 'right' && <p className="mt-1 text-xs text-muted-foreground">{example.why}</p>}
              </div>
            );
          })}
        </Card>
      )}

      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={onExit}>
          Dừng ôn (chưa lưu)
        </Button>
        <Button disabled={right < keys.length} onClick={() => (step === 1 && examples.length ? setStep(2) : finish())}>
          {step === 1 && examples.length ? 'Sang bước 2' : 'Hoàn thành'} <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
