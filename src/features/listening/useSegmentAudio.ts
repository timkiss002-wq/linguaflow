import { useCallback, useEffect, useRef, useState } from 'react';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { lineAt, type Segment } from '@/lib/listening';

/** Plays the recording of a part, from any line, and tells which line is being spoken. */
export function useSegmentAudio() {
  const volume = (useProfile().data?.settings ?? DEFAULT_SETTINGS).volume / 100;
  const el = useRef<HTMLAudioElement | null>(null);
  const now = useRef<Segment | null>(null);
  const run = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [line, setLine] = useState(-1);
  const [ratio, setRatio] = useState(0);
  const [slow, setSlow] = useState(false);
  const [missing, setMissing] = useState(false);

  const play = useCallback(
    (s: Segment, from = 0, onEnd?: () => void) => {
      if (typeof Audio === 'undefined') return;
      const id = ++run.current;
      const a = (el.current ??= new Audio());
      const tick = () => {
        if (id !== run.current) return;
        setLine(lineAt(s, a.currentTime));
        setRatio(s.length ? Math.min(1, a.currentTime / s.length) : 0);
      };
      a.ontimeupdate = tick;
      a.onended = () => {
        if (id !== run.current) return;
        setPlaying(false);
        setLine(-1);
        setRatio(1);
        onEnd?.();
      };
      a.onerror = () => {
        if (id !== run.current) return;
        setMissing(true);
        setPlaying(false);
      };
      if (now.current !== s) {
        now.current = s;
        a.src = s.url;
      }
      a.volume = Math.min(1, volume);
      a.defaultPlaybackRate = a.playbackRate = slow ? 0.8 : 1;
      a.currentTime = s.starts[from] ?? 0;
      setMissing(false);
      setPlaying(true);
      setLine(from);
      void a.play()?.catch((e: unknown) => {
        if (id === run.current && (e as Error)?.name !== 'AbortError') setPlaying(false);
      });
    },
    [volume, slow],
  );
  const pause = useCallback(() => {
    el.current?.pause();
    setPlaying(false);
  }, []);
  const resume = useCallback(() => {
    const a = el.current;
    if (!a) return;
    setPlaying(true);
    void a.play()?.catch(() => setPlaying(false));
  }, []);
  const stop = useCallback(() => {
    run.current++;
    el.current?.pause();
    setPlaying(false);
    setLine(-1);
    setRatio(0);
  }, []);
  const toggleSlow = () => {
    if (el.current) el.current.playbackRate = slow ? 1 : 0.8;
    setSlow(!slow);
  };
  useEffect(
    () => () => {
      run.current++;
      el.current?.pause();
    },
    [],
  );
  return { play, pause, resume, stop, playing, line, ratio, slow, toggleSlow, missing };
}
