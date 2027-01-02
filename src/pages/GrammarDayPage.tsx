import { ArrowLeft, CheckCircle2, Repeat } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CardsRun } from '@/features/grammar-ways/CardsRun';
import { ErrorsRun } from '@/features/grammar-ways/ErrorsRun';
import { SceneEnd, SceneRun } from '@/features/scenes/SceneRun';
import { isFinished, isWrong, itemsOf, openDay, pointById, pointStates, readWays, recordFirst, sceneById, wayById, wayOf, type DayRecord, type Item } from '@/lib/grammar-ways';
import { addDays, todayKey } from '@/lib/roadmap/plan';
import { cn } from '@/lib/utils';
import { refreshRoadmap } from '@/lib/roadmap/progress';

/** /ngu-phap/:date — the day's grammar lesson: the points still wrong, then new ones, in the way of the day. */
export default function GrammarDayPage() {
  const { date = '' } = useParams();
  const today = todayKey();
  // the points depend on what is still wrong, so only today's lesson can be opened
  if (date !== today) return <Navigate to={`/ngu-phap/${today}`} replace />;
  return <Lesson key={date} date={date} />;
}

function Lesson({ date }: { date: string }) {
  const [day, setDay] = useState<DayRecord>(() => openDay(date));
  const way = wayById(day.way);
  const scene = sceneById(day.scene);
  // the sentences left when the page was opened: leaving half way loses nothing
  const items = useMemo(() => itemsOf(day).filter((i) => !(i.key in day.first)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [over, setOver] = useState(() => isFinished(day));
  const onFirst = (key: string, right: boolean) => setDay(recordFirst(date, key, right) ?? day);
  const onDone = () => {
    setOver(true);
    refreshRoadmap();
  };
  const of = <W extends Item['way']>(w: W) => items.filter((i): i is Extract<Item, { way: W }> => i.way === w);

  return (
    <div className={cn('mx-auto space-y-5', scene ? 'max-w-5xl' : 'max-w-3xl')}>
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Hôm nay
      </Link>
      {scene ? (
        <>
          <h1 className="text-2xl font-bold tracking-tight">Hội thoại hôm nay</h1>
          {over ? (
            <Result day={day} date={date} />
          ) : (
            <SceneRun scene={scene} date={date} done={scene.turns.length - items.length} onFirst={(i, right) => onFirst(`${scene.id}|t${i}`, right)} onDone={onDone} />
          )}
        </>
      ) : day.points.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Không còn điểm nào sai"
          description="Hôm nay không có ngữ pháp cần lặp lại."
          action={
            <Button asChild variant="outline">
              <Link to="/grammar?xem=cau-truc">Xem thống kê ngữ pháp</Link>
            </Button>
          }
        />
      ) : (
        <>
          <header className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight">Ngữ pháp hôm nay · {way.name}</h1>
            <ul className="flex flex-wrap gap-2 text-sm">
              {day.points.map((id) => (
                <li key={id} className="flex items-center gap-1.5 rounded-full border bg-card py-1 pl-3 pr-1">
                  {pointById(id)?.name}
                  <Badge variant={day.fresh.includes(id) ? 'warning' : 'secondary'}>{day.fresh.includes(id) ? 'Mới' : 'Lặp lại'}</Badge>
                </li>
              ))}
            </ul>
          </header>
          {over ? (
            <Result day={day} date={date} />
          ) : day.way === 'cards' ? (
            <CardsRun items={of('cards')} date={date} onFirst={onFirst} onDone={onDone} />
          ) : (
            <ErrorsRun items={of('errors')} onFirst={onFirst} onDone={onDone} />
          )}
        </>
      )}
    </div>
  );
}

function Result({ day, date }: { day: DayRecord; date: string }) {
  const items = itemsOf(day);
  const right = items.filter((i) => day.first[i.key]).length;
  const states = pointStates(readWays());
  const wrong = day.points.filter((id) => isWrong(states.get(id)));
  const tomorrow = wayById(wayOf(addDays(date, 1)));
  const scene = sceneById(day.scene);
  if (scene)
    return (
      <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft" data-testid="grammar-day-result">
        <SceneEnd scene={scene} slips={items.filter((i) => day.first[i.key] === false).map((i) => i.point.id)} />
        <Button asChild>
          <Link to="/dashboard">Về Hôm nay</Link>
        </Button>
      </section>
    );
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-6 shadow-soft" data-testid="grammar-day-result">
      <p className="flex items-center gap-2 text-lg font-semibold">
        <CheckCircle2 className="size-5 text-success" aria-hidden /> Đúng ngay lần đầu {right}/{items.length} câu
      </p>
      <ul className="divide-y rounded-xl border">
        {day.points.map((id) => {
          const p = pointById(id)!;
          const mine = items.filter((i) => i.point.id === id);
          const bad = wrong.includes(id);
          return (
            <li key={id} className="space-y-1 px-4 py-3">
              <p className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{p.name}</span>
                <Badge variant={bad ? 'destructive' : 'success'}>
                  {bad ? 'Còn sai' : 'Đúng hết'} · {mine.filter((i) => day.first[i.key]).length}/{mine.length}
                </Badge>
              </p>
              {bad && <p className="text-sm text-muted-foreground">{p.rule}</p>}
            </li>
          );
        })}
      </ul>
      <p className="flex items-start gap-2 text-sm">
        <Repeat className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        {wrong.length ? (
          <span>
            {wrong.length} điểm còn sai sẽ lặp lại ngày mai bằng cách khác: <b>{tomorrow.name}</b>.
          </span>
        ) : (
          <span>Các điểm này quay lại sau vài ngày để ôn. Cách học ngày mai: {tomorrow.name}.</span>
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild autoFocus>
          <Link to="/dashboard">Về Hôm nay</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/grammar?xem=cau-truc">Thống kê ngữ pháp</Link>
        </Button>
      </div>
    </section>
  );
}
