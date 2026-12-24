// What are animals in the pool and puste worth in points, 25 seconds and shortly before the end? node tools/edge.ts [duels] [level]
import { Pilot } from '../src/core/brain.ts';
import { swimming } from '../src/core/edge.ts';
import { mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { LENGTH, play, start, step } from '../src/core/sim.ts';
import { ORDER } from '../src/core/units.ts';
const N = Number(process.argv[2] ?? 200), L = Number(process.argv[3] ?? 4), LEFT = [25, 20, 15, 12, 9, 6, 3];
interface Row { b: number; p: number; y: number }
const free: Row[] = [], late = new Map<number, Row[]>(LEFT.map((x) => [x, []]));
for (let n = 0; n < N; n++) {
  const r = rng(n * 7 + 3), s = start(shuffle(r, ORDER).slice(0, 6), shuffle(r, ORDER).slice(0, 6)), a = new Pilot(0, mindOf(L), r, 1), b = new Pilot(1, mindOf(L), r, 1), seen: { t: number; b: number; p: number; lead: number }[] = [];
  while (!s.over && s.t < LENGTH) {
    step(s, 0.1); for (const q of [a, b]) { const m = q.tick(s); if (m) play(s, q.side, m.slot, m.lane); }
    if (s.t >= seen.length + 1) seen.push({ t: Math.round(s.t), b: swimming(s, 0) - swimming(s, 1), p: s.puste[0] - s.puste[1], lead: s.score[0] - s.score[1] });
  }
  for (let t = 12; t + 25 < 66; t += 6) free.push({ b: seen[t - 1]!.b, p: seen[t - 1]!.p, y: seen[t + 24]!.lead - seen[t - 1]!.lead });
  for (const x of LEFT) { const q = seen[LENGTH - x - 1]!; late.get(x)!.push({ b: q.b, p: q.p, y: s.score[0] - s.score[1] - q.lead }); }
}
function fit(rows: Row[], name: string): void {
  const S = (f: (x: Row) => number): number => rows.reduce((q, x) => q + f(x), 0), bb = S((x) => x.b * x.b), pp = S((x) => x.p * x.p), bp = S((x) => x.b * x.p), by = S((x) => x.b * x.y), py = S((x) => x.p * x.y), det = bb * pp - bp * bp;
  const u = (by * pp - py * bp) / det, v = (py * bb - by * bp) / det, left = S((x) => (x.y - u * x.b - v * x.p) ** 2);
  console.log(name.padEnd(28), `${rows.length} Lagen, Tier ${u.toFixed(2)} je Puste Preis, eine Puste ${v.toFixed(2)}, erklärt ${(100 * (1 - left / S((x) => x.y * x.y))).toFixed(0)} %`);
}
fit(free, 'die nächsten 25 Sekunden'); for (const x of LEFT) fit(late.get(x)!, `noch ${x} Sekunden`);
