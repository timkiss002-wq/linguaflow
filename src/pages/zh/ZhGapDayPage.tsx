import { ArrowLeft, CheckCircle2, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useGapItems, useHskBook, useLearntWords } from '@/features/hsk/api';
import { FilledSentence, GapSentence } from '@/features/hsk/GapSentence';
import { knownIds } from '@/features/hsk/notebook';
import { NOTEBOOK_PATHS } from '@/features/study/context';
import { choose, moreToday, openDay, PER_DAY, readGap, recordGap, type GapItem } from '@/lib/hsk/gap';
import type { HskBook } from '@/lib/hsk/words';
import { todayKey } from '@/lib/roadmap/plan';

/** /zh/duc-lo/hom-nay: today's 3 gap-fill sentences. */
export default function ZhGapDayPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const items = useGapItems();
  const [date] = useState(todayKey);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/zh" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Hôm nay
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Đục lỗ tiếng Trung</h1>
        <details className="mt-1 text-sm text-muted-foreground">
          <summary className="w-fit cursor-pointer font-medium text-primary hover:underline">Cách làm bài này</summary>
          <div className="mt-1.5 max-w-3xl leading-relaxed">
            Đọc câu tiếng Việt, kéo các từ còn thiếu vào câu tiếng Trung. Câu và khung từ chỉ có từ HSK1–3 và những từ HSK4 bạn đã học. Pinyin, nghĩa các từ và đáp án hiện sau khi kiểm tra; ô sai phải điền lại đúng mới sang câu tiếp. Mỗi ngày {PER_DAY} câu: câu sai quay lại ngay hôm sau, câu đúng quay lại
            sau 2, 4, 7, 15, 30 ngày (mỗi ngày nhiều nhất một câu), còn lại là câu mới của những từ bạn vừa học.{' '}
            <Link to="/zh/duc-lo" className="underline underline-offset-2">
              Xem bảng kết quả
            </Link>
          </div>
        </details>
      </header>
      {words.error || items.error ? (
        <ErrorState error={words.error ?? items.error} onRetry={() => void Promise.all([words.refetch(), items.refetch()])} />
      ) : book.data && words.data && items.data ? (
        <Run book={book.data} items={items.data} learnt={knownIds(book.data, words.data)} date={date} />
      ) : (
        <Skeleton className="h-96" />
      )}
    </div>
  );
}

function Run({ book, items, learnt, date }: { book: HskBook; items: GapItem[]; learnt: Set<string>; date: string }) {
  const [day, setDay] = useState(() => openDay(items, learnt, date));
  const list = day.ids.flatMap((id) => items.find((it) => it.id === id) ?? []);
  // the sentence on the screen stays until "Câu tiếp", although its result is kept from the first check on
  const [current, setCurrent] = useState(() => list.find((it) => !day.first[it.id]));
  const go = (d: typeof day) => {
    setDay(d);
    setCurrent(d.ids.flatMap((id) => items.find((it) => it.id === id) ?? []).find((it) => !d.first[it.id]));
  };

  if (!list.length)
    return (
      <EmptyState
        icon={CheckCircle2}
        title="Chưa có câu nào mở"
        description="Câu mở dần theo những từ HSK4 bạn đã học trong Sổ từ."
        action={
          <Button asChild variant="outline">
            <Link to={NOTEBOOK_PATHS.zh.review}>Học từ mới</Link>
          </Button>
        }
      />
    );

  if (current) {
    const k = day.ids.indexOf(current.id);
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Progress value={(list.filter((it) => day.first[it.id] && it !== current).length / list.length) * 100} className="h-2.5 flex-1" label="Tiến độ" />
          <span className="text-xs tabular-nums text-muted-foreground">
            Câu {k + 1}/{list.length}
          </span>
        </div>
        <GapSentence key={current.id} item={current} date={date} isNew={day.fresh.includes(current.id)} book={book} onChecked={(first) => setDay(recordGap(current.id, first, date) ?? day)} onDone={() => go(day)} />
      </div>
    );
  }

  const marks = Object.values(day.first).flat();
  const right = marks.filter(Boolean).length;
  const missed = list.filter((it) => day.first[it.id]?.some((ok) => !ok));
  const more = choose(items, learnt, readGap(), date).length;
  return (
    <div className="space-y-4 rounded-xl border bg-card p-5" data-testid="zh-gap-done">
      <p className="flex items-center gap-1.5 text-lg font-semibold">
        <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden /> Xong {list.length} câu · đúng ngay lần đầu {right}/{marks.length} ô ({Math.round((right / marks.length) * 100)}%)
      </p>
      <p className="text-sm text-muted-foreground">Câu sai sẽ quay lại ngay ngày mai, câu đúng quay lại sau vài ngày để ôn.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/zh">Về Hôm nay</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/zh/duc-lo">Bảng kết quả</Link>
        </Button>
        {more > 0 && (
          <Button variant="ghost" onClick={() => go(moreToday(items, learnt, date))}>
            <Plus /> Làm thêm {more} câu
          </Button>
        )}
      </div>
      {missed.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Câu có ô sai hôm nay ({missed.length}) — sẽ quay lại vào ngày mai</h2>
          <ul className="space-y-2">
            {missed.map((it) => (
              <li key={it.id} className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground">{it.vi}</p>
                <p className="text-lg" lang="zh">
                  <FilledSentence item={it} wrong={day.first[it.id]!.flatMap((ok, i) => (ok ? [] : [i + 1]))} />
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
