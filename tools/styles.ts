// How strong is each character compared with a plain player of the same level? node tools/styles.ts [duels] [level]
import { PERSONAS } from '../src/core/director.ts';
import { mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { ORDER } from '../src/core/units.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 100), L = Number(process.argv[3] ?? 6);
const rows = await many(PERSONAS.flatMap((p, tag) => Array.from({ length: N }, (_, n) => {
  const r = rng(n * 5 + tag * 999);
  const love = p.style.love ?? shuffle(r, ORDER).slice(0, 2);
  const team = [...new Set([...love, ...shuffle(r, ORDER)])].slice(0, 6);
  return { a: mindOf(L), b: mindOf(L, { ...p.style, love }), teams: [shuffle(r, ORDER).slice(0, 6), team] as [typeof team, typeof team], seed: n * 13 + tag, tag };
})));
PERSONAS.forEach((p, i) => { const x = rows.filter((y) => y.tag === i); const w = 1 - x.reduce((a, y) => a + y.res, 0) / x.length; console.log(p.face.padEnd(18), `${(100 * w).toFixed(0)} %`, `rating ${Math.round(400 * Math.log10(w / (1 - w)))}`); });
