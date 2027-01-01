import { useCallback, useEffect, useRef, useState } from 'react';
import { clipUrl, NARRATOR, playClip, stopClip } from '@/lib/speech/clips';
import { SpeechError, speak, stopSpeaking } from '@/lib/speech/tts';
import type { SpeechLanguage } from '@/lib/speech/voices';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Plays sentences with the learner's voice/volume settings. Only one thing plays at a time. German, and the Korean conversations
 * (`clip`: who speaks), have recordings; a text without one is read by the device's voice.
 */
export function useSpeech(language: SpeechLanguage, overrides: { volume?: number; pitch?: number; clip?: string } = {}) {
  const { data: profile } = useProfile();
  const settings = profile?.settings ?? DEFAULT_SETTINGS;
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [error, setError] = useState<SpeechError | null>(null);
  /** Bumped by every new play/stop; a stale run must not touch state. */
  const runId = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const clip = overrides.clip ?? (language === 'de' ? NARRATOR : undefined);
  /** Bumped whenever a "play all" sequence must end. */
  const sequenceId = useRef(0);

  const playOne = useCallback(
    async (key: string, text: string, rate: number): Promise<'ended' | 'cancelled' | 'error'> => {
      const id = ++runId.current;
      setError(null);
      setPlayingKey(key);
      try {
        stopSpeaking();
        stopClip(audio.current);
        if (clip && typeof Audio !== 'undefined') {
          audio.current ??= new Audio();
          // recorded a little slowly already
          const heard = await playClip(audio.current, clipUrl(clip, text, language), { rate: rate < 0.75 ? 0.8 : 1, volume: (overrides.volume ?? settings.volume) / 100 }).catch(() => 'missing' as const);
          if (heard !== 'missing') return heard;
          if (id !== runId.current) return 'cancelled';
        }
        return await speak(text, {
          language,
          rate,
          volume: (overrides.volume ?? settings.volume) / 100,
          pitch: overrides.pitch,
          voiceName: language === 'zh' ? settings.voiceZh : language === 'ko' || language === 'de' ? null : settings.voiceEn,
        });
      } catch (e) {
        if (id === runId.current) setError(e instanceof SpeechError ? e : new SpeechError('failed', String(e)));
        return 'error';
      } finally {
        if (id === runId.current) setPlayingKey(null);
      }
    },
    [language, clip, overrides.volume, overrides.pitch, settings.volume, settings.voiceEn, settings.voiceZh],
  );

  const stop = useCallback(() => {
    sequenceId.current += 1;
    runId.current += 1;
    stopSpeaking();
    stopClip(audio.current);
    setPlayingKey(null);
  }, []);

  // Stop audio when leaving the page.
  useEffect(() => stop, [stop]);

  /** Play a single sentence (interrupts anything playing, including "play all"). */
  const play = useCallback(
    (key: string, text: string, rate: number) => {
      sequenceId.current += 1;
      return playOne(key, text, rate);
    },
    [playOne],
  );

  /** Plays items one after another with a short pause until done or interrupted. */
  const playAll = useCallback(
    async (items: { key: string; text: string }[], rate: number, gap = 700) => {
      const seq = ++sequenceId.current;
      for (const [i, item] of items.entries()) {
        if (seq !== sequenceId.current) return;
        const result = await playOne(item.key, item.text, rate);
        if (result !== 'ended' || seq !== sequenceId.current) return;
        if (i < items.length - 1) await pause(gap);
      }
    },
    [playOne],
  );

  /** Repeats one sentence until stopped (max `times`). */
  const loop = useCallback(
    (key: string, text: string, rate: number, times = 10) =>
      playAll(Array.from({ length: times }, (_, i) => ({ key: `loop${i}:${key}`, text })), rate),
    [playAll],
  );

  return { play, playAll, loop, stop, playingKey, error, defaultRate: settings.playbackRate, defaultVolume: settings.volume };
}
