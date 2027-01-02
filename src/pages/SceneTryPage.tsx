import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SceneEnd, SceneRun } from '@/features/scenes/SceneRun';
import { SCENES, sceneById } from '@/lib/grammar-ways';
import { todayKey } from '@/lib/roadmap/plan';

/** /hoi-thoai/:sceneId — a conversation outside the plan, to try or to hear again; with ?xem=tong-hop only its summary. Nothing is kept. */
export default function SceneTryPage() {
  const { sceneId } = useParams();
  const scene = sceneById(sceneId) ?? SCENES[0]!;
  return <Try key={scene.id} id={scene.id} />;
}

function Try({ id }: { id: string }) {
  const scene = sceneById(id)!;
  const summary = useSearchParams()[0].get('xem') === 'tong-hop';
  const [over, setOver] = useState(summary);
  const [slips, setSlips] = useState<string[]>([]);
  const next = SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length]!;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/grammar?xem=tro-chuyen" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Trò chuyện
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{summary ? 'Tổng hợp buổi trò chuyện' : scene.title}</h1>
      {over ? (
        <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft">
          <SceneEnd scene={scene} slips={slips} title={summary ? scene.title : undefined} kept={false} />
          <Button asChild>
            {summary ? (
              <Link to="/grammar?xem=tro-chuyen">Về trang Trò chuyện</Link>
            ) : (
              <Link to={`/hoi-thoai/${next.id}`}>Đoạn khác: {next.title}</Link>
            )}
          </Button>
        </section>
      ) : (
        <SceneRun scene={scene} date={todayKey()} done={0} onFirst={(i, right) => !right && setSlips((x) => [...x, scene.turns[i]!.point])} onDone={() => setOver(true)} />
      )}
    </div>
  );
}
