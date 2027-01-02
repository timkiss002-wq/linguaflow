import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useVoices } from '@/features/audio/useVoices';
import { useProfile } from '@/features/profile/api';
import { DEFAULT_SETTINGS } from '@/features/profile/schemas';
import type { Place, Scene } from '@/lib/grammar-ways';
import { clipUrl, playClip, stopClip } from '@/lib/speech/clips';
import { speak, stopSpeaking } from '@/lib/speech/tts';
import { assignVoices, matchesLanguage } from '@/lib/speech/voices';

/** What plays behind the talk, and how loud: by itself, and while somebody speaks. */
const LAYERS = {
  noise: { key: 'scene:ambient', loud: 0.35, quiet: 0.12 },
  music: { key: 'scene:music', loud: 0.6, quiet: 0.22 },
};
type Layer = keyof typeof LAYERS;

/** The piano pieces of the café (scripts/build-cafe-piano.py). They follow each other, starting with another one each time. */
export const TUNES = 4;
const TUNE_KEY = 'scene:tune';
export function nextTune(): string {
  let n = 0;
  try {
    n = (Number(localStorage.getItem(TUNE_KEY)) || 0) % TUNES;
    localStorage.setItem(TUNE_KEY, String(n + 1));
  } catch {
    n = Math.floor(Math.random() * TUNES);
  }
  return `cafe-piano-${n + 1}`;
}
/** the noise of the place; rooms are quiet */
const NOISE: Partial<Record<Place, string>> = { cafe: 'cafe', supermarket: 'supermarket', shop: 'supermarket', park: 'park', friends: 'park' };
export const fileUrl = (file: string) => `/sounds/places/${file}.mp3`;

const isOn = (layer: Layer) => {
  try {
    return localStorage.getItem(LAYERS[layer].key) !== 'off';
  } catch {
    return true;
  }
};

/** Whose turn it is to speak: the picture moves the mouth of that person. */
export type Speaker = 'them' | 'me' | null;

/**
 * The sound of a conversation: recorded voices (each person their own), the noise of the place, and in the café a quiet
 * piano; both are turned down while somebody speaks. A line without a recording is read by the device's voice, and without
 * one of those the conversation simply goes on in writing.
 */
export function useConversation(scene: Scene) {
  const { place, voice: gender, lang = 'en' } = scene;
  // the Korean and German recordings are named after the drawn person, like those of the lessons
  const name = lang === 'ko' || lang === 'de' ? scene.look! : scene.who;
  const settings = useProfile().data?.settings ?? DEFAULT_SETTINGS;
  const { voices: installed } = useVoices();
  const voices = useMemo(() => installed.filter((v) => matchesLanguage(v, lang)), [installed, lang]);
  const chosen = lang === 'zh' ? settings.voiceZh : lang === 'en' ? settings.voiceEn : null;
  const [speaker, setSpeaker] = useState<Speaker>(null);
  const [silent, setSilent] = useState(false);
  const [on, setOn] = useState({ noise: isOn('noise'), music: isOn('music') });
  const run = useRef(0);
  const line = useRef<HTMLAudioElement | null>(null);
  const layers = useRef<Partial<Record<Layer, HTMLAudioElement>>>({});
  const cast = useMemo(() => {
    const mine = voices.find((v) => v.name === chosen);
    const them = assignVoices(mine ? voices.filter((v) => v !== mine) : voices, [
      { key: 'them', voice: gender },
      { key: 'me', voice: gender === 'female' ? 'male' : 'female' },
    ]);
    return { them: them.them!, me: mine ? { voice: mine, pitch: 1 } : them.me! };
  }, [voices, chosen, gender]);

  const volume = settings.volume / 100;
  const level = useCallback(
    (how: 'loud' | 'quiet') => {
      for (const [k, el] of Object.entries(layers.current)) el.volume = Math.min(1, LAYERS[k as Layer][how] * volume);
    },
    [volume],
  );

  /** Says a line; resolves true when it was heard to the end. */
  const say = useCallback(
    async (who: 'them' | 'me', text: string, slow = false): Promise<boolean> => {
      const id = ++run.current;
      stopSpeaking();
      setSpeaker(who);
      level('quiet');
      try {
        if (typeof Audio !== 'undefined') {
          line.current ??= new Audio();
          const r = await playClip(line.current, clipUrl(who === 'me' ? 'me' : name, text, lang), { rate: slow ? 0.8 : 1, volume });
          if (r !== 'missing') return r === 'ended';
          if (id !== run.current) return false;
        }
        return (await speak(text, { language: lang, voiceName: cast[who].voice?.name, pitch: cast[who].pitch, rate: slow ? 0.7 : 0.95, volume })) === 'ended';
      } catch {
        if (id === run.current) setSilent(true);
        return false;
      } finally {
        if (id === run.current) {
          setSpeaker(null);
          level('loud');
        }
      }
    },
    [cast, volume, level, name, lang],
  );
  const hush = useCallback(() => {
    run.current++;
    stopClip(line.current);
    stopSpeaking();
    setSpeaker(null);
    level('loud');
  }, [level]);

  const hasMusic = place === 'cafe';
  const noise = NOISE[place];
  /** Called from a click or a key press, so that the browser lets the sound start. */
  const enter = useCallback(() => {
    if (typeof Audio === 'undefined') return;
    for (const k of [...(noise ? ['noise'] : []), ...(hasMusic ? ['music'] : [])] as Layer[]) {
      const el = (layers.current[k] ??= new Audio(fileUrl(k === 'music' ? nextTune() : noise!)));
      el.loop = k === 'noise';
      if (k === 'music')
        el.onended = () => {
          el.src = fileUrl(nextTune());
          void el.play()?.catch(() => undefined);
        };
      if (on[k]) void el.play()?.catch(() => undefined);
    }
    level('loud');
  }, [noise, hasMusic, on, level]);
  /** Another piano piece now. */
  const skipTune = () => {
    const el = layers.current.music;
    if (!el) return;
    el.src = fileUrl(nextTune());
    if (on.music) void el.play()?.catch(() => undefined);
  };
  const toggle = (k: Layer) => {
    const next = !on[k];
    setOn({ ...on, [k]: next });
    try {
      localStorage.setItem(LAYERS[k].key, next ? 'on' : 'off');
    } catch {
      /* private mode */
    }
    if (next) void layers.current[k]?.play()?.catch(() => undefined);
    else layers.current[k]?.pause();
  };

  useEffect(
    () => () => {
      run.current++;
      stopClip(line.current);
      stopSpeaking();
      for (const el of Object.values(layers.current)) el.pause();
      layers.current = {};
    },
    [],
  );
  return { say, hush, enter, speaker, silent, on, toggle, hasNoise: !!noise, hasMusic, skipTune };
}
