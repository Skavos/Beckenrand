import { mind, type Mind, type Style } from './brain.ts';

/**
 * One scale for everyone. The strengths of the computer players were measured against each other
 * (`tools/calibrate.ts`), so the number means the same today and in a year: it only rises when the player gets better.
 */
export interface Rating { r: number; /** How unsure it still is. */ sd: number }

/** Strength from -4 to 18 and its rating. Below 0 it gets less puste, above 10 it gets more. */
export const LADDER: [level: number, rating: number][] = [[-4, 200], [-2, 360], [0, 500], [2, 550], [4, 600], [6, 810], [8, 1040], [10, 1280], [14, 1620], [18, 1850]];

const between = (x: number, from: 0 | 1, to: 0 | 1): number => {
  const l = LADDER;
  let i = 1;
  while (i < l.length - 1 && x > l[i]![from]) i++;
  const a = l[i - 1]!, b = l[i]!;
  const v = a[to] + ((x - a[from]) / (b[from] - a[from])) * (b[to] - a[to]);
  return Math.max(l[0]![to], Math.min(l[l.length - 1]![to], v));
};
export const ratingOf = (level: number): number => between(level, 0, 1);
export const levelOf = (rating: number): number => between(rating, 1, 0);

/** Puste relative to the player. Only outside the range that thinking alone can cover, and the app says so. */
export const boostOf = (level: number): number => (level < 0 ? 1 + level * 0.07 : level > 10 ? 1 + (level - 10) * 0.08 : 1);
export const mindOf = (level: number, style?: Style): Mind => mind(level, style);

const Q = Math.LN10 / 400;
export const FRESH: Rating = { r: 480, sd: 220 };
const FLOOR = 58;

/** Chance to win against someone rated `o`. */
export const chance = (r: number, o: number): number => 1 / (1 + Math.exp(-Q * (r - o)));
/** The opponent that is beaten with chance `p`. */
export const rivalFor = (r: number, p: number): number => r - Math.log(p / (1 - p)) / Q;

/** Bayesian update: early duels move it a lot, later ones a little. */
export function rate(me: Rating, o: number, res: number): Rating {
  const p = chance(me.r, o);
  const v = 1 / (1 / me.sd ** 2 + Q * Q * p * (1 - p));
  return { r: Math.max(100, me.r + v * Q * (res - p)), sd: Math.max(FLOOR, Math.sqrt(v)) };
}
