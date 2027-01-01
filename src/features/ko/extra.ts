import { KO_KEY, parseExtra } from '@/lib/ko/extra';
import { localStore } from '@/lib/sync/localStore';

/** Practice papers and missed grammar questions of the Korean site. */
export const { useValue: useKoExtra, useSave: useSaveKoExtra } = localStore(KO_KEY, parseExtra);
