import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import data from '../../content/ielts-advanced/units.json';

type Unit = (typeof data.units)[number];

const same = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.toLowerCase();

/** /tu-vung-advanced — word lists by unit (Vocabulary for IELTS Advanced) with original gap-fill sentences. */
export default function AdvancedVocabPage() {
  const [n, setN] = useState(1);
  const unit = data.units.find((u) => u.unit === n)!;
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Từ vựng Advanced</h1>
      <div className="flex flex-wrap gap-2">
        {data.units.map((u) => (
          <Button key={u.unit} variant={u.unit === n ? 'default' : 'outline'} onClick={() => setN(u.unit)}>
            Unit {u.unit}
          </Button>
        ))}
      </div>
      <h2 className="text-lg font-semibold">{unit.title}</h2>
      <details className="rounded-xl border bg-card p-4" open>
        <summary className="cursor-pointer font-semibold">Từ vựng ({unit.words.length})</summary>
        <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm lg:grid-cols-3">
          {unit.words.map((w) => (
            <li key={w.en}>
              <span className="font-medium" lang="en">{w.en}</span> — <span className="text-muted-foreground">{w.vi}</span>
            </li>
          ))}
        </ul>
      </details>
      <Exercise key={unit.unit} unit={unit} />
    </div>
  );
}

function Exercise({ unit }: { unit: Unit }) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const bank = unit.items.map((it) => it.answer.toLowerCase()).sort();
  const right = unit.items.filter((it) => same(values[it.id] ?? '', it.answer)).length;
  return (
    <form
      className="space-y-3 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        setChecked(true);
      }}
    >
      <h3 className="font-semibold">Điền từ vào chỗ trống</h3>
      <p className="flex flex-wrap gap-1.5 text-sm" lang="en">
        {bank.map((w) => (
          <span key={w} className="rounded-full border px-2 py-0.5">{w}</span>
        ))}
      </p>
      <ol className="list-decimal space-y-2 pl-5 leading-9" lang="en">
        {unit.items.map((it) => {
          const ok = same(values[it.id] ?? '', it.answer);
          return (
            <li key={it.id}>
              {it.before}
              <input
                aria-label="Ô trống"
                autoComplete="off"
                spellCheck={false}
                value={values[it.id] ?? ''}
                onChange={(e) => setValues({ ...values, [it.id]: e.target.value })}
                className={cn('mx-1 w-44 rounded-md border-b-2 border-primary/40 bg-muted/40 px-2 text-center', checked && (ok ? 'border-success text-success' : 'border-destructive'))}
              />
              {it.after}
              {checked && !ok && <span className="ml-2 text-sm font-semibold text-destructive">→ {it.answer}</span>}
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-3">
        <Button type="submit">Kiểm tra</Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setValues({});
            setChecked(false);
          }}
        >
          Làm lại
        </Button>
        {checked && <span className="text-sm font-medium">Đúng {right}/{unit.items.length}</span>}
      </div>
    </form>
  );
}
