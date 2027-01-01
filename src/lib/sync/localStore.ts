import { useCallback, useSyncExternalStore } from 'react';

/** A value kept in localStorage under one key and shared by every component that uses it; ProgressSync copies the key to the account. */
export function localStore<T>(key: string, parse: (raw: string | null) => T) {
  let raw: string | null = null;
  let value = parse(null);
  const listeners = new Set<() => void>();
  const read = (): T => {
    let now: string | null;
    try {
      now = localStorage.getItem(key);
    } catch {
      return value; // private mode: this visit only
    }
    if (now !== raw) {
      raw = now;
      value = parse(now);
    }
    return value;
  };
  const subscribe = (f: () => void) => {
    listeners.add(f);
    window.addEventListener('storage', f);
    return () => {
      listeners.delete(f);
      window.removeEventListener('storage', f);
    };
  };
  const save = (change: (v: T) => T) => {
    value = change(read());
    try {
      const text = JSON.stringify(value);
      localStorage.setItem(key, text);
      raw = text;
    } catch {
      /* private mode or full: kept for this visit */
    }
    listeners.forEach((f) => f());
  };
  return {
    useValue: () => useSyncExternalStore(subscribe, read),
    useSave: () => useCallback((change: (v: T) => T) => save(change), []),
  };
}
