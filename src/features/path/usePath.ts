import { useEffect, useState } from 'react';
import { PATH_KEY, readPath } from '@/lib/path';

/** The chapter tests passed so far; re-read when this or another tab saves one. */
export function usePath() {
  const [store, setStore] = useState(readPath);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === PATH_KEY && setStore(readPath());
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  return store;
}
