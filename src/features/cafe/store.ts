import { CAFE_KEY, parseCafe } from '@/lib/cafe';
import { localStore } from '@/lib/sync/localStore';

export const { useValue: useCafe, useSave: useSaveCafe } = localStore(CAFE_KEY, parseCafe);
