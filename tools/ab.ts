// Compares minds against the standard one. node tools/ab.ts [duels] [level] thrift=1.3 reply=0,ahead=9 ...
import { mind } from '../src/core/brain.ts';
import { many } from './many.ts';
const N = Number(process.argv[2]), L = Number(process.argv[3]);
const tries = process.argv.slice(4).map((x) => Object.fromEntries(x.split(',').map((p) => [p.split('=')[0]!, Number(p.split('=')[1])])));
const rows = await many(tries.flatMap((t, tag) => Array.from({ length: N }, (_, i) => {
  const a = { ...mind(L), ...t }, b = mind(L);
  return i % 2 ? { a: b, b: a, seed: i >> 1, tag: tag * 2 + 1 } : { a, b, seed: i >> 1, tag: tag * 2 };
})));
tries.forEach((t, i) => console.log(JSON.stringify(t), (100 * rows.reduce((s, x) => s + (x.tag >> 1 === i ? (x.tag % 2 ? 1 - x.res : x.res) : 0), 0) / N).toFixed(1), `% ±${(100 / Math.sqrt(N)).toFixed(0)}`));
