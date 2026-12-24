// Measures the ladder and the lead per strength in rating.ts. node tools/calibrate.ts [duels per pair]
import { boostOf, mindOf } from '../src/core/rating.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 160);
const L = [-4, -2, 0, 2, 4, 6, 8, 10, 12, 14, 16, 18];
// Neighbours and the one after: a chain of neighbours alone would add up every error.
const pairs = L.flatMap((_, i) => [1, 2].filter((d) => i + d < L.length).map((d) => [i, i + d] as const));
const rows = await many(pairs.flatMap(([a, b], tag) => Array.from({ length: N }, (_, n) => ({ a: mindOf(L[a]!), b: mindOf(L[b]!), boost: boostOf(L[b]!) / boostOf(L[a]!), seed: n * 13 + tag * 7000, tag }))));
const wins = pairs.map((_, t) => { const x = rows.filter((y) => y.tag === t); return Math.min(0.985, Math.max(0.015, 1 - x.reduce((a, y) => a + y.res, 0) / x.length)); });
// Most likely strengths for all pairs together (Bradley and Terry), found step by step.
const r = L.map((_, i) => i * 100), Q = Math.LN10 / 400;
for (let step = 0; step < 20000; step++) pairs.forEach(([a, b], t) => { const p = 1 / (1 + Math.exp(-Q * (r[b]! - r[a]!))), g = 40 * (wins[t]! - p); r[b]! += g; r[a]! -= g; });
const zero = r[L.indexOf(0)]!;
console.log(JSON.stringify(L.map((l, i) => [l, Math.round((r[i]! - zero + 500) / 10) * 10])));
pairs.forEach(([a, b], t) => console.log(`${L[b]} over ${L[a]}: ${(100 * wins[t]!).toFixed(0)} %, fits ${(100 / (1 + Math.exp(-Q * (r[b]! - r[a]!)))).toFixed(0)} %`));
// Lead at the end against the difference in strength, and how far single duels lie from that.
const pts = rows.map((x) => { const [a, b] = pairs[x.tag]!; return [r[b]! - r[a]!, x.score[1] - x.score[0]] as const; });
const lead = pts.reduce((s, [d, g]) => s + d * g, 0) / pts.reduce((s, [d]) => s + d * d, 0);
console.log(`lead per point of strength ${lead.toFixed(4)}, spread ${Math.sqrt(pts.reduce((s, [d, g]) => s + (g - lead * d) ** 2, 0) / pts.length).toFixed(1)}`);
