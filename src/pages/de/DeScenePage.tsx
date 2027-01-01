import { Navigate, useParams } from 'react-router-dom';
import { SceneTalk } from '@/features/scenes/SceneTalk';
import { useDeReached } from '@/features/de/reached';
import { DE_SCENES } from '@/lib/talks/scenes';

/** /de/hoi-thoai/:sceneId — one conversation by situation. */
export default function DeScenePage() {
  const { sceneId } = useParams();
  const reached = useDeReached();
  if (reached === undefined) return null;
  const open = DE_SCENES.filter((s) => s.after <= reached);
  const scene = open.find((s) => s.id === sceneId);
  if (!scene) return <Navigate to="/de/hoi-thoai" replace />;
  return <SceneTalk key={scene.id} scene={scene} open={open} base="/de/hoi-thoai" />;
}
