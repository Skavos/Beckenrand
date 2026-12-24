import { describe, expect, it } from 'vitest';
import { CALM, Pilot, type Style } from '../src/core/brain.ts';
import { finish, nextRival, teamWith } from '../src/core/director.ts';
import { boostOf, mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { fresh, type Save } from '../src/core/save.ts';
import { ShadowPilot, Watcher } from '../src/core/shadow.ts';
import { play, result, start, step } from '../src/core/sim.ts';
import { defend, waves } from '../src/core/skills.ts';
import type { Kind } from '../src/core/units.ts';

/** Somebody made up plays for a while, exactly through the same doors as the app. */
function career(level: number, style: Style, rounds: number, from: Partial<Save> = {}, seed = 1): Save {
  let s: Save = { ...fresh(), unlocked: 16, ...from };
  const r = rng(seed);
  for (let n = 0; n < rounds; n++) {
    const v = nextRival(s, r), st = start(shuffle(r, teamWith(s, v.fresh).team), v.team, boostOf(v.level), v.finds);
    const me = new Pilot(0, mindOf(level, style), r), foe = new Pilot(1, mindOf(v.level, v.style), r), eye = new Watcher(0);
    while (!st.over) { step(st, 0.1); eye.tick(st); const a = me.tick(st); if (a) { eye.played(a); play(st, 0, a.slot, a.lane); } const b = foe.tick(st); if (b) play(st, 1, b.slot, b.lane); }
    s = finish(s, v, { res: result(st), score: st.score, waves: waves(st), samples: eye.samples }, new Date(2027, 0, 1 + (n >> 2)), r).save;
  }
  return s;
}
const team: Kind[] = ['enten', 'schwertfisch', 'qualle', 'hai', 'schildkroete', 'kugelfisch'];

describe('the shadow', () => {
  it('takes over what somebody likes to play', () => {
    const share = (love: Kind[]): number => {
      const w = career(6, { ...CALM, love }, 10, { team }).shadow.w; let small = 0, all = 0;
      for (let n = 0; n < 10; n++) {
        const r = rng(n + 40), s = start(shuffle(r, team), shuffle(r, team)), a = new ShadowPilot(0, w, r), b = new Pilot(1, mindOf(6), r);
        while (!s.over) { step(s, 0.1); const m = a.tick(s); if (m) { all++; small += +['enten', 'schwertfisch', 'qualle'].includes(s.cards[0][m.slot]!); play(s, 0, m.slot, m.lane); } const q = b.tick(s); if (q) play(s, 1, q.slot, q.lane); }
      }
      return small / all;
    };
    expect(share(['enten', 'schwertfisch', 'qualle'])).toBeGreaterThan(share(['hai', 'schildkroete', 'kugelfisch']) + 0.08);
  }, 60000);
});

describe('"7 von 10"', () => {
  it.each([3, 6])('comes true for a player of strength %i', (level) => {
    let said = 0, real = 0, n = 0;
    // Two people of this strength, one alone may have a lucky day.
    for (const who of [1, 2]) { const s = career(level, CALM, 35, {}, who); for (let g = 0; g < 20; g++) {
      const r = rng(g + who * 900), v = nextRival(s, r), st = start(shuffle(r, s.team), v.team, boostOf(v.level));
      const me = new Pilot(0, mindOf(level), r), foe = new Pilot(1, mindOf(v.level, v.style), r);
      while (!st.over) { step(st, 0.1); const a = me.tick(st); if (a) play(st, 0, a.slot, a.lane); const b = foe.tick(st); if (b) play(st, 1, b.slot, b.lane); }
      for (const w of waves(st)) { said += defend(s.skills, w.k, v.rating, w.load).p; real += w.y; n++; }
    } }
    expect(Math.abs(said - real) / n).toBeLessThan(0.08);
  }, 60000);
});
