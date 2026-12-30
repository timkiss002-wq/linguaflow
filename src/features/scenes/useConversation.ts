import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import { useVoices } from '@/features/audio/useVoices';
import type { PlaceId } from '@/lib/grammar-ways';
import { speak, stopSpeaking } from '@/lib/speech/tts';
import { assignVoices } from '@/lib/speech/voices';

const KEY = 'scene:ambient';
const LOUD = 0.35;
const QUIET = 0.12;

/** Whose turn it is to speak: the picture moves the mouth of that person. */
export type Speaker = 'them' | 'me' | null;

/**
 * The sound of a conversation: a different voice for each person and the noise of the place behind them, turned down
 * while somebody speaks. Without a voice on the device the conversation simply goes on in writing.
 */
export function useConversation(place: PlaceId, gender: 'female' | 'male') {
  const settings = useProfile().data?.settings ?? DEFAULT_SETTINGS;
  const { voices } = useVoices();
  const [speaker, setSpeaker] = useState<Speaker>(null);
  const [silent, setSilent] = useState(false);
  const [ambient, setAmbient] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== 'off';
    } catch {
      return true;
    }
  });
  const run = useRef(0);
  const noise = useRef<HTMLAudioElement | null>(null);
  const cast = useMemo(() => {
    const mine = voices.find((v) => v.name === settings.voiceEn);
    const them = assignVoices(mine ? voices.filter((v) => v !== mine) : voices, [
      { key: 'them', voice: gender },
      { key: 'me', voice: gender === 'female' ? 'male' : 'female' },
    ]);
    return { them: them.them!, me: mine ? { voice: mine, pitch: 1 } : them.me! };
  }, [voices, settings.voiceEn, gender]);

  const volume = settings.volume / 100;
  const level = useCallback((v: number) => noise.current && (noise.current.volume = Math.min(1, v * volume)), [volume]);

  /** Says a line; resolves true when it was heard to the end. */
  const say = useCallback(
    async (who: 'them' | 'me', text: string, rate = 0.95): Promise<boolean> => {
      const id = ++run.current;
      setSpeaker(who);
      level(QUIET);
      try {
        return (await speak(text, { language: 'en', voiceName: cast[who].voice?.name, pitch: cast[who].pitch, rate, volume })) === 'ended';
      } catch {
        if (id === run.current) setSilent(true);
        return false;
      } finally {
        if (id === run.current) {
          setSpeaker(null);
          level(LOUD);
        }
      }
    },
    [cast, volume, level],
  );
  const hush = useCallback(() => {
    run.current++;
    stopSpeaking();
    setSpeaker(null);
    level(LOUD);
  }, [level]);

  /** Called from a click or a key press, so that the browser lets the sound start. */
  const enter = useCallback(() => {
    if (typeof Audio === 'undefined') return;
    if (!noise.current) {
      noise.current = new Audio(`/sounds/places/${place}.mp3`);
      noise.current.loop = true;
    }
    level(LOUD);
    if (ambient) void noise.current.play()?.catch(() => undefined);
  }, [place, ambient, level]);
  const toggleAmbient = () => {
    const on = !ambient;
    setAmbient(on);
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {
      /* private mode */
    }
    if (on) void noise.current?.play()?.catch(() => undefined);
    else noise.current?.pause();
  };

  useEffect(
    () => () => {
      run.current++;
      stopSpeaking();
      noise.current?.pause();
      noise.current = null;
    },
    [],
  );
  return { say, hush, enter, speaker, silent, ambient, toggleAmbient };
}
