import { play, start, step } from './sim.ts';
import { ORDER, UNITS, type Kind } from './units.ts';

/** From close to the other edge to almost home: everywhere a defender may be sent against someone. */
export const DISTANCES = [88, 80, 70, 60, 50, 42, 34, 26];

/** Share of the points that get through when `k` alone is sent against `foe`, which has come to `at`. */
export function through(k: Kind, foe: Kind, at: number): number {
  const s = start([k], [foe]);
  s.puste = [10, 10];
  const p = play(s, 1, 0, 0)!;
  while (Math.min(...s.toys.map((o) => o.p)) > at) step(s, 0.05);
  s.puste = [10, 0];
  play(s, 0, 0, 0);
  while (p.live > 0 && s.t < 90) { s.puste = [0, 0]; step(s, 0.05); }
  return p.got / p.max;
}

/**
 * Who stops whom, played out instead of believed. `holds` = nothing gets through from any distance,
 * `fails` = at least half gets through from every distance. What lies between is said nowhere.
 * `tools/match.ts` prints it for units.ts, a test compares.
 */
export function match(k: Kind): { holds: Kind[]; fails: Kind[] } {
  const holds: Kind[] = [], fails: Kind[] = [];
  for (const foe of ORDER) {
    if (UNITS[foe].pts === 0) continue;
    const r = DISTANCES.map((d) => through(k, foe, d));
    if (r.every((x) => x === 0)) holds.push(foe);
    else if (r.every((x) => x >= 0.5)) fails.push(foe);
  }
  return { holds, fails };
}
