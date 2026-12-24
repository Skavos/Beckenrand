// How strong is each character compared with a plain player of the same level? node tools/styles.ts [duels] [level] [only this face]
import { PERSONAS } from '../src/core/director.ts';
import { LEAD, mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { ORDER } from '../src/core/units.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 100), L = Number(process.argv[3] ?? 6);
const WHO = PERSONAS.filter((p) => !process.argv[4] || p.face === process.argv[4]);
const rows = await many(WHO.flatMap((p, tag) => Array.from({ length: N }, (_, n) => {
  const r = rng(n * 5 + tag * 999);
  const love = p.style.love ?? shuffle(r, ORDER).slice(0, 2);
  const team = [...new Set([...love, ...shuffle(r, ORDER)])].slice(0, 6);
  return { a: mindOf(L), b: mindOf(L, { ...p.style, love }), teams: [shuffle(r, ORDER).slice(0, 6), team] as [typeof team, typeof team], seed: n * 13 + tag, tag };
})));
// Two ways to read the same duels, by wins and by points. The rating uses the points, so both should agree roughly.
WHO.forEach((p, i) => {
  const x = rows.filter((y) => y.tag === i), w = 1 - x.reduce((a, y) => a + y.res, 0) / x.length;
  const wins = 400 * Math.log10(w / (1 - w)), points = x.reduce((a, y) => a + y.score[1] - y.score[0], 0) / x.length / LEAD;
  console.log(p.face.padEnd(18), `${(100 * w).toFixed(0)} %`, `by wins ${Math.round(wins)}, by points ${Math.round(points)}, so ${Math.round((wins + points) / 10) * 5}`);
});
