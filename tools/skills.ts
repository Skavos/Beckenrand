// Does "7 von 10" come true? The model of what the player fends off, checked before every duel it has not seen yet.
// node tools/skills.ts [level] [people]
import { Pilot } from '../src/core/brain.ts';
import { finish, nextRival, teamWith } from '../src/core/director.ts';
import { boostOf, mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { fresh, type Save } from '../src/core/save.ts';
import { play, result, start, step } from '../src/core/sim.ts';
import { defend, waves } from '../src/core/skills.ts';
import type { Kind } from '../src/core/units.ts';

const level = Number(process.argv[2] ?? 4), people = Number(process.argv[3] ?? 3), DUELS = 75;
const rows: { n: number; said: number; real: number; k: Kind }[] = [];
for (let who = 1; who <= people; who++) {
  const r = rng(who);
  let s: Save = { ...fresh(), unlocked: 16 };
  for (let n = 0; n < DUELS; n++) {
    const v = nextRival(s, r), st = start(shuffle(r, teamWith(s, v.fresh).team), v.team, boostOf(v.level), v.finds);
    const me = new Pilot(0, mindOf(level), r), foe = new Pilot(1, mindOf(v.level, v.style), r);
    while (!st.over) { step(st, 0.1); const a = me.tick(st); if (a) play(st, 0, a.slot, a.lane); const b = foe.tick(st); if (b) play(st, 1, b.slot, b.lane); }
    const w = waves(st);
    for (const x of w) rows.push({ n, said: defend(s.skills, x.k, v.rating, x.load).p, real: x.y, k: x.k });
    s = finish(s, v, { res: result(st), score: st.score, waves: w, samples: [] }, new Date(2027, 0, 1 + (n >> 2)), r).save;
  }
}
const mean = (x: number[]): string => (100 * x.reduce((a, b) => a + b, 0) / Math.max(1, x.length)).toFixed(0);
const both = (x: typeof rows): string => `said ${mean(x.map((q) => q.said))} %, real ${mean(x.map((q) => q.real))} %`;
console.log(`strength ${level}, ${people} people`);
for (const [a, b] of [[0, 5], [5, 15], [15, 45], [45, DUELS]] as const) console.log(`  duels ${a + 1} to ${b}: ${both(rows.filter((q) => q.n >= a && q.n < b))}`);
const late = rows.filter((q) => q.n >= 15);
for (const k of new Set(late.map((q) => q.k))) console.log(`  ${k.padEnd(13)} ${both(late.filter((q) => q.k === k))}`);
