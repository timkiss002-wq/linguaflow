import { useEffect } from 'react';
import { useUser } from '@/features/auth/useAuth';
import { mergeProgress, sameJson, SYNCED_KEYS } from '@/lib/sync/merge';
import { getSupabase } from '@/lib/supabase';
import type { Json } from '@/types/database';

const read = (key: string): Json | undefined => {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? undefined : (JSON.parse(raw) as Json);
  } catch {
    return undefined;
  }
};

/**
 * Keeps the progress that lives in this browser (chapters passed, roadmap ticks, grammar results…) in step with the
 * account: on sign-in the two copies are joined, later changes are sent a moment after they happen. Renders nothing.
 */
export function ProgressSync() {
  const { id: userId } = useUser();
  useEffect(() => {
    const sb = getSupabase();
    const keys = new Set<string>(SYNCED_KEYS);
    const dirty = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ready = false;
    let stopped = false;

    const push = async () => {
      const rows = [...dirty].flatMap((key) => {
        const value = read(key);
        return value === undefined || value === null ? [] : [{ user_id: userId, key, value, updated_at: new Date().toISOString() }];
      });
      dirty.clear();
      if (rows.length) await sb.from('progress_sync').upsert(rows, { onConflict: 'user_id,key' });
    };
    const schedule = (key: string) => {
      dirty.add(key);
      if (!ready) return;
      clearTimeout(timer);
      timer = setTimeout(() => void push().catch(() => undefined), 1500);
    };

    // watch writes made by this tab
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      original.call(this, key, value);
      if (this === window.localStorage && keys.has(key)) schedule(key);
    };
    const flush = () => dirty.size && void push().catch(() => undefined);
    window.addEventListener('pagehide', flush);

    void (async () => {
      try {
        const { data, error } = await sb.from('progress_sync').select('key,value');
        if (error || stopped) return;
        const remote = new Map(data.map((r) => [r.key, r.value]));
        let changedHere = false;
        for (const key of SYNCED_KEYS) {
          const mine = read(key);
          const merged = mergeProgress(mine, remote.get(key));
          if (merged === undefined) continue;
          if (!sameJson(merged, mine)) {
            original.call(localStorage, key, JSON.stringify(merged));
            changedHere = true;
          }
          if (!sameJson(merged, remote.get(key))) dirty.add(key);
        }
        ready = true;
        await push();
        // pages read their progress when they open: show what came from the account
        if (changedHere && !stopped) window.location.reload();
      } catch {
        ready = true;
      }
    })();

    return () => {
      stopped = true;
      clearTimeout(timer);
      window.removeEventListener('pagehide', flush);
      Storage.prototype.setItem = original;
    };
  }, [userId]);
  return null;
}
