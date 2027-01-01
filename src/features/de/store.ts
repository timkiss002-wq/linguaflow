import { DE_KEY, parseProgress } from '@/lib/de/progress';
import { localStore } from '@/lib/sync/localStore';

export const { useValue: useDeProgress, useSave: useSaveDe } = localStore(DE_KEY, parseProgress);
