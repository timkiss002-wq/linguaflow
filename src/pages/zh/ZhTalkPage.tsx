import { Navigate, useParams } from 'react-router-dom';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useLearntWords } from '@/features/hsk/api';
import { learntIds } from '@/features/hsk/notebook';
import { SceneTalk } from '@/features/scenes/SceneTalk';
import { missingFor, ZH_SCENES } from '@/lib/hsk/talks';

/** /zh/hoi-thoai/:sceneId — one conversation; those with words still to learn are closed. */
export default function ZhTalkPage() {
  const { sceneId } = useParams();
  const words = useLearntWords();
  if (words.error) return <ErrorState error={words.error} onRetry={() => void words.refetch()} />;
  if (!words.data) return <Skeleton className="mx-auto h-96 max-w-5xl" />;
  const learnt = learntIds(words.data);
  const open = ZH_SCENES.filter((s) => !missingFor(s, learnt).length);
  const scene = open.find((s) => s.id === sceneId);
  if (!scene) return <Navigate to="/zh/hoi-thoai" replace />;
  return <SceneTalk key={scene.id} scene={scene} open={open} base="/zh/hoi-thoai" />;
}
