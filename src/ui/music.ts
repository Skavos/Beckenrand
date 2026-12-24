/**
 * The radio at the kiosk: real songs, free for anyone (CC0, see README), one after the other.
 * On the start page it plays normally. In a duel it is quieter and muffled, as if heard from the water,
 * and opens up a little for the final spurt.
 * Each file is a row of pieces of 24 seconds. Only two are unpacked at a time, a whole song would fill the memory.
 */
const LIST = ['favorite', 'west-end', 'chronos'];
const LONG = 24, SEAM = 0.04, PAUSE = 5;
export type Mood = 'start' | 'duel' | 'spurt';
const MOOD: Record<Mood, [gain: number, cut: number]> = { start: [0.26, 15000], duel: [0.15, 1500], spurt: [0.2, 4200] };

let ac: AudioContext | null = null;
let out: GainNode | null = null;
let lid: BiquadFilterNode | null = null;
let on = false;
let mood: Mood = 'start';
let turn = Math.floor(Math.random() * LIST.length);
let piece = 0;
let at = 0;
let busy = false;
let wait = 0;
let playing: AudioBufferSourceNode[] = [];
let loaded: { name: string; parts: ArrayBuffer[] } | null = null;

/** Every piece is a stream of its own and begins with a marked page. */
function split(buffer: ArrayBuffer): ArrayBuffer[] {
  const b = new Uint8Array(buffer), cuts: number[] = [];
  for (let i = 0; i < b.length - 27;) {
    if (b[i] === 79 && b[i + 1] === 103 && b[i + 2] === 103 && b[i + 3] === 83) {
      if (b[i + 5]! & 2) cuts.push(i);
      const n = b[i + 26]!;
      let size = 27 + n;
      for (let k = 0; k < n; k++) size += b[i + 27 + k]!;
      i += size;
    } else i++;
  }
  return cuts.map((c, i) => buffer.slice(c, cuts[i + 1] ?? b.length));
}

async function load(name: string): Promise<ArrayBuffer> {
  // The build in one file carries the songs inside.
  const inside = (window as { SONGS?: Record<string, string> }).SONGS?.[name];
  if (inside) return Uint8Array.from(atob(inside), (c) => c.charCodeAt(0)).buffer;
  const r = await fetch(`${import.meta.env.BASE_URL}songs/${name}.ogg`);
  if (!r.ok) throw new Error(String(r.status));
  return r.arrayBuffer();
}

let ready: Promise<ArrayBuffer[]> | null = null;
/** Fetches the first song before anybody touches the screen. From then on every touch is enough to hear it at once. */
export function tune(): void { const name = LIST[turn]!; ready ??= load(name).then((b) => { const parts = split(b); loaded ??= { name, parts }; return parts; }); ready.catch(() => { ready = null; }); }

async function feed(): Promise<void> {
  if (!on || busy || !ac || !out || ac.state !== 'running' || ac.currentTime < wait || at > ac.currentTime + 9) return;
  busy = true;
  const name = LIST[turn]!;
  try {
    if (loaded?.name !== name && ready) await ready.catch(() => null);
    if (loaded?.name !== name) loaded = { name, parts: split(await load(name)) };
    const { parts } = loaded;
    const buffer = await ac.decodeAudioData(parts[piece]!.slice(0));
    if (!on) return;
    const first = piece === 0, last = piece === parts.length - 1;
    const t = Math.max(at, ac.currentTime + 0.05);
    const s = ac.createBufferSource(), g = ac.createGain();
    s.buffer = buffer;
    s.connect(g).connect(lid!);
    g.gain.setValueAtTime(first ? 1 : 0, t);
    if (!first) g.gain.linearRampToValueAtTime(1, t + SEAM);
    if (!last) { g.gain.setValueAtTime(1, t + LONG); g.gain.linearRampToValueAtTime(0, t + LONG + SEAM); }
    s.start(t);
    playing.push(s);
    s.onended = () => { playing = playing.filter((q) => q !== s); g.disconnect(); };
    if (last) { at = t + buffer.duration + PAUSE; turn = (turn + 1) % LIST.length; piece = 0; loaded = null; } else { at = t + LONG; piece++; }
  } catch {
    // Offline before it was ever heard, or a file is broken: simply try the next one later.
    turn = (turn + 1) % LIST.length;
    piece = 0;
    loaded = null;
    wait = (ac?.currentTime ?? 0) + 20;
  } finally { busy = false; }
}

function level(quick = false): void {
  if (!ac || !out || !lid) return;
  const [gain, cut] = MOOD[mood], t = ac.currentTime;
  out.gain.setTargetAtTime(on ? gain : 0, t, quick || !playing.length ? 0.1 : 0.7);
  lid.frequency.setTargetAtTime(cut, t, 0.5);
}
export function setMood(m: Mood): void { mood = m; level(); }

export function setMusic(want: boolean, context: AudioContext | null): void {
  if (context && context !== ac) {
    ac = context;
    lid = ac.createBiquadFilter();
    lid.type = 'lowpass';
    lid.Q.value = 0.4;
    out = ac.createGain();
    out.gain.value = 0;
    lid.connect(out).connect(ac.destination);
    setInterval(() => void feed(), 500);
  }
  if (want === on) { if (want) void feed(); return; }
  on = want;
  level(!want);
  if (want) { at = 0; void feed(); return; }
  const old = playing;
  playing = [];
  setTimeout(() => old.forEach((s) => { try { s.stop(); } catch { /* already over */ } }), 600);
  if (piece) { piece = 0; turn = (turn + 1) % LIST.length; loaded = null; }
}
/** For checks only. */
export const radio = (): { on: boolean; song: string | null; mood: Mood; playing: number } => ({ on, song: loaded?.name ?? null, mood, playing: playing.length });
