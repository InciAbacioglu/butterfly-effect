// Optional, subtle soundscape. OFF by default. Built entirely with the Web
// Audio API — no assets, no network. A slow evolving drone plus tiny cues.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambientStarted = false;
let enabled = false;

function ensure(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  return ctx;
}

function startAmbient() {
  if (!ctx || !master || ambientStarted) return;
  ambientStarted = true;
  const now = ctx.currentTime;

  // Two detuned low pads shifting slowly.
  const freqs = [110, 164.81, 220];
  freqs.forEach((f, i) => {
    const osc = ctx!.createOscillator();
    osc.type = i === 2 ? "triangle" : "sine";
    osc.frequency.value = f;
    const g = ctx!.createGain();
    g.gain.value = i === 2 ? 0.015 : 0.03;
    const lfo = ctx!.createOscillator();
    lfo.frequency.value = 0.05 + i * 0.03;
    const lfoGain = ctx!.createGain();
    lfoGain.gain.value = i === 2 ? 0.01 : 0.02;
    lfo.connect(lfoGain).connect(g.gain);
    osc.connect(g).connect(master!);
    osc.start(now);
    lfo.start(now);
  });

  // Airy filtered noise bed.
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuf;
  noise.loop = true;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 600;
  bp.Q.value = 0.7;
  const ng = ctx.createGain();
  ng.gain.value = 0.012;
  noise.connect(bp).connect(ng).connect(master);
  noise.start(now);
}

export function setSoundEnabled(on: boolean) {
  const c = ensure();
  if (!c || !master) return;
  enabled = on;
  if (on) {
    if (c.state === "suspended") c.resume();
    startAmbient();
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0.5, c.currentTime + 1.2);
  } else {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.linearRampToValueAtTime(0, c.currentTime + 0.6);
  }
}

export function isSoundEnabled() { return enabled; }

// --- one-shot cues -------------------------------------------------------
function blip(freq: number, dur: number, type: OscillatorType, gain: number) {
  if (!ctx || !master || !enabled) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g).connect(master);
  osc.start(now);
  osc.stop(now + dur + 0.05);
}

// A soft wingbeat: a short filtered-noise swish plus a gentle tone.
function wingbeat() {
  if (!ctx || !master || !enabled) return;
  const now = ctx.currentTime;
  const dur = 0.26;
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1400, now);
  bp.frequency.exponentialRampToValueAtTime(500, now + dur);
  bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(0.05, now + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(bp).connect(g).connect(master);
  src.start(now);
  src.stop(now + dur + 0.02);
  blip(659.25 + Math.random() * 60, 0.22, "sine", 0.035);
}

export const sfx = {
  node: () => blip(880 + Math.random() * 220, 0.18, "sine", 0.06),
  select: () => blip(523.25, 0.22, "triangle", 0.08),
  wing: wingbeat,
  branch: () => { blip(659.25, 0.3, "sine", 0.05); setTimeout(() => blip(987.77, 0.3, "sine", 0.04), 70); },
  fork: () => { wingbeat(); blip(392, 0.5, "sine", 0.06); setTimeout(() => blip(587.33, 0.6, "triangle", 0.05), 110); },
  rewind: () => blip(300, 0.5, "sine", 0.05),
  swell: () => { blip(174.61, 1.4, "sine", 0.05); setTimeout(() => blip(261.63, 1.6, "sine", 0.04), 120); setTimeout(() => blip(392, 1.4, "sine", 0.03), 240); },
};
