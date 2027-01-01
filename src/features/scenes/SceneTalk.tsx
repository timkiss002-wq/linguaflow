import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { Scene } from '@/lib/grammar-ways';
import { todayKey } from '@/lib/roadmap/plan';
import { nextScene, TALKS, withTalk } from '@/lib/talks/store';
import { SceneEnd, SceneRun } from './SceneRun';

/** One conversation by situation of the Chinese, Korean or German site, then what to keep from it. `open`: the ones to go on to. */
export function SceneTalk({ scene, open, base }: { scene: Scene; open: Scene[]; base: string }) {
  const store = TALKS[scene.lang!];
  const talks = store.useValue();
  const save = store.useSave();
  const [over, setOver] = useState(false);
  const [slips, setSlips] = useState<string[]>([]);
  const next = nextScene(talks, open);
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to={base} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Hội thoại
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{scene.title}</h1>
      {over ? (
        <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft" data-testid="scene-end">
          <SceneEnd scene={scene} slips={slips} kept={false} />
          <div className="flex flex-wrap gap-2">
            {next && next.id !== scene.id && (
              <Button asChild>
                <Link to={`${base}/${next.id}`}>Tình huống khác: {next.title}</Link>
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => {
                setSlips([]);
                setOver(false);
              }}
            >
              Nói lại từ đầu
            </Button>
          </div>
        </section>
      ) : (
        <SceneRun
          scene={scene}
          date={todayKey()}
          done={0}
          onFirst={(i, right) => !right && setSlips((x) => [...x, scene.turns[i]!.point])}
          onDone={() => {
            save((x) => withTalk(x, scene.id, slips, new Date().toISOString()));
            setOver(true);
          }}
        />
      )}
    </div>
  );
}
