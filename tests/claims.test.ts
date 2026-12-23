import { describe, expect, it } from 'vitest';
import { lesson, through } from '../src/core/lesson.ts';
import { match as table } from '../src/core/match.ts';
import { waves } from '../src/core/skills.ts';
import { clone } from '../src/core/sim.ts';
import { ORDER, UNITS } from '../src/core/units.ts';
import { tell } from '../src/ui/words.ts';
import { match } from './helpers.ts';

/** Nothing the game says about a duel may be wrong. */
describe('who stops whom', () => {
  for (const k of ORDER) it(k, () => { const { holds, fails } = UNITS[k]; expect({ holds, fails }).toEqual(table(k)); });
  it('ducks stop a shark for less puste, as the settings page says', () => {
    expect(UNITS.enten.holds).toContain('hai'); expect([UNITS.enten.cost, UNITS.hai.cost]).toEqual([3, 5]);
  });
});

describe('after the duel', () => {
  const games = Array.from({ length: 36 }, (_, n) => match(n + 100, 1 + (n % 8), 3 + (n % 7)));
  const lessons = games.map((g) => ({ g, l: lesson(g.book.list, g.s) }));

  it('names a play that really made these points, in the right lane', () => {
    for (const { g, l } of lessons) if (l) {
      const p = g.s.plays.find((x) => x.id === l.play)!;
      expect([p.k, p.l, p.got, p.s]).toEqual([l.k, l.lane, l.lost, 1]);
    }
    expect(lessons.filter((x) => x.l?.best).length).toBeGreaterThan(8);
  });
  it('the card it names was in hand, and would have done what it says', () => {
    for (const { l } of lessons) if (l?.best) {
      const slot = l.s.cards[0].slice(0, 4).indexOf(l.best.k);
      expect(slot).toBeGreaterThanOrEqual(0);
      const p = { id: l.play, l: l.lane }, none = through(l.s, p, null, 0);
      for (const more of [0.1, 0.5]) {
        let at = 0.6 + more; const c = clone(l.s); while (c.puste[0] + (at - 0.1) * 0.46 * (c.t > 60 ? 2 : 1) < UNITS[l.best.k].cost) at += 0.1;
        const got = through(l.s, p, slot, at);
        if (l.best.all) expect(got, tell(l)).toBe(0); else expect(none - got, tell(l)).toBeGreaterThanOrEqual(1);
      }
    }
  });
  it('blames missing puste only when no card was affordable and more would have helped', () => {
    for (const { l } of lessons) if (l && !l.best) {
      expect(l.s.cards[0].slice(0, 4).every((k) => UNITS[k].cost > l.puste)).toBe(true);
      expect([0, 1, 2, 3].some((slot) => through(l.s, { id: l.play, l: l.lane }, slot, 0.6, 10) === 0)).toBe(true);
    }
  });
  it('counts as fended off exactly what brought no point', () => {
    for (const { s } of games) {
      const w = waves(s), over = s.plays.filter((p) => p.s === 1 && p.max > 0 && (p.live <= 0 || p.got > 0));
      expect(w.length).toBe(over.length);
      expect(w.filter((x) => x.y >= 0.99).length).toBe(over.filter((p) => p.got === 0).length);
    }
  });
});
