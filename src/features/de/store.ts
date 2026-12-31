import { useCallback, useSyncExternalStore } from 'react';
import { DE_KEY, parseProgress, type DeProgress } from '@/lib/de/progress';

let raw: string | null = null;
let value: DeProgress = parseProgress(null);
const listeners = new Set<() => void>();

function read(): DeProgress {
  let now: string | null;
  try {
    now = localStorage.getItem(DE_KEY);
  } catch {
    return value; // private mode: this visit only
  }
  if (now !== raw) {
    raw = now;
    value = parseProgress(now);
  }
  return value;
}
const subscribe = (f: () => void) => {
  listeners.add(f);
  window.addEventListener('storage', f);
  return () => {
    listeners.delete(f);
    window.removeEventListener('storage', f);
  };
};

export const useDeProgress = () => useSyncExternalStore(subscribe, read);

/** Changes the progress; ProgressSync copies it to the account. */
export function useSaveDe() {
  return useCallback((change: (p: DeProgress) => DeProgress) => {
    value = change(read());
    try {
      const text = JSON.stringify(value);
      localStorage.setItem(DE_KEY, text);
      raw = text;
    } catch {
      /* private mode or full: kept for this visit */
    }
    listeners.forEach((f) => f());
  }, []);
}
