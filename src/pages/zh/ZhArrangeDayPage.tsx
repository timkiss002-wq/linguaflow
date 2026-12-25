import { ArrowLeft, ArrowRight, CheckCircle2, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useHskBook, useLearntWords } from '@/features/hsk/api';
import { ArrangeSentence } from '@/features/hsk/ArrangeSentence';
import { knownIds } from '@/features/hsk/notebook';
import { PointLesson } from '@/features/hsk/PointLesson';
import { NOTEBOOK_PATHS } from '@/features/study/context';
import { choose, moreToday, openDay, PER_DAY, readArrange, recordArrange, TOO_MANY_WRONG, type ArrangeDay } from '@/lib/hsk/arrange';
import { pointById, POINTS, sentenceById } from '@/lib/hsk/grammar';
import { todayKey } from '@/lib/roadmap/plan';

/** /zh/ngu-phap/hom-nay: today's grammar point, then 5 sentences to put in order. */
export default function ZhArrangeDayPage() {
  const book = useHskBook();
  const words = useLearntWords();
  const [date] = useState(todayKey);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/zh" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Hôm nay
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Ngữ pháp · Sắp xếp câu</h1>
        <details className="mt-1 text-sm text-muted-foreground">
          <summary className="w-fit cursor-pointer font-medium text-primary hover:underline">Cách làm bài này</summary>
          <div className="mt-1.5 max-w-3xl leading-relaxed">
            Đọc ngữ pháp của hôm nay, rồi kéo các mảnh thành câu đúng như phần viết của đề HSK. Câu chỉ có từ HSK1–3 và những từ HSK4 bạn đã học. Xếp sai thì xếp lại cho đúng mới sang câu tiếp. Mỗi ngày {PER_DAY} câu: câu của điểm mới, kèm tối đa 2 câu ôn. Câu sai quay lại ngay hôm sau, câu đúng quay
            lại sau 2, 4, 7, 15, 30 ngày; khi dồn từ {TOO_MANY_WRONG} câu sai thì hôm đó chỉ ôn, không học điểm mới.{' '}
            <Link to="/zh/ngu-phap" className="underline underline-offset-2">
              Xem tất cả ngữ pháp
            </Link>
          </div>
        </details>
      </header>
      {words.error ? <ErrorState error={words.error} onRetry={() => void words.refetch()} /> : book.data && words.data ? <Run learnt={knownIds(book.data, words.data)} date={date} /> : <Skeleton className="h-96" />}
    </div>
  );
}

const nextOf = (d: ArrangeDay) => d.ids.flatMap((id) => sentenceById(id) ?? []).find((s) => !(s.id in d.first));

function Run({ learnt, date }: { learnt: Set<string>; date: string }) {
  const [day, setDay] = useState(() => openDay(POINTS, learnt, date));
  const point = pointById(day.point);
  const [reading, setReading] = useState(() => Boolean(point) && !Object.keys(day.first).length);
  // the sentence on the screen stays until "Câu tiếp", although its result is kept from the first check on
  const [current, setCurrent] = useState(() => nextOf(day));
  const go = (d: ArrangeDay) => {
    setDay(d);
    setCurrent(nextOf(d));
  };
  const list = day.ids.flatMap((id) => sentenceById(id) ?? []);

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

  if (reading && point)
    return (
      <PointLesson point={point} learnt={learnt}>
        <div className="flex justify-end">
          <Button onClick={() => setReading(false)} autoFocus>
            Xếp {list.length} câu <ArrowRight />
          </Button>
        </div>
      </PointLesson>
    );

  if (current)
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Progress value={(list.filter((s) => s.id in day.first && s !== current).length / list.length) * 100} className="h-2.5 flex-1" label="Tiến độ" />
          <span className="text-xs tabular-nums text-muted-foreground">
            Câu {day.ids.indexOf(current.id) + 1}/{list.length}
          </span>
        </div>
        <ArrangeSentence
          key={current.id}
          sentence={current}
          seed={[...`${current.id}${date}`].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)}
          badge={day.fresh.includes(current.id) ? 'new' : 'again'}
          onChecked={(right) => setDay(recordArrange(current.id, right, date) ?? day)}
          onDone={() => go(day)}
        />
      </div>
    );

  const missed = list.filter((s) => day.first[s.id] === false);
  const more = choose(POINTS, learnt, readArrange(), date, true).ids.length;
  return (
    <div className="space-y-4 rounded-xl border bg-card p-5" data-testid="zh-arrange-done">
      <p className="flex items-center gap-1.5 text-lg font-semibold">
        <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden /> Xong {list.length} câu · đúng ngay lần đầu {list.length - missed.length}/{list.length}
      </p>
      {point && (
        <p className="text-sm">
          Ngữ pháp hôm nay: <b>{point.title}</b>
        </p>
      )}
      <p className="text-sm text-muted-foreground">Câu sai sẽ quay lại ngay ngày mai, câu đúng quay lại sau vài ngày để ôn.</p>
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link to="/zh">Về Hôm nay</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/zh/ngu-phap">Tất cả ngữ pháp</Link>
        </Button>
        {more > 0 && (
          <Button variant="ghost" onClick={() => go(moreToday(POINTS, learnt, date))}>
            <Plus /> Làm thêm {more} câu
          </Button>
        )}
      </div>
      {missed.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Câu xếp sai hôm nay ({missed.length}) — sẽ quay lại vào ngày mai</h2>
          <ul className="space-y-2">
            {missed.map((s) => (
              <li key={s.id} className="rounded-lg border p-3 text-sm">
                <p className="text-muted-foreground">{s.vi}</p>
                <p className="text-lg" lang="zh">
                  {s.zh}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
