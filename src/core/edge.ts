import { UNITS } from './units.ts';
import { LENGTH, type Side, type State } from './sim.ts';

/**
 * How well somebody really stands. Points alone say too little: what still swims and the puste that is left turn into
 * points later. An animal is worth its price, as far as it is still full of air. The two weights are measured:
 * `tools/edge.ts` plays on from thousands of positions and looks how many points they became.
 */
export const swimming = (s: State, side: Side): number => s.toys.reduce((sum, o) => {
  const u = UNITS[o.k];
  return o.s === side && o.hp > 0 ? sum + (u.cost / Math.max(1, u.count)) * Math.min(1, o.hp / u.hp) * (u.life ? Math.min(1, o.life / u.life) : 1) : sum;
}, 0);
export const SWIM = 0.5, PUSTE = 0.3, FADE = 25;
/** Shortly before the end hardly anything arrives any more. Measured as well: the worth sinks evenly over the last 25 seconds. In extra time the next point decides, there it is worth all again. */
export const fade = (t: number): number => (t < LENGTH ? Math.min(1, (LENGTH - t) / FADE) : 1);
/** The lead in points, with what is still in the pool and in the lungs. */
export interface Edge { points: number; pool: number; puste: number; all: number }
export function edge(s: State): Edge {
  const left = fade(s.t), points = s.score[0] - s.score[1], pool = left * SWIM * (swimming(s, 0) - swimming(s, 1)), puste = left * PUSTE * (s.puste[0] - s.puste[1]);
  return { points, pool, puste, all: points + pool + puste };
}
