// How much does each toy help its team? node tools/balance.ts [duels] [level]
import { mind } from '../src/core/brain.ts';
import { ORDER, UNITS, type Kind } from '../src/core/units.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 600), L = Number(process.argv[3] ?? 7);
const rows = await many(Array.from({ length: N }, (_, i) => ({ a: mind(L), b: mind(L), seed: i + 9000 })));
const stat = Object.fromEntries(ORDER.map((k) => [k, { n: 0, w: 0, plays: 0, got: 0, max: 0 }])) as Record<Kind, { n: number; w: number; plays: number; got: number; max: number }>;
for (const x of rows) {
  for (const side of [0, 1] as const) for (const k of x.teams[side]) { stat[k].n++; stat[k].w += side === 0 ? x.res : 1 - x.res; }
  for (const p of x.plays) { stat[p.k].plays++; stat[p.k].got += p.got; stat[p.k].max += p.max; }
}
const avg = (f: (x: (typeof rows)[number]) => number) => rows.reduce((a, x) => a + f(x), 0) / N;
console.log(`points per side ${avg((x) => (x.score[0] + x.score[1]) / 2).toFixed(1)}, margin ${avg((x) => Math.abs(x.score[0] - x.score[1])).toFixed(1)}, plays per side ${avg((x) => x.plays.length / 2).toFixed(0)}, overtime ${avg((x) => (x.t > 90.2 ? 100 : 0)).toFixed(0)} %, draws ${avg((x) => (x.res === 0.5 ? 100 : 0)).toFixed(0)} %`);
for (const k of ORDER) { const x = stat[k]; console.log(k.padEnd(13), `wins ${(100 * x.w / x.n).toFixed(1)}`.padEnd(11), `played ${(x.plays / x.n).toFixed(1)}`.padEnd(12), `through ${(100 * x.got / (x.max || 1)).toFixed(0)} %`.padEnd(14), `cost ${UNITS[k].cost}`); }
