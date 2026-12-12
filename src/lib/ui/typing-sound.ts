/**
 * Mechanical-keyboard "tách tách" while typing an answer. The click is synthesised (no audio file): a few
 * milliseconds of decaying noise through a band-pass filter, pitched a little differently on every key.
 */

const KEY = 'ui:typing-sound';

export function typingSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setTypingSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    /* private mode */
  }
}

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function playClick(heavy = false) {
  if (typeof AudioContext === 'undefined') return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  if (!noise) {
    const n = Math.floor(ctx.sampleRate * 0.035);
    noise = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / n) * 9);
  }
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = (heavy ? 1400 : 2800) * (0.9 + Math.random() * 0.2);
  band.Q.value = 1.2;
  const gain = ctx.createGain();
  gain.gain.value = heavy ? 0.7 : 0.45;
  src.connect(band).connect(gain).connect(ctx.destination);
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
  const onKey = (e: KeyboardEvent) => {
    if (typingSoundOn() && isTypingKey(e)) playClick(e.key === 'Enter' || e.key === ' ');
  };
  // capture phase: a box that moves on (or unmounts) as soon as the word is complete still clicks
  window.addEventListener('keydown', onKey, true);
  return () => window.removeEventListener('keydown', onKey, true);
}
