import { ArrowLeft, CalendarCheck, CheckCircle2, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { WriteRunner } from '@/features/practice/WriteRunner';
import { todayKey } from '@/lib/roadmap/plan';
import { dueCards, itemsFor, recordFirstTry } from '@/lib/wordform-srs';

/** /word-form-on-lai — the word-form sentences that were wrong on the first try, back by spaced repetition. One pass; each answer moves the sentence's next date. */
export default function WordFormReviewPage() {
  const date = todayKey();
  const [round, setRound] = useState(0);
  const items = useMemo(() => itemsFor(dueCards(date)), [date, round]); // eslint-disable-line react-hooks/exhaustive-deps -- a new round re-reads what is due
  const [result, setResult] = useState<{ right: number; total: number } | null>(null);

  const back = (
    <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
      <ArrowLeft className="size-3.5" aria-hidden /> Hôm nay
    </Link>
  );

  if (result) {
    const more = dueCards(date).length;
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        {back}
        <Card>
          <CardContent className="space-y-3 pt-6 text-center">
            <CheckCircle2 className="mx-auto size-10 text-emerald-600" aria-hidden />
            <h2 className="text-2xl font-bold">
              {result.right}/{result.total} câu đúng ngay lần đầu
            </h2>
            <p className="text-muted-foreground">Câu sai sẽ quay lại vào ngày mai; câu đúng được hẹn lại sau 2, 4, 7, 15, 30 ngày.</p>
            <div className="flex flex-wrap justify-center gap-2">
              {more > 0 && (
                <Button
                  onClick={() => {
                    setResult(null);
                    setRound((r) => r + 1);
                  }}
                >
                  <RotateCcw /> Ôn tiếp {more} câu
                </Button>
              )}
              <Button variant={more > 0 ? 'outline' : 'default'} asChild>
                <Link to="/dashboard">Về Hôm nay</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {back}
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Ôn lại word form</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Những câu word form tuần mà bạn từng sai ngay lần đầu, quay lại theo lịch ôn ngắt quãng. Điền đúng dạng của từ trong ngoặc; câu đúng sẽ được hẹn xa hơn, câu sai quay lại ngày mai.
        </p>
      </header>
      {items.length === 0 ? (
        <EmptyState icon={CalendarCheck} title="Hôm nay không có câu nào cần ôn" description="Câu word form tuần nào sai ngay lần đầu sẽ xuất hiện ở đây khi đến hạn." />
      ) : (
        <WriteRunner
          key={round}
          items={items}
          mode="gap"
          rounds={false}
          heading="Ôn lại word form"
          onFirstTry={(item, _t, _r, ok) => {
            const it = items.find((i) => i.key === item.key);
            if (it) recordFirstTry(it.week, it.origKey, ok, date);
          }}
          onFinish={(score, total) => setResult({ right: score, total })}
        />
      )}
    </div>
  );
}
