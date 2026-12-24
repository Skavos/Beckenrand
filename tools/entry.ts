// How fast does the game find the right opponent for somebody new? node tools/entry.ts [people per strength]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Pilot, duel } from '../src/core/brain.ts';
import { finish, nextRival, teamWith } from '../src/core/director.ts';
import { boostOf, mindOf, ratingOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { fresh } from '../src/core/save.ts';
import { result, start } from '../src/core/sim.ts';
import { waves } from '../src/core/skills.ts';
type Row = { real: number; res: number[]; gap: number[]; off: number[]; foe: number[] };
const DUELS = 14;
function life(real: number, seed: number): Row {
  let s = fresh(); const r = rng(seed * 131 + real * 7), row: Row = { real, res: [], gap: [], off: [], foe: [] };
  for (let n = 0; n < DUELS; n++) {
    const v = nextRival(s, r), st = start(shuffle(r, teamWith(s, v.fresh).team), v.team, boostOf(v.level), v.finds);
    duel(st, new Pilot(0, mindOf(real), r), new Pilot(1, mindOf(v.level, v.style), r, n ? 1.4 : 5));
    s = finish(s, v, { res: result(st), score: st.score, waves: waves(st), samples: [] }, new Date(2027, 0, 1 + (n >> 2)), r).save;
    row.res.push(result(st)); row.gap.push(st.score[0] - st.score[1]); row.off.push(s.rating.r - ratingOf(real)); row.foe.push(v.rating - ratingOf(real));
  }
  return row;
}
if (!isMainThread) parentPort!.postMessage((workerData as [number, number][]).map((j) => life(...j)));
else {
  const N = Number(process.argv[2] ?? 24), LEVELS = [1, 4, 6, 8, 10], jobs = LEVELS.flatMap((l) => Array.from({ length: N }, (_, i) => [l, i + 1] as [number, number])), W = availableParallelism();
  const rows = (await Promise.all(Array.from({ length: W }, (_, k) => new Promise<Row[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % W === k) }); w.once('message', ok); w.once('error', no); })))).flat();
  const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  for (const l of LEVELS) {
    const x = rows.filter((r) => r.real === l), col = (k: 'res' | 'gap' | 'off' | 'foe', n: number): number => mean(x.map((r) => r[k][n]!));
    const line = (k: 'res' | 'gap' | 'off' | 'foe', f: (v: number) => string): string => Array.from({ length: DUELS }, (_, n) => f(col(k, n)).padStart(5)).join('');
    console.log(`\nreally ${l} (strength ${Math.round(ratingOf(l))})\n  wins %        ${line('res', (v) => (100 * v).toFixed(0))}\n  points ahead  ${line('gap', (v) => v.toFixed(1))}\n  estimate off  ${line('off', (v) => v.toFixed(0))}\n  opponent off  ${line('foe', (v) => v.toFixed(0))}\n  eight or more ahead in one duel: ${(100 * mean(x.flatMap((r) => r.gap.slice(2).map((g) => +(Math.abs(g) >= 8))))).toFixed(0)} % after the second`);
  }
}
