import { ArrowRight, CheckCircle2, ChevronRight, Repeat } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useIeltsAttempts } from '@/features/ielts/api';
import { PlacePicture } from '@/features/talk/PlacePicture';
import { EXERCISES, SKILLS, UNITS, answerCount, bookTask, countLabel, hrefOf, type Exercise, type SkillId } from '@/lib/book';
import { GROUPS, STRUCTURES, quizTask, rewriteTask, type Structure } from '@/lib/grammar/structures';
import { POINTS, SCENES, choose, heardScenes, isWrong, lessonDone, pointStates, readWays, wayById, wayOf, wayStats, wrongPoints, type PlaceId, type PointState } from '@/lib/grammar-ways';
import { readPractice, type PracticeResult } from '@/lib/practice/results';
import { formatDay, todayKey } from '@/lib/roadmap/plan';
import { cn } from '@/lib/utils';

type View = 'sach' | 'cau-truc' | 'tro-chuyen';
const VIEWS: { id: View; name: string }[] = [
  { id: 'sach', name: 'Bài trong sách' },
  { id: 'cau-truc', name: 'Cấu trúc IELTS' },
  { id: 'tro-chuyen', name: 'Trò chuyện' },
];
const LAST = 'grammar:view';
const lastView = () => {
  try {
    return localStorage.getItem(LAST);
  } catch {
    return null;
  }
};

/**
 * /grammar — everything about grammar in three views: the exercises of the coursebook (the same numbers as in the PDF), the
 * structures that ZIM teaches for IELTS with the daily lesson built on them, and the conversations.
 */
export default function GrammarPage() {
  const [params, setParams] = useSearchParams();
  const asked = params.get('xem') ?? lastView();
  const view = VIEWS.find((v) => v.id === asked)?.id ?? 'sach';
  const today = todayKey();
  const done = lessonDone(today, today);
  const store = readWays();
  // the weekend only repeats what is wrong, so there may be no lesson at all
  const lesson = Boolean(store.days[today]) || choose(store, today).points.length > 0;
  useEffect(() => {
    try {
      localStorage.setItem(LAST, view);
    } catch {
      /* private mode */
    }
  }, [view]);

  return (
    <>
      <PageHeader
        title="Ngữ pháp"
        description="Bài tập trong sách IELTS của bạn và 20 cấu trúc ngữ pháp hay dùng trong IELTS theo ZIM."
        actions={
          lesson && (
            <Button asChild variant={done ? 'outline' : 'default'}>
              <Link to={`/ngu-phap/${today}`}>
                {done ? 'Xem bài hôm nay' : `Học hôm nay · ${wayById(wayOf(today)).name}`} <ArrowRight />
              </Link>
            </Button>
          )
        }
      />
      <div className="mb-6 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1 sm:inline-grid" role="group" aria-label="Xem theo">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setParams({ xem: v.id }, { replace: true })}
            className={cn('whitespace-nowrap rounded-lg px-1 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', 'sm:px-5', view === v.id ? 'bg-card shadow-sm' : 'text-muted-foreground hover:text-foreground')}
          >
            {v.name}
          </button>
        ))}
      </div>
      {view === 'sach' ? <BookView /> : view === 'cau-truc' ? <StructureView /> : <TalkView />}
    </>
  );
}

/* ---------- the coursebook ---------- */

type Filter = SkillId | 'all' | 'own';
/** On a wide screen the two halves of the book stand side by side. */
const HALVES = [UNITS.slice(0, 5), UNITS.slice(5)];

function BookView() {
  const practice = useMemo(readPractice, []);
  const attempts = useIeltsAttempts();
  const [filter, setFilter] = useState<Filter>('all');
  const { hash } = useLocation();
  // back from an exercise: to its unit
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash]);

  /** Best result of an exercise; the reading passages keep theirs in the account. */
  const resultOf = (e: Exercise): { best: number; total: number } | undefined => {
    if (!e.reading) return practice[bookTask(e.id)];
    const tries = (attempts.data ?? []).flatMap((a) => {
      const rs = a.results.filter((r) => r.part === e.reading!.part);
      return rs.length ? [{ best: rs.filter((r) => r.mark === 'correct').length, total: rs.length }] : [];
    });
    return tries.sort((a, b) => b.best - a.best)[0];
  };
  const keep = (e: Exercise) => filter === 'all' || (filter === 'own' ? Boolean(e.own) : e.skill === filter);
  const filters: [Filter, string][] = [['all', 'Tất cả'], ['own', 'Bài bạn gửi'], ...SKILLS.map((s): [Filter, string] => [s.id, s.name])];
  const count = (f: Filter) => EXERCISES.filter((e) => f === 'all' || (f === 'own' ? e.own : e.skill === f)).length;
  const finished = EXERCISES.filter((e) => resultOf(e)).length;

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          IELTS Academic: Foundation to Band 7.0. Số bài giống bản PDF, chấm xong có đáp án và giải thích ngay dưới từng câu.{' '}
          <span className="whitespace-nowrap font-medium tabular-nums text-foreground">
            Đã làm {finished}/{EXERCISES.length} bài.
          </span>
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc bài">
          {filters.map(([id, name]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn('rounded-full border px-3.5 py-1.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', filter === id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:border-primary/50')}
            >
              {name} <span className="tabular-nums opacity-75">{count(id)}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        {HALVES.map((units, i) => (
          <div key={i} className="space-y-5">
            {units.map((u) => {
              const shown = u.exercises.filter(keep);
              if (!shown.length) return null;
              const n = u.exercises.filter((e) => resultOf(e)).length;
              return (
                <section key={u.id} id={u.id} aria-labelledby={`${u.id}-name`} className="scroll-mt-20 overflow-hidden rounded-2xl border bg-card shadow-soft">
                  <div className="flex items-baseline justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
                    <h2 id={`${u.id}-name`} className="font-semibold">
                      {u.name} <span className="font-normal text-muted-foreground">· {u.title}</span>
                    </h2>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                      {n}/{u.exercises.length}
                    </span>
                  </div>
                  <ul className="divide-y">
                    {shown.map((e) => (
                      <Row key={e.id} e={e} result={resultOf(e)} />
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function Row({ e, result }: { e: Exercise; result?: { best: number; total: number } }) {
  const n = answerCount(e);
  return (
    <li>
      <Link to={hrefOf(e)} className="group flex items-center gap-3 px-4 py-3 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5" data-exercise={e.id}>
        <span className="w-9 shrink-0 font-bold tabular-nums text-primary">{e.id}</span>
        <span className="min-w-0 flex-1">
          <span className="block font-medium leading-snug group-hover:text-primary" lang="en">
            {e.title}
          </span>
          <span className="text-sm text-muted-foreground">
            {e.kind}
            {n > 0 && ` · ${countLabel(e)}`}
            {e.own && ' · bài bạn gửi'}
          </span>
        </span>
        <Score result={result} marked={n > 0 || Boolean(e.reading)} />
      </Link>
    </li>
  );
}

/** The best score, or a tick for writing and speaking, which have none. */
function Score({ result, marked }: { result?: { best: number; total: number }; marked: boolean }) {
  if (!result) return <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />;
  const good = result.best / result.total >= 0.5;
  return (
    <span className={cn('flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums', good ? 'text-success' : 'text-warning')}>
      {marked ? `${result.best}/${result.total}` : 'đã viết'}
      {good && <CheckCircle2 className="size-4" aria-hidden />}
    </span>
  );
}

/* ---------- the structures ---------- */

const pct = (right: number, total: number) => (total ? `${Math.round((right / total) * 100)}%` : '—');

function StructureView() {
  const practice = useMemo(readPractice, []);
  const store = useMemo(readWays, []);
  const states = useMemo(() => pointStates(store), [store]);
  const wrong = wrongPoints(store);
  const ways = wayStats(store);

  return (
    <div className="space-y-8">
      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`g-${g.id}`}>
          <h2 id={`g-${g.id}`} className="mb-3 text-lg font-semibold">
            {g.name}
          </h2>
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {g.structures.map((s) => (
              <StructureCard key={s.id} s={s} states={states} quiz={practice[quizTask(s.id)]} rewrite={practice[rewriteTask(s.id)]} />
            ))}
          </ul>
        </section>
      ))}

      <section aria-labelledby="daily" className="space-y-3">
        <div>
          <h2 id="daily" className="text-lg font-semibold">
            Bài ngữ pháp mỗi ngày
          </h2>
          <p className="text-sm text-muted-foreground">
            {POINTS.length} điểm của các cấu trúc trên, ba cách học thay phiên nhau. Đã học {states.size}. Điểm còn sai lặp lại ngày hôm sau bằng cách khác.
          </p>
        </div>
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="still-wrong" data-testid="still-wrong">
            <h3 id="still-wrong" className="flex items-center gap-2 font-semibold">
              <Repeat className="size-4 text-primary" aria-hidden /> Còn sai · {wrong.length} điểm
            </h3>
            {wrong.length ? (
              <ul className="mt-3 divide-y">
                {wrong.map(({ point, state }) => (
                  <li key={point.id} className="py-2.5">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <Link to={`/grammar/${point.topic}`} className="font-medium hover:text-primary hover:underline">
                        {point.name}
                      </Link>
                      <span className="text-sm text-destructive">sai {state.mistakes} câu</span>
                    </p>
                    <p className="text-sm text-muted-foreground">{point.rule}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">{states.size ? 'Không còn điểm nào sai. Các điểm đã học vẫn quay lại sau vài ngày để ôn.' : 'Chưa có gì. Học bài đầu tiên rồi điểm còn sai sẽ hiện ở đây.'}</p>
            )}
          </section>

          <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="ways">
            <h3 id="ways" className="font-semibold">
              Cách nào hợp với bạn hơn
            </h3>
            <table className="mt-3 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="pb-2 font-medium">Cách học</th>
                  <th className="pb-2 text-right font-medium">Số ngày</th>
                  <th className="pb-2 text-right font-medium">Đúng lần đầu</th>
                  <th className="pb-2 text-right font-medium">Còn nhớ lần sau</th>
                </tr>
              </thead>
              <tbody className="divide-y tabular-nums">
                {ways.map((w) => (
                  <tr key={w.id}>
                    <td className="py-2 font-medium">{wayById(w.id).name}</td>
                    <td className="py-2 text-right">{w.days}</td>
                    <td className="py-2 text-right">{pct(w.right, w.total)}</td>
                    <td className="py-2 text-right">{pct(w.laterRight, w.laterTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">“Còn nhớ lần sau” là tỷ lệ đúng khi điểm đó quay lại vào ngày khác. Nên xem cột này sau khoảng 3 tuần; ít ngày quá thì chưa nói lên điều gì.</p>
          </section>
        </div>
      </section>
    </div>
  );
}

function StructureCard({ s, states, quiz, rewrite }: { s: Structure; states: Map<string, PointState>; quiz?: PracticeResult; rewrite?: PracticeResult }) {
  const learnt = s.points.filter((p) => states.has(p.id) && !isWrong(states.get(p.id))).length;
  const wrong = s.points.filter((p) => isWrong(states.get(p.id))).length;
  return (
    <li>
      <Link to={`/grammar/${s.id}`} className="group flex h-full flex-col rounded-2xl border bg-card p-4 shadow-soft transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" data-structure={s.id}>
        <span className="flex items-start justify-between gap-2">
          <span className="font-semibold leading-snug group-hover:text-primary">
            {STRUCTURES.indexOf(s) + 1}. {s.name}
          </span>
          {wrong > 0 && <Badge variant="destructive">còn sai {wrong}</Badge>}
        </span>
        <span className="mt-1 text-sm text-muted-foreground">{s.uses.join(' · ')}</span>
        <span className="mt-2 text-sm leading-relaxed">{s.formulas[0]}</span>
        <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-xs tabular-nums text-muted-foreground">
          <Stat name="Trắc nghiệm" value={quiz ? `${quiz.best}/${quiz.total}` : undefined} />
          <Stat name="Viết lại" value={rewrite ? `${rewrite.best}/${rewrite.total}` : undefined} />
          <Stat name="Bài hằng ngày" value={learnt ? `${learnt}/${s.points.length} điểm` : undefined} />
        </span>
      </Link>
    </li>
  );
}

const Stat = ({ name, value }: { name: string; value?: string }) => (
  <span>
    {name} {value ? <b className="font-semibold text-foreground">{value}</b> : '—'}
  </span>
);

/* ---------- conversations ---------- */

const PLACES: { id: PlaceId; name: string }[] = [
  { id: 'cafe', name: 'Quán cafe' },
  { id: 'supermarket', name: 'Siêu thị' },
  { id: 'park', name: 'Công viên' },
];

function TalkView() {
  const store = useMemo(readWays, []);
  const heardOn = new Map(heardScenes(store).map((h) => [h.scene.id, h.date]));
  return (
    <section aria-labelledby="talks">
      <h2 id="talks" className="sr-only">
        Trò chuyện
      </h2>
      <p className="mb-3 text-sm text-muted-foreground">Chọn một tình huống để nghe và nói theo lúc nào cũng được. Không tính điểm, không ảnh hưởng bài hằng ngày.</p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {PLACES.flatMap((place) => SCENES.filter((x) => x.place === place.id).map((scene) => ({ scene, place }))).map(({ scene, place }) => {
          const date = heardOn.get(scene.id);
          return (
            <li key={scene.id} className="overflow-hidden rounded-2xl border bg-card shadow-soft">
              <Link to={`/hoi-thoai/${scene.id}`} className="group block hover:bg-accent/50">
                <PlacePicture place={scene.place} who={scene.who} look={scene.who} speaker={null} />
                <span className="block px-4 pb-3 pt-3">
                  <span className="block font-medium group-hover:text-primary">{scene.title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {place.name} · với {scene.who}
                  </span>
                </span>
              </Link>
              {date && (
                <Link to={`/hoi-thoai/${scene.id}?xem=tong-hop`} className="block border-t px-4 py-2.5 text-sm text-primary hover:underline">
                  Xem tổng hợp · học {formatDay(date)}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
