import type { State } from './sim.ts';
import { ORDER, type Kind } from './units.ts';

/**
 * What the player can already fend off, toy by toy. A small Bayesian logistic model that learns after every duel:
 * chance to fend off = f(this toy, strength of the opponent, how much else is going on).
 * It keeps its own uncertainty, so a few plays are enough and one lucky defence does not fool it.
 */
export interface Skills { w: number[]; v: number[]; n: number[] }
const N = ORDER.length;
const LOAD = N, RIVAL = N + 1;

export const freshSkills = (): Skills => ({
  // Somebody new fends off a good half. Measured with `tools/skills.ts`, a brighter guess was wrong for beginners.
  w: [...ORDER.map(() => 0.5), -0.35, -0.7],
  v: [...ORDER.map(() => 0.8), 0.08, 0.06],
  n: ORDER.map(() => 0),
});

const sig = (x: number): number => 1 / (1 + Math.exp(-x));
const scale = (rival: number): number => (rival - 1000) / 300;

export function defend(s: Skills, k: Kind, rival: number, load = 0.7): { p: number; sd: number } {
  const i = ORDER.indexOf(k);
  return { p: sig(s.w[i]! + s.w[LOAD]! * load + s.w[RIVAL]! * scale(rival)), sd: Math.sqrt(s.v[i]!) };
}

export function learn(s: Skills, k: Kind, rival: number, load: number, y: number): Skills {
  const i = ORDER.indexOf(k);
  const x: [number, number][] = [[i, 1], [LOAD, load], [RIVAL, scale(rival)]];
  const w = [...s.w], v = [...s.v], n = [...s.n];
  const p = sig(x.reduce((a, [j, f]) => a + w[j]! * f, 0));
  const g = p * (1 - p);
  const S = 1 + g * x.reduce((a, [j, f]) => a + f * f * v[j]!, 0);
  for (const [j, f] of x) {
    w[j] = w[j]! + (v[j]! * f * (y - p)) / S;
    v[j] = v[j]! - (v[j]! * v[j]! * f * f * g) / S;
  }
  n[i]!++;
  // People change: old knowledge fades a little, so the model can follow.
  v[i] = Math.min(0.8, v[i]! + 0.004);
  return { w, v, n };
}

export interface Wave { k: Kind; load: number; y: number; got: number; max: number }

/** Every opposing play that came to an end, and how much of it was fended off. */
export function waves(s: State): Wave[] {
  return s.plays.filter((p) => p.s === 1 && p.max > 0 && (p.live <= 0 || p.got > 0)).map((p) => ({
    k: p.k, got: p.got, max: p.max, y: 1 - p.got / p.max,
    load: s.plays.filter((o) => o !== p && o.s === 1 && o.max > 0 && Math.abs(o.t - p.t) < 5).length,
  }));
}
