import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { PracticeShell } from '@/features/practice/PracticeShell';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { LIGHT_FAMILIES, LIGHT_FROM, todayKey } from '@/lib/roadmap/plan';
import { gapItems, writingWeek } from '@/lib/roadmap/writing';
import { recordFirstTry } from '@/lib/wordform-srs';

/** /word-form/:date — the word families picked for the week's Writing: learn the table, then type the right form in 16 gaps. */
export default function WordFormWeekPage() {
  const { date = '' } = useParams();
  const [started, setStarted] = useState(false);
  return (
    <PracticeShell
      date={date}
      kind="wordform-week"
      title="Word form tuần"
      intro={
        <>
          Chỉ những họ từ dùng được trong bài Writing của tuần. Học bảng dưới đây (từ nào là danh từ, động từ, tính từ, trạng từ), rồi điền <b>đúng dạng</b> của từ trong
          ngoặc. Sai một chữ cái vẫn tính là sai — đó chính là điều cần luyện. Câu nào sai sẽ được lặp lại cho đến khi bạn điền đúng; câu sai ngay lần đầu còn quay lại sau theo lịch ôn ngắt quãng (mục “Ôn lại word form” ở trang Hôm nay).
        </>
      }
      empty="Dạng từ có vào thứ Tư của các tuần có Writing tuần."
    >
      {({ day, save }) => <Body week={day.week} date={date} started={started} onStart={() => setStarted(true)} save={save} />}
    </PracticeShell>
  );
}

function Body({ week, date, started, onStart, save }: { week: number; date: string; started: boolean; onStart: () => void; save: (score: number, total: number, answers?: unknown, passed?: boolean) => void }) {
  const w = writingWeek(week);
  const [all, setAll] = useState(date < LIGHT_FROM);
  // the lighter plan practises the first families of the week; the others are there for whoever wants more
  const forms = useMemo(() => (w ? (all ? w.forms : w.forms.slice(0, LIGHT_FAMILIES)) : []), [w, all]);
  const items = useMemo(() => {
    const heads = new Set(forms.map((f) => f.head));
    return w ? gapItems(w).filter((i) => heads.has(i.label ?? '')) : [];
  }, [w, forms]);
  if (!w) return <p className="text-sm text-muted-foreground">Tuần này chưa có word form.</p>;
  if (started) return <WriteRunner key={date} items={items} mode="gap" heading={`Word form · ${w.title}`} onFinish={save} storageKey={`${date}:wordform-week`} repeatAllWrong onFirstTry={(item, _t, _r, ok) => recordFirstTry(week, item.key, ok, todayKey())} />;
  return (
    <div className="space-y-4">
      <p className="text-sm font-medium">
        Chủ đề tuần {w.week}: {w.title} · {forms.length} họ từ · {items.length} câu
      </p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm" data-testid="families">
          <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Họ từ</th>
              <th className="px-3 py-2">Các dạng (loại từ · nghĩa)</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {forms.map((f) => (
              <tr key={f.head} className="align-top">
                <td className="px-3 py-2 font-semibold" lang="en">
                  {f.head}
                </td>
                <td className="px-3 py-2">
                  <ul className="space-y-0.5">
                    {f.words.map((x) => (
                      <li key={x.w}>
                        <b lang="en">{x.w}</b> <span className="text-xs text-muted-foreground">({x.pos})</span> — {x.m}
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={onStart}>Bắt đầu điền {items.length} câu</Button>
        {!all && w.forms.length > forms.length && (
          <Button variant="ghost" onClick={() => setAll(true)}>
            Học cả {w.forms.length} họ từ
          </Button>
        )}
      </div>
    </div>
  );
}
