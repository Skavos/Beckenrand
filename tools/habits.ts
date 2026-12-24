// Two questions about the game itself. node tools/habits.ts [duels]
// 1. Can somebody get far without thinking? Stubborn habits play against opponents of every strength.
// 2. What does getting better pay? A player of strength 4 gets one single ability of a player of strength 8.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Pilot, duel, type Mind, type Move } from '../src/core/brain.ts';
import { mindOf } from '../src/core/rating.ts';
import { rng, shuffle, type Rng } from '../src/core/rng.ts';
import { canPlay, drift, play, result, start, step, type State } from '../src/core/sim.ts';
import { ORDER, TEAM, UNITS, type Kind } from '../src/core/units.ts';

type Memo = Record<string, number>;
type Habit = (s: State, r: Rng, m: Memo) => Move | null;
const can = (s: State): number[] => [0, 1, 2, 3].filter((i) => canPlay(s, 0, i));
const cost = (s: State, i: number): number => UNITS[s.cards[0][i]!].cost;
const power = (s: State, l: number, side: number): number => s.toys.filter((o) => o.l === l && o.s === side).reduce((a, o) => a + UNITS[o.k].cost / UNITS[o.k].count, 0);
const free = (s: State): number => [0, 1, 2].sort((a, b) => power(s, a, 1) - power(s, b, 1))[0]!;
export const HABITS: Record<string, Habit> = {
  'irgendwas irgendwohin': (s, r, m) => { if (s.t < (m.t ?? 0)) return null; const o = can(s); if (!o.length) return null; m.t = s.t + 1 + r() * 2; return { slot: o[Math.floor(r() * o.length)]!, lane: Math.floor(r() * 3) }; },
  'immer das Billigste': (s) => { const o = can(s).filter((i) => UNITS[s.cards[0][i]!].pts > 0).sort((a, b) => cost(s, a) - cost(s, b)); return o.length ? { slot: o[0]!, lane: free(s) } : null; },
  'immer das Teuerste': (s) => { const all = [0, 1, 2, 3].filter((i) => UNITS[s.cards[0][i]!].pts > 0).sort((a, b) => cost(s, b) - cost(s, a))[0]; return all !== undefined && canPlay(s, 0, all) ? { slot: all, lane: free(s) } : null; },
  'nur eine Bahn': (s) => { const o = can(s); return o.length ? { slot: o[0]!, lane: 1 } : null; },
  'sparen, dann alles': (s, _r, m) => { if (s.puste[0] >= 9.5) { m.on = 1; m.l = free(s); } if (!m.on) return null; const o = can(s); if (!o.length || s.puste[0] < 2) { m.on = 0; return null; } return { slot: o[0]!, lane: m.l! }; },
  'nur aufhalten, was stark ist': (s) => {
    const danger = s.toys.filter((o) => o.s === 1 && o.p < 72 && UNITS[o.k].pts > 0).sort((a, b) => a.p - b.p);
    for (const d of danger) {
      const holds = (k: Kind): boolean => UNITS[k].holds.includes(d.k);
      if (s.toys.some((o) => o.s === 0 && o.l === d.l && holds(o.k) && o.p < d.p + 3)) continue;
      const o = can(s).filter((i) => holds(s.cards[0][i]!)).sort((a, b) => cost(s, a) - cost(s, b));
      if (o.length) return { slot: o[0]!, lane: d.l };
    }
    if (s.puste[0] < 8) return null;
    const o = can(s).filter((i) => s.cards[0][i] !== 'welle').sort((a, b) => cost(s, b) - cost(s, a));
    return o.length ? { slot: o[0]!, lane: free(s) } : null;
  },
};
export function habit(name: string, level: number, seed: number): State {
  const r = rng(seed), s = start(shuffle(r, ORDER).slice(0, TEAM), shuffle(r, ORDER).slice(0, TEAM), 1, drift(r)), p = new Pilot(1, mindOf(level), r), m: Memo = {};
  let next = 1;
  while (!s.over) {
    step(s, 0.1);
    const f = p.tick(s); if (f) play(s, 1, f.slot, f.lane);
    if (s.t >= next) { next = s.t + 0.4; const q = HABITS[name]!(s, r, m); if (q) play(s, 0, q.slot, q.lane); }
  }
  return s;
}
const LEVELS = [0, 2, 4, 6, 8], FROM = 4, TO = 8;
const GAINS: Record<string, (a: Mind, b: Mind) => Mind> = {
  'nichts': (a) => a,
  'öfter hinsehen': (a, b) => ({ ...a, every: b.every }),
  'schneller tippen': (a, b) => ({ ...a, delay: b.delay }),
  'besser abschätzen': (a, b) => ({ ...a, noise: b.noise, margin: b.margin }),
  'weiter denken': (a, b) => ({ ...a, ahead: b.ahead, reply: b.reply }),
  'alles': (_a, b) => b,
};
type Job = { kind: 'habit' | 'gain'; name: string; level: number; seed: number };
function work(j: Job): { job: Job; res: number; lead: number } {
  let s: State;
  if (j.kind === 'habit') s = habit(j.name, j.level, j.seed);
  else {
    const r = rng(j.seed), t = shuffle(r, ORDER), a = mindOf(FROM), b = mindOf(TO);
    s = duel(start(t.slice(0, TEAM), shuffle(r, ORDER).slice(0, TEAM), 1, drift(r)), new Pilot(0, GAINS[j.name]!(a, b), r), new Pilot(1, a, r));
  }
  return { job: j, res: result(s), lead: s.score[0] - s.score[1] };
}
if (!isMainThread) { if ((workerData as { habits?: Job[] })?.habits) parentPort!.postMessage((workerData as { habits: Job[] }).habits.map(work)); }
else if (process.argv[1]?.endsWith('habits.ts')) {
  const N = Number(process.argv[2] ?? 80), W = availableParallelism();
  const jobs: Job[] = [...Object.keys(HABITS).flatMap((name) => LEVELS.flatMap((level) => Array.from({ length: N }, (_, i) => ({ kind: 'habit' as const, name, level, seed: i * 77 + level })))),
    ...Object.keys(GAINS).flatMap((name) => Array.from({ length: N * 3 }, (_, i) => ({ kind: 'gain' as const, name, level: 0, seed: i * 31 + 5 })))];
  const rows = (await Promise.all(Array.from({ length: W }, (_, k) => new Promise<ReturnType<typeof work>[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { habits: jobs.filter((_, i) => i % W === k) } }); w.once('message', ok); w.once('error', no); })))).flat();
  const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  console.log(`wins against strength   ${LEVELS.map((l) => String(l).padStart(5)).join('')}`);
  for (const name of Object.keys(HABITS)) console.log(`  ${name.padEnd(30)}${LEVELS.map((l) => (100 * mean(rows.filter((x) => x.job.kind === 'habit' && x.job.name === name && x.job.level === l).map((x) => x.res))).toFixed(0).padStart(5)).join('')} %`);
  console.log(`\nstrength ${FROM} against itself, with one ability of strength ${TO}`);
  for (const name of Object.keys(GAINS)) { const x = rows.filter((y) => y.job.kind === 'gain' && y.job.name === name); console.log(`  ${name.padEnd(20)} wins ${(100 * mean(x.map((y) => y.res))).toFixed(0)} %, ${mean(x.map((y) => y.lead)).toFixed(1)} points ahead`); }
}
