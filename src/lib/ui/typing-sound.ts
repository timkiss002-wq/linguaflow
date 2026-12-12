/**
 * Mechanical-keyboard sound while typing an answer. The default is a recording of real Cherry MX Blue switches
 * (public/sounds/mxblue, MIT, see LICENSE.txt there); the other three are synthesised from short bursts of noise
 * and tones (the switch's click, then the key hitting the plate, then the release).
 */

const ON_KEY = 'ui:typing-sound';
const PREFS_KEY = 'ui:typing-sound:prefs';

export type SynthType = 'blue' | 'brown' | 'red';
export type SwitchType = 'real' | SynthType;
export const SWITCHES: { id: SwitchType; name: string; note: string }[] = [
  { id: 'real', name: 'Cạch cạch', note: 'thu từ phím thật' },
  { id: 'blue', name: 'Blue', note: 'lách tách, giòn' },
  { id: 'brown', name: 'Brown', note: 'vừa, có khấc' },
  { id: 'red', name: 'Red', note: 'trầm, “thock”' },
];

export interface SoundPrefs {
  /** 0–100 */
  volume: number;
  type: SwitchType;
  /** the second, lighter sound when a key comes back up */
  release: boolean;
  /** a deeper, longer sound for Space and Enter */
  bigKeys: boolean;
}
export const DEFAULT_PREFS: SoundPrefs = { volume: 80, type: 'real', release: true, bigKeys: true };

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode */
  }
};

export const typingSoundOn = () => read(ON_KEY) !== 'off';
export const setTypingSound = (on: boolean) => write(ON_KEY, on ? 'on' : 'off');

export function soundPrefs(): SoundPrefs {
  try {
    const p = { ...DEFAULT_PREFS, ...(JSON.parse(read(PREFS_KEY) ?? '{}') as Partial<SoundPrefs>) };
    if (!SWITCHES.some((s) => s.id === p.type)) p.type = DEFAULT_PREFS.type;
    p.volume = Math.min(100, Math.max(0, Number(p.volume) || 0));
    return p;
  } catch {
    return { ...DEFAULT_PREFS };
  }
}
export const setSoundPrefs = (patch: Partial<SoundPrefs>) => write(PREFS_KEY, JSON.stringify({ ...soundPrefs(), ...patch }));

/* ---------- synthesis ---------- */

/** A burst of the sound: a ringing tone plus noise, both dying away. Times in ms, frequencies in Hz. */
interface Burst {
  at: number;
  tone: number;
  decay: number;
  level: number;
  /** share of noise in the burst, 0–1 */
  noise: number;
}

const VOICES: Record<SynthType, Burst[]> = {
  blue: [
    { at: 0, tone: 4300, decay: 2.2, level: 1, noise: 0.6 },
    { at: 14, tone: 2300, decay: 5, level: 0.85, noise: 0.55 },
    { at: 14, tone: 210, decay: 11, level: 0.55, noise: 0.1 },
  ],
  brown: [
    { at: 0, tone: 2400, decay: 2.5, level: 0.45, noise: 0.7 },
    { at: 11, tone: 1500, decay: 6, level: 0.9, noise: 0.55 },
    { at: 11, tone: 180, decay: 14, level: 0.8, noise: 0.1 },
  ],
  red: [
    { at: 0, tone: 950, decay: 7, level: 0.8, noise: 0.5 },
    { at: 0, tone: 130, decay: 20, level: 1, noise: 0.08 },
    { at: 3, tone: 2600, decay: 2, level: 0.25, noise: 0.8 },
  ],
};

export type Stroke = 'key' | 'big' | 'release';

/** One key sound as samples in [-1, 1]. */
export function synth(type: SynthType, stroke: Stroke, rate: number, random: () => number = Math.random): Float32Array<ArrayBuffer> {
  const pitch = stroke === 'big' ? 0.6 : stroke === 'release' ? 1.3 : 1;
  const stretch = stroke === 'big' ? 1.6 : stroke === 'release' ? 0.6 : 1;
  const bursts = stroke === 'release' ? VOICES[type].slice(0, 2).map((b) => ({ ...b, at: b.at / 3 })) : VOICES[type];
  const out = new Float32Array(Math.ceil(rate * 0.09));
  for (const b of bursts) {
    const start = Math.floor((b.at / 1000) * rate);
    const tau = ((b.decay * stretch) / 1000) * rate;
    const step = (2 * Math.PI * b.tone * pitch * (0.95 + random() * 0.1)) / rate;
    let last = 0;
    for (let i = 0; start + i < out.length && i < tau * 7; i++) {
      // differenced noise is brighter than plain noise: the plastic "tick" rather than a hiss
      const white = random() * 2 - 1;
      const bright = (white - last) * 0.7;
      last = white;
      out[start + i]! += b.level * Math.exp(-i / tau) * ((1 - b.noise) * Math.sin(step * i) + b.noise * bright);
    }
  }
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1;
  const top = stroke === 'release' ? 0.4 : 0.98;
  // soft saturation: a click lasts a few ms, so it needs body to be heard, not just a high peak
  for (let i = 0; i < out.length; i++) out[i] = (Math.tanh((out[i]! / peak) * 2.2) / Math.tanh(2.2)) * top;
  return out;
}

/* ---------- playing ---------- */

let ctx: AudioContext | null = null;
/** a few takes of each sound, so that the same key twice never sounds identical */
const takes = new Map<string, AudioBuffer[]>();

/** The recordings are quiet (peak about -7 dB); the same boost for press and release keeps their balance. */
const REAL_BOOST = 2.2;
const REAL_FILES = { press: [0, 1, 2, 3, 4].map((i) => `/sounds/mxblue/GENERIC_R${i}.mp3`), release: ['/sounds/mxblue/RELEASE.mp3'] };
const recorded: { press?: AudioBuffer[]; release?: AudioBuffer[] } = {};
let loading: Promise<void> | null = null;

/** Fetched once, on the first key; a failed download is tried again on a later key. */
function loadRecorded(audio: AudioContext) {
  loading ??= Promise.all(
    (['press', 'release'] as const).map(async (part) => {
      recorded[part] = await Promise.all(REAL_FILES[part].map(async (url) => audio.decodeAudioData(await (await fetch(url)).arrayBuffer())));
    }),
  ).then(
    () => undefined,
    () => {
      loading = null;
    },
  );
}

function synthTakes(audio: AudioContext, type: SynthType, stroke: Stroke) {
  const id = `${type}:${stroke}`;
  let list = takes.get(id);
  if (!list) {
    list = Array.from({ length: 5 }, () => {
      const data = synth(type, stroke, audio.sampleRate);
      const buffer = audio.createBuffer(1, data.length, audio.sampleRate);
      buffer.copyToChannel(data, 0);
      return buffer;
    });
    takes.set(id, list);
  }
  return list;
}

export function playClick(stroke: Stroke = 'key') {
  if (typeof AudioContext === 'undefined') return;
  const prefs = soundPrefs();
  if (!prefs.volume) return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  let list: AudioBuffer[] | undefined;
  if (prefs.type === 'real') {
    loadRecorded(ctx);
    list = recorded[stroke === 'release' ? 'release' : 'press'];
  }
  const real = Boolean(list);
  // until the recordings have arrived, the synthesised Blue stands in
  list ??= synthTakes(ctx, prefs.type === 'real' ? 'blue' : prefs.type, stroke);
  const src = ctx.createBufferSource();
  src.buffer = list[Math.floor(Math.random() * list.length)]!;
  // one recorded set for every key: Space and Enter are the same sound played lower
  src.playbackRate.value = (real && stroke === 'big' ? 0.75 : 1) * (0.96 + Math.random() * 0.08);
  const gain = ctx.createGain();
  gain.gain.value = (prefs.volume / 100) * (real ? REAL_BOOST : 1);
  src.connect(gain).connect(ctx.destination);
  src.start();
}

/** Only keys that change or submit an answer, typed into a text box; never passwords or e-mail. */
export function isTypingKey(e: KeyboardEvent): boolean {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return false;
  const el = e.target;
  const box = el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && (el.type === 'text' || el.type === 'search'));
  if (!box || el.readOnly || el.disabled) return false;
  // "Process" is what Vietnamese / Chinese / Korean input methods report while composing
  return e.key.length === 1 || e.key === 'Backspace' || e.key === 'Enter' || e.key === 'Process';
}

export function installTypingSound(): () => void {
  // keys that made a sound going down, so their release can be heard even if the box is gone by then
  const down = new Set<string>();
  const onKey = (e: KeyboardEvent) => {
    if (!typingSoundOn() || !isTypingKey(e)) return;
    down.add(e.code || e.key);
    const big = e.key === 'Enter' || e.key === ' ';
    playClick(big && soundPrefs().bigKeys ? 'big' : 'key');
  };
  const onUp = (e: KeyboardEvent) => {
    if (down.delete(e.code || e.key) && typingSoundOn() && soundPrefs().release) playClick('release');
  };
  // capture phase: a box that moves on (or unmounts) as soon as the word is complete still clicks
  window.addEventListener('keydown', onKey, true);
  window.addEventListener('keyup', onUp, true);
  return () => {
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('keyup', onUp, true);
  };
}
