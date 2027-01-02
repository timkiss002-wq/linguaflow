import { CSCA_KEY, parseCsca } from '@/lib/csca/progress';
import { localStore } from '@/lib/sync/localStore';

export const { useValue: useCsca, useSave: useSaveCsca } = localStore(CSCA_KEY, parseCsca);
