// Lets a made-up player climb: does the choice of rivals keep up? node tools/career.ts
import { Pilot, duel } from '../src/core/brain.ts';
import { finish, nextRival, teamWith } from '../src/core/director.ts';
import { boostOf, mindOf, ratingOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { fresh } from '../src/core/save.ts';
import { result, start } from '../src/core/sim.ts';
import { waves } from '../src/core/skills.ts';
const from = Number(process.argv[2] ?? 1), to = Number(process.argv[3] ?? 7), N = Number(process.argv[4] ?? 60);
let s = fresh();
const r = rng(4 + from);
let wins = 0, waveY = 0, waveN = 0, margin = 0; const line: string[] = [];
for (let n = 0; n < N; n++) {
  const real = from + ((to - from) * n) / N;
  const rival = nextRival(s, r);
  const { team } = teamWith(s, rival.fresh);
  const st = start(shuffle(r, team), rival.team, boostOf(rival.level), rival.finds);
  duel(st, new Pilot(0, mindOf(real), r), new Pilot(1, mindOf(rival.level, rival.style), r));
  const w = waves(st);
  const o = { res: result(st), score: st.score, waves: w, samples: [] };
  const f = finish(s, rival, o, new Date(2027, 0, 1 + (n >> 2)), r);
  s = f.save;
  if (n >= 10) { wins += o.res; for (const x of w) { waveY += x.y; waveN++; } margin += Math.abs(st.score[0] - st.score[1]); }
  if (n % 6 === 5) line.push(`${s.rating.r.toFixed(0)}/${ratingOf(real).toFixed(0)}`);
}
console.log(`level ${from} to ${to}: rating/real ${line.join(' ')} | wins ${(100 * wins / (N - 10)).toFixed(0)} %, fended off ${(100 * waveY / waveN).toFixed(0)} %, margin ${(margin / (N - 10)).toFixed(1)}, toys ${s.unlocked}, finds ${Object.values(s.finds).flat().length}`);
