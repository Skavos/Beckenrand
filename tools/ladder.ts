// Win rate of each strength against the one below. node tools/ladder.ts [duels per pair]
import { mind } from '../src/core/brain.ts';
import { many } from './many.ts';
const N = Number(process.argv[2] ?? 200);
const levels = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const rows = await many(levels.slice(1).flatMap((l, i) => Array.from({ length: N }, (_, n) => (n % 2 ? { a: mind(l - 1), b: mind(l), seed: n * 31 + i, tag: i * 2 + 1 } : { a: mind(l), b: mind(l - 1), seed: n * 31 + i, tag: i * 2 }))));
let elo = 0;
levels.slice(1).forEach((l, i) => {
  const mine = rows.filter((x) => x.tag >> 1 === i);
  const w = mine.reduce((s, x) => s + (x.tag % 2 ? 1 - x.res : x.res), 0) / N;
  elo += 400 * Math.log10(Math.max(0.01, w) / Math.max(0.01, 1 - w));
  console.log(`${l} over ${l - 1}: ${(100 * w).toFixed(0)} %  total +${elo.toFixed(0)}`);
});
