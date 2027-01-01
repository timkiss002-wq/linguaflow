import { ArrowRight, CheckCircle2, Repeat } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PlacePicture } from '@/features/talk/PlacePicture';
import { TOPICS } from '@/lib/grammar/drills';
import { POINTS, SCENES, heardScenes, isWrong, lessonDone, pointStates, readWays, wayById, wayOf, wayStats, wrongPoints, type PlaceId, type PointState } from '@/lib/grammar-ways';
import { formatDay, todayKey } from '@/lib/roadmap/plan';

const PLACES: { id: PlaceId; name: string }[] = [
  { id: 'cafe', name: 'Quán cafe' },
  { id: 'supermarket', name: 'Siêu thị' },
  { id: 'park', name: 'Công viên' },
];

const pct = (right: number, total: number) => (total ? `${Math.round((right / total) * 100)}%` : '—');

/** /grammar — what is still wrong, how each way of learning is doing, and every point of the 16 chapters. */
export default function GrammarPage() {
  const store = useMemo(readWays, []);
  const states = useMemo(() => pointStates(store), [store]);
  const wrong = wrongPoints(store);
  const ways = wayStats(store);
  const today = todayKey();
  const heardOn = new Map(heardScenes(store).map((h) => [h.scene.id, h.date]));
  const done = lessonDone(today, today);
  const chapters = [...new Set(POINTS.map((p) => p.topic))].map((topic) => POINTS.filter((p) => p.topic === topic));

  return (
    <>
      <PageHeader
        title="Ngữ pháp"
        description="Mỗi ngày một bài ngắn, ba cách học thay phiên nhau. Điểm nào còn sai thì lặp lại ngày hôm sau bằng cách khác, đến khi bạn đúng hết."
        actions={
          <Button asChild variant={done ? 'outline' : 'default'}>
            <Link to={`/ngu-phap/${today}`}>
              {done ? 'Xem bài hôm nay' : `Học hôm nay · ${wayById(wayOf(today)).name}`} <ArrowRight />
            </Link>
          </Button>
        }
      />

      <div className="space-y-8">
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border bg-card p-5 shadow-soft" aria-labelledby="still-wrong" data-testid="still-wrong">
            <h2 id="still-wrong" className="flex items-center gap-2 font-semibold">
              <Repeat className="size-4 text-primary" aria-hidden /> Còn sai · {wrong.length} điểm
            </h2>
            {wrong.length ? (
              <ul className="mt-3 divide-y">
                {wrong.map(({ point, state }) => (
                  <li key={point.id} className="py-2.5">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <span className="font-medium">{point.name}</span>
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
            <h2 id="ways" className="font-semibold">
              Cách nào hợp với bạn hơn
            </h2>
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
                    <td className="py-2 font-medium">
                      {wayById(w.id).name}
                      {w.id === 'chat' && (
                        <a href="#tro-chuyen" className="ml-2 font-normal text-primary hover:underline">
                          Chọn tình huống
                        </a>
                      )}
                    </td>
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

        <section id="tro-chuyen" aria-labelledby="talks" className="scroll-mt-24">
          <h2 id="talks" className="text-lg font-semibold">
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

        <section aria-labelledby="all-points">
          <h2 id="all-points" className="mb-3 text-lg font-semibold">
            48 điểm ngữ pháp <span className="text-sm font-normal text-muted-foreground">· đã học {states.size}</span>
          </h2>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {chapters.map((points, i) => (
              <div key={points[0]!.topic} className="rounded-xl border bg-card p-4">
                <p className="text-sm font-semibold">
                  {i + 1}. {points[0]!.chapter}
                </p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {points.map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-2">
                      <span>{p.name}</span>
                      <Status state={states.get(p.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <details className="rounded-xl border bg-card p-4">
          <summary className="cursor-pointer font-medium">Tra cứu công thức</summary>
          <p className="mt-2 text-sm text-muted-foreground">Bài lý thuyết cũ kèm hình và câu dịch, chỉ để xem lại khi cần. Không nằm trong kế hoạch hằng ngày.</p>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-2 xl:grid-cols-3">
            {TOPICS.map((t) => (
              <li key={t.id}>
                <Link to={`/grammar/${t.id}`} className="text-primary hover:underline">
                  {t.title_vi}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </>
  );
}

function Status({ state }: { state?: PointState }) {
  if (!state) return <span className="shrink-0 text-xs text-muted-foreground">chưa học</span>;
  if (isWrong(state)) return <Badge variant="destructive">còn sai</Badge>;
  return (
    <span className="flex shrink-0 items-center gap-1 text-xs text-success" title={`Ôn lại ${formatDay(state.card.due)}`}>
      <CheckCircle2 className="size-3.5" aria-hidden /> đúng
    </span>
  );
}
