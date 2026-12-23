// Measures the ladder in rating.ts. node tools/calibrate.ts [duels per pair]
import { boostOf, mindOf } from '../src/core/rating.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 100);
const L = process.argv[3] ? process.argv[3].split(',').map(Number) : [-4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18];
const rows = await many(L.slice(1).flatMap((l, i) => Array.from({ length: N }, (_, n) => ({ a: mindOf(L[i]!), b: mindOf(l), boost: boostOf(l) / boostOf(L[i]!), seed: n * 13 + i * 7000, tag: i }))));
let r = 0;
const out = [[L[0], 0]];
L.slice(1).forEach((l, i) => {
  const x = rows.filter((y) => y.tag === i);
  const w = 1 - x.reduce((a, y) => a + y.res, 0) / x.length;
  r += 400 * Math.log10(Math.min(0.98, Math.max(0.02, w)) / (1 - Math.min(0.98, Math.max(0.02, w))));
  out.push([l, Math.round(r)]);
  console.log(`${l} over ${L[i]}: ${(100 * w).toFixed(0)} %`);
});
const zero = out.find((x) => x[0] === 0)?.[1] ?? 0;
console.log(JSON.stringify(out.map(([l, v]) => [l, v! - zero + 500])));
