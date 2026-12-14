import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { shortReadingOf } from '@/lib/roadmap/plan';
import { cn } from '@/lib/utils';

const same = (a: string, b: string) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.toLowerCase();

/** /bai-doc/:date — a few short gap-fill sentences a day with the Advanced words (units 1–5). */
export default function ShortReadingPage() {
  const { date = '' } = useParams();
  return (
    <PracticeShell date={date} kind="reading-short" title="Bài đọc hằng ngày · điền từ" intro="Đọc từng câu, chọn từ trong khung để điền. Cần đúng ngay lần đầu ≥ 50%; chưa đạt thì chỉ làm lại câu sai." empty="Ngày này không có bài đọc ngắn.">
      {({ task, save }) => <Run key={date} from={task.words![0]} to={task.words![1]} save={save} />}
    </PracticeShell>
  );
}

function Run({ from, to, save }: { from: number; to: number; save: (score: number, total: number, answers?: unknown, passed?: boolean) => void }) {
  const items = shortReadingOf(from, to);
  const [values, setValues] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  /** ids wrong on the first check; undefined until then */
  const [missed, setMissed] = useState<string[]>();
  const wrong = items.filter((it) => !same(values[it.id] ?? '', it.answer));
  const bank = items.map((it) => it.answer.toLowerCase()).sort();
  const check = () => {
    setChecked(true);
    const first = missed ?? wrong.map((it) => it.id);
    const right = items.length - first.length;
    if (!missed) setMissed(first);
    // passed at ≥ 50 % on the first try, otherwise once every sentence has been put right
    save(right, items.length, undefined, right * 2 >= items.length || wrong.length === 0);
  };
  return (
    <form
      className="space-y-3 rounded-xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        check();
      }}
    >
      <p className="flex flex-wrap gap-1.5 text-sm" lang="en">
        {bank.map((w) => (
          <span key={w} className="rounded-full border px-2 py-0.5">{w}</span>
        ))}
      </p>
      <ol className="list-decimal space-y-2 pl-5 leading-9" lang="en">
        {items.map((it) => {
          const ok = same(values[it.id] ?? '', it.answer);
          return (
            <li key={it.id}>
              {it.before}
              <input
                aria-label="Ô trống"
                autoComplete="off"
                spellCheck={false}
                value={values[it.id] ?? ''}
                onChange={(e) => {
                  setValues({ ...values, [it.id]: e.target.value });
                  setChecked(false);
                }}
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
        {checked && <span className="text-sm font-medium">Đúng {items.length - wrong.length}/{items.length}</span>}
      </div>
    </form>
  );
}
