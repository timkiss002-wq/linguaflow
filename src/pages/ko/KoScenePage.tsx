import { Navigate, useParams } from 'react-router-dom';
import { SceneTalk } from '@/features/scenes/SceneTalk';
import { useKoReached } from '@/features/ko/reached';
import { KO_SCENES } from '@/lib/talks/scenes';

/** /ko/hoi-thoai/:sceneId — one conversation by situation. */
export default function KoScenePage() {
  const { sceneId } = useParams();
  const reached = useKoReached();
  if (reached === undefined) return null;
  const open = KO_SCENES.filter((s) => s.after <= reached);
  const scene = open.find((s) => s.id === sceneId);
  if (!scene) return <Navigate to="/ko/hoi-thoai" replace />;
  return <SceneTalk key={scene.id} scene={scene} open={open} base="/ko/hoi-thoai" />;
}
