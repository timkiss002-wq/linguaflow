import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { SceneEnd, SceneRun } from '@/features/scenes/SceneRun';
import { SCENES, sceneById } from '@/lib/grammar-ways';
import { todayKey } from '@/lib/roadmap/plan';

/** /hoi-thoai/:sceneId — a conversation outside the plan, to try or to hear again. Nothing is kept. */
export default function SceneTryPage() {
  const { sceneId } = useParams();
  const scene = sceneById(sceneId) ?? SCENES[0]!;
  return <Try key={scene.id} id={scene.id} />;
}

function Try({ id }: { id: string }) {
  const scene = sceneById(id)!;
  const [over, setOver] = useState(false);
  const next = SCENES[(SCENES.indexOf(scene) + 1) % SCENES.length]!;
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/grammar" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Ngữ pháp
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">Làm thử hội thoại</h1>
      {over ? (
        <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft">
          <SceneEnd scene={scene} again={0} />
          <Button asChild>
            <Link to={`/hoi-thoai/${next.id}`}>Thử đoạn khác: {next.title}</Link>
          </Button>
        </section>
      ) : (
        <SceneRun scene={scene} date={todayKey()} done={0} onFirst={() => undefined} onDone={() => setOver(true)} />
      )}
    </div>
  );
}
