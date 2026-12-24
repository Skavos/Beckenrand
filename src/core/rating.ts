import { mind, type Mind, type Style } from './brain.ts';

/**
 * One scale for everyone. The strengths of the computer players were measured against each other
 * (`tools/calibrate.ts`), so the number means the same today and in a year: it only rises when the player gets better.
 */
export interface Rating { r: number; /** How unsure it still is. */ sd: number }

/** Strength from -4 to 18 and its rating. Below 0 it gets less puste, above 10 it gets more. */
export const LADDER: [level: number, rating: number][] = [[-4, 150], [-2, 350], [0, 500], [2, 570], [4, 680], [6, 830], [8, 1100], [10, 1290], [12, 1480], [14, 1730], [16, 1890], [18, 2070]];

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
/** Nothing is known about somebody new, so the first guess is a wide one. */
/** Below this the strength counts as known: no more "etwa", and the next badge may be suggested. */
export const SURE = 110;
/** Above this it is little more than a guess: one duel moves it by hundreds, so no number is shown yet. */
export const GUESS = 180;
export const FRESH: Rating = { r: 480, sd: 330 };
/** People get better, so it never becomes too sure of itself. */
const FLOOR = 70;
/** Away for a while, nobody knows how much is left. A week makes it a little less sure, a month a lot. */
export const rested = (me: Rating, days: number): Rating => ({ r: me.r, sd: Math.min(FRESH.sd, Math.sqrt(me.sd ** 2 + 700 * Math.max(0, days - 1))) });
/** Points ahead per point of strength, and how much luck spreads that. Measured over thousands of duels with `tools/calibrate.ts`. */
export const LEAD = 0.0139, SPREAD = 4.9;

/** Chance to win against someone rated `o`. */
export const chance = (r: number, o: number): number => 1 / (1 + Math.exp(-Q * (r - o)));
/** The opponent that is beaten with chance `p`. */
export const rivalFor = (r: number, p: number): number => r - Math.log(p / (1 - p)) / Q;

/**
 * Bayesian update from the lead at the end, not only from who won: 10 to 0 says far more than 5 to 4.
 * With wins alone somebody good would crush opponents for a dozen duels before one fits (`tools/entry.ts`).
 */
export function rate(me: Rating, o: number, lead: number): Rating {
  const surprise = lead - LEAD * (me.r - o);
  const v = 1 / (1 / me.sd ** 2 + (LEAD / SPREAD) ** 2);
  return { r: Math.max(100, me.r + ((v * LEAD) / SPREAD ** 2) * surprise), sd: Math.max(FLOOR, Math.sqrt(v)) };
}
