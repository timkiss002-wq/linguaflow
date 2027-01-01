/** Recorded lines of the conversations (public/sounds/talks, made by scripts/build-voices.py). */

/** Recordings of the Chinese conversations: public/sounds/talks-zh (scripts/build-voices-zh.py); Korean and German: talks-ko, talks-de (scripts/build-voices-ko-de.py). */
type Lang = 'en' | 'zh' | 'ko' | 'de';
/** who reads the words and sentences outside a conversation */
export const NARRATOR = 'Linh';

/** File name from the speaker and the text: when a line is changed its old recording is no longer found, and the device's voice reads it. */
const hash = (who: string, text: string): string => {
  let h = 0x811c9dc5;
  for (const c of `${who}|${text}`) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};
export const clipName = (who: string, text: string, lang: Lang = 'en') => (lang !== 'en' ? hash(who, text) : `${who.toLowerCase()}-${hash(who, text)}`);
export const clipUrl = (who: string, text: string, lang: Lang = 'en') => `/sounds/${lang === 'en' ? 'talks' : `talks-${lang}`}/${clipName(who, text, lang)}.mp3`;

/** Plays a recording on `el`; 'missing' when there is none or it can't be played. Starting another one ends it as 'cancelled'. */
export function playClip(el: HTMLAudioElement, url: string, opts: { rate: number; volume: number }): Promise<'ended' | 'cancelled' | 'missing'> {
  return new Promise((resolve) => {
    const done = (r: 'ended' | 'cancelled' | 'missing') => {
      el.onended = el.onerror = null;
      resolve(r);
    };
    el.pause();
    // the line before this one, if it was still playing
    (el as HTMLAudioElement & { stopLine?: () => void }).stopLine?.();
    (el as HTMLAudioElement & { stopLine?: () => void }).stopLine = () => done('cancelled');
    el.src = url;
    el.volume = Math.min(1, opts.volume);
    el.defaultPlaybackRate = el.playbackRate = opts.rate;
    el.onended = () => done('ended');
    el.onerror = () => done('missing');
    el.play().catch((e: unknown) => done((e as Error)?.name === 'AbortError' ? 'cancelled' : 'missing'));
  });
}
export function stopClip(el: HTMLAudioElement | null) {
  if (!el) return;
  el.pause();
  (el as HTMLAudioElement & { stopLine?: () => void }).stopLine?.();
}
