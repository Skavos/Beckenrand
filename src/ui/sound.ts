import { setMusic } from './music.ts';

/** Water sounds made of filtered noise, no beeps. Everything is quiet until the first touch, as browsers want it. */
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let on = true;
let buzzOn = true;
let musicOn = true;
let last = 0;

const LOUD = 0.5;
export function setSound(sound: boolean, buzz: boolean, music: boolean): void {
  on = sound;
  buzzOn = buzz;
  musicOn = music;
  if (out) out.gain.value = on ? LOUD : 0;
  if (ctx) setMusic(musicOn, ctx);
}

export function wake(): void {
  if (!on && !musicOn) return;
  try {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' });
      out = ctx.createGain();
      out.gain.value = on ? LOUD : 0;
      const soft = ctx.createDynamicsCompressor();
      out.connect(soft).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') void ctx.resume().then(() => setMusic(musicOn, ctx));
    else setMusic(musicOn, ctx);
  } catch { /* no sound then */ }
}
export function sleep(): void { if (ctx?.state === 'running') void ctx.suspend(); }

function hiss(at: number, len: number, from: number, to: number, vol: number, q = 1): void {
  if (!ctx || !out || !noise) return;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise;
  f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  s.connect(f).connect(g).connect(out);
  s.start(at, Math.random() * 0.5, len + 0.05);
}
function drop(at: number, from: number, to: number, len: number, vol: number): void {
  if (!ctx || !out) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + len);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(out);
  o.start(at); o.stop(at + len + 0.02);
}

const SOUNDS = {
  tap: (t: number) => drop(t, 420, 560, 0.05, 0.12),
  tick: (t: number) => drop(t, 740, 720, 0.06, 0.14),
  no: (t: number) => drop(t, 200, 130, 0.12, 0.2),
  play: (t: number) => { hiss(t, 0.28, 900, 260, 0.5, 0.8); drop(t, 240, 90, 0.18, 0.4); },
  foe: (t: number) => { hiss(t, 0.24, 700, 240, 0.22, 0.8); drop(t, 180, 80, 0.16, 0.18); },
  hit: (t: number) => hiss(t, 0.06, 1500 + Math.random() * 500, 700, 0.12, 2),
  bite: (t: number) => { hiss(t, 0.12, 700, 200, 0.4, 1); drop(t, 150, 60, 0.12, 0.35); },
  burst: (t: number) => { hiss(t, 0.03, 5200, 1600, 0.7, 0.5); drop(t, 340, 70, 0.14, 0.4); hiss(t + 0.04, 0.45, 2600, 300, 0.22, 1.5); },
  pop: (t: number) => { hiss(t, 0.05, 2600, 900, 0.5, 0.6); hiss(t + 0.03, 0.3, 3200, 700, 0.12, 3); },
  goal: (t: number) => { hiss(t, 0.5, 500, 1800, 0.5, 0.7); [330, 440, 554].forEach((f, i) => drop(t + i * 0.07, f, f * 1.01, 0.22, 0.22)); },
  conceded: (t: number) => { hiss(t, 0.5, 900, 200, 0.4, 0.7); drop(t, 220, 110, 0.35, 0.3); },
  held: (t: number) => { drop(t, 392, 396, 0.12, 0.2); drop(t + 0.09, 587, 592, 0.2, 0.2); },
  won: (t: number) => [392, 494, 587, 784].forEach((f, i) => { drop(t + i * 0.11, f, f * 1.01, 0.32, 0.24); hiss(t + i * 0.11, 0.25, 700, 1900, 0.16, 0.8); }),
  wave: (t: number) => hiss(t, 0.9, 300, 1300, 0.6, 0.5),
  find: (t: number) => [660, 880, 1100].forEach((f, i) => drop(t + i * 0.06, f, f * 1.02, 0.16, 0.16)),
  zap: (t: number) => { hiss(t, 0.09, 4200, 1800, 0.16, 5); hiss(t + 0.05, 0.07, 3600, 2200, 0.12, 6); },
  whistle: (t: number) => { for (const [a, b] of [[0, 0.16], [0.22, 0.5]] as const) { hiss(t + a, b - a + 0.1, 2850, 2750, 0.35, 28); drop(t + a, 2840, 2790, b - a + 0.08, 0.05); } },
} as const;
export type Sound = keyof typeof SOUNDS;

export function sound(name: Sound): void {
  if (!on || !ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  // Many small hits at once would only be noise.
  if (name === 'hit') { if (now - last < 0.07) return; last = now; }
  SOUNDS[name](now + 0.001);
}
export function buzz(ms: number | number[]): void {
  if (buzzOn) try { navigator.vibrate?.(ms); } catch { /* not everywhere */ }
}
