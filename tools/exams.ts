// How strong is each exam with its fixed team on the scale of rating.ts? node tools/exams.ts [duels each] [only this id]
// The result belongs into EXAMS in director.ts, otherwise "machbar" is not true.
import { EXAMS } from '../src/core/director.ts';
import { LEAD, boostOf, mindOf, ratingOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { ORDER } from '../src/core/units.ts';
import { many } from './many.ts';

const only = EXAMS.filter((e) => !process.argv[3] || e.id === process.argv[3]);
const N = Number(process.argv[2] ?? 110);
// Somebody of about the same strength, with any team. Above 10 only more puste helps, so 10 is as good as it gets.
const other = (rating: number): number => [2, 3, 5, 6, 7, 8, 9, 10].reduce((a, l) => (Math.abs(ratingOf(l) - rating) < Math.abs(ratingOf(a) - rating) ? l : a), 2);
const rows = await many(only.flatMap((e, tag) => Array.from({ length: N }, (_, n) => {
  const r = rng(n * 3 + tag * 777);
  return { a: mindOf(other(e.rating)), b: mindOf(e.level), boost: boostOf(e.level), teams: [shuffle(r, ORDER).slice(0, 6), shuffle(r, e.team)] as [typeof ORDER, typeof ORDER], seed: n * 11 + tag, tag };
})));
only.forEach((e, i) => {
  const x = rows.filter((y) => y.tag === i), w = 1 - x.reduce((a, y) => a + y.res, 0) / x.length, o = other(e.rating);
  const wins = 400 * Math.log10(w / (1 - w)), points = x.reduce((a, y) => a + y.score[1] - y.score[0], 0) / x.length / LEAD;
  console.log(`${e.name.padEnd(16)} wins ${(100 * w).toFixed(0)} % against level ${o}: by wins ${Math.round(ratingOf(o) + wins)}, by points ${Math.round(ratingOf(o) + points)}, so ${Math.round((2 * ratingOf(o) + wins + points) / 10) * 5}, noted ${e.rating}`);
});
