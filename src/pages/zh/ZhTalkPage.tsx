import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useLearntWords } from '@/features/hsk/api';
import { learntIds } from '@/features/hsk/notebook';
import { SceneEnd, SceneRun } from '@/features/scenes/SceneRun';
import { missingFor, nextTalk, useSaveTalks, useTalks, withTalk, zhScene, type ZhScene } from '@/lib/hsk/talks';
import { todayKey } from '@/lib/roadmap/plan';

/** /zh/hoi-thoai/:sceneId — one conversation, then what to keep from it. */
export default function ZhTalkPage() {
  const scene = zhScene(useParams().sceneId);
  const words = useLearntWords();
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!words.data) return <Skeleton className="mx-auto h-96 max-w-5xl" />;
  const learnt = learntIds(words.data);
  if (!scene || missingFor(scene, learnt).length) return <Navigate to="/zh/hoi-thoai" replace />;
  return <Talk key={scene.id} scene={scene} learnt={learnt} />;
}

function Talk({ scene, learnt }: { scene: ZhScene; learnt: Set<string> }) {
  const talks = useTalks();
  const save = useSaveTalks();
  const [over, setOver] = useState(false);
  const [slips, setSlips] = useState<string[]>([]);
  const next = nextTalk(talks, learnt);
  const again = () => {
    setSlips([]);
    setOver(false);
  };
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link to="/zh/hoi-thoai" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
        <ArrowLeft className="size-3.5" aria-hidden /> Hội thoại
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{scene.title}</h1>
      {over ? (
        <section className="space-y-5 rounded-2xl border bg-card p-6 shadow-soft" data-testid="zh-talk-end">
          <SceneEnd scene={scene} slips={slips} kept={false} />
          <div className="flex flex-wrap gap-2">
            {next && next.id !== scene.id && (
              <Button asChild>
                <Link to={`/zh/hoi-thoai/${next.id}`}>Tình huống khác: {next.title}</Link>
              </Button>
            )}
            <Button variant="outline" onClick={again}>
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
