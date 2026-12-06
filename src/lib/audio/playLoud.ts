/**
 * Play a recording of the learner's own voice loud enough to hear, even when they spoke quietly: the whole clip is
 * scaled so its loudest moment reaches ~90 % (up to 12× louder), then a compressor keeps the result even and safe.
 */
export const MAX_GAIN = 12;

/** Gain that brings a clip's peak to the target without going over the limit. */
export function normalizeGain(peak: number, target = 0.9, max = MAX_GAIN): number {
  if (!(peak > 0)) return 1;
  return Math.min(max, Math.max(1, target / peak));
}

let ctx: AudioContext | null = null;
let current: AudioBufferSourceNode | null = null;

export async function playLoud(url: string): Promise<void> {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) {
    await new Audio(url).play();
    return;
  }
  ctx ??= new AC();
  if (ctx.state === 'suspended') await ctx.resume();
  const data = await (await fetch(url)).arrayBuffer();
  const buf = await ctx.decodeAudioData(data);
  let peak = 0;
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i++) {
      const v = Math.abs(d[i]!);
      if (v > peak) peak = v;
    }
  }
  current?.stop();
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = normalizeGain(peak);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -12;
  comp.ratio.value = 4;
  src.connect(gain).connect(comp).connect(ctx.destination);
  current = src;
  src.start();
}
