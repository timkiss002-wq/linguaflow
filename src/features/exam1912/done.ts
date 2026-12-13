import { useSyncExternalStore } from 'react';

/** Which sprint tasks are done, kept on this device. */
const KEY = 'lf.exam1912.done';
const listeners = new Set<() => void>();
let memory = '[]';

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? '[]';
  } catch {
    return memory;
  }
}

export function setDone(taskId: string, done = true) {
  const list = new Set(JSON.parse(read()) as string[]);
  if (done) list.add(taskId);
  else list.delete(taskId);
  memory = JSON.stringify([...list]);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    /* private mode: kept until reload */
  }
  listeners.forEach((l) => l());
}

export function useDone(): Set<string> {
  const raw = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
  );
  return new Set(JSON.parse(raw) as string[]);
}
