import { beforeAll, describe, expect, it } from 'vitest';
import { match as table } from '../src/core/match.ts';
import { mindOf } from '../src/core/rating.ts';
import { FOLLOW, follow, review, same, scoreAt, type Review, type Verdict } from '../src/core/review.ts';
import { HAND, canPlay, play, start, step, type State } from '../src/core/sim.ts';
import { waves } from '../src/core/skills.ts';
import { ORDER, PREY, SPIKES, UNITS, type Kind } from '../src/core/units.ts';
import { SCALE } from '../src/ui/toys.ts';
import { tell, whom } from '../src/ui/words.ts';
import { match } from './helpers.ts';

/** Nothing the game says about a duel may be wrong. */
describe('who stops whom', () => {
  for (const k of ORDER) it(k, () => { const { holds, fails } = UNITS[k]; expect({ holds, fails }).toEqual(table(k)); });
  it('ducks stop a shark for less puste, as the settings page says', () => {
    expect(UNITS.enten.holds).toContain('hai'); expect([UNITS.enten.cost, UNITS.hai.cost]).toEqual([3, 5]);
  });
});

describe('nobody has to learn it by heart', () => {
  /** Puts both into one lane and returns what is left after they met. */
  const meet = (a: Kind, b: Kind): State => {
    const s = start([a], [b]); s.puste = [10, 10]; play(s, 1, 0, 0); play(s, 0, 0, 0);
    for (let i = 0; i < 700 && !s.over && s.toys.some((o) => o.s === 1) && s.score[1] === 0; i++) step(s, 0.05);
    return s;
  };
  it('one touch is enough where everybody expects it', () => {
    for (const [k, list] of Object.entries(PREY) as [Kind, Kind[]][]) for (const x of list) if (UNITS[x].pts) {
      const s = start([k], [x]); s.puste = [10, 10]; play(s, 1, 0, 0); play(s, 0, 0, 0);
      for (const o of s.toys) o.jump = 0; // The frog dodges the first one, this is about the second.
      const blow = new Set<number>();
      for (let i = 0; i < 700 && s.toys.some((o) => o.s === 1) && !s.over; i++) { const ev: Parameters<typeof step>[2] = []; step(s, 0.05, ev); for (const e of ev!) if (e.e === 'hit' && e.from.s === 0) { expect(e.to.hp, `${k} on ${x}`).toBeLessThanOrEqual(0); blow.add(e.to.id); } }
      expect(blow.size, `${k} never touched ${x}`).toBeGreaterThan(0);
    }
  });
  it('the sword bursts the puffer, and the text says so', () => {
    expect(UNITS.schwertfisch.holds).toContain('kugelfisch'); expect(UNITS.kugelfisch.holds).not.toContain('schwertfisch');
    expect(meet('schwertfisch', 'kugelfisch').score[1]).toBe(0);
    for (const x of ['Kugelfisch', 'Luftmatratze']) expect(UNITS.schwertfisch.note).toContain(x);
    for (const [k, list] of Object.entries(PREY) as [Kind, Kind[]][]) for (const x of list) expect(UNITS[k].note.toLowerCase(), `${k} does not mention ${x}`).toContain(UNITS[x].name.toLowerCase().replace(/e$/, ''));
  });
  it('whoever bites the puffer from close by gets pricked', () => {
    const s = start(['hai'], ['kugelfisch']); s.puste = [10, 10]; play(s, 1, 0, 0); play(s, 0, 0, 0); let got = 0;
    while (!s.over && !got) { const ev: Parameters<typeof step>[2] = []; step(s, 0.05, ev); for (const e of ev!) if (e.e === 'hit' && e.to.k === 'hai' && e.dmg === SPIKES) got++; }
    expect(got).toBe(1);
  });
  it('the dearer animal stops the cheaper one, but for a few that say so themselves', () => {
    // Dolphin and frog get around everybody, air bed and wave do not fight.
    const fight = ORDER.filter((k) => !['delfin', 'frosch', 'luftmatratze', 'welle'].includes(k)), wins: string[] = [], gaps: string[] = [];
    for (const a of fight) for (const b of fight) if (UNITS[a].cost < UNITS[b].cost) { if (UNITS[a].holds.includes(b)) { wins.push(`${a} ${b}`); expect(UNITS[a].note, `${a} hides that it stops ${b}`).toContain(UNITS[b].name); } if (!UNITS[b].holds.includes(a)) gaps.push(`${a} ${b}`); }
    expect(wins).toEqual(['enten hai', 'enten flamingo', 'schwertfisch kugelfisch', 'qualle enten']);
    expect(gaps.sort()).toEqual([...wins].sort());
  });
  it('the bigger, the dearer: among single animals a higher price always means a bigger body', () => {
    const one = ORDER.filter((k) => UNITS[k].count === 1 && UNITS[k].speed > 0);
    for (const a of one) for (const b of one) if (UNITS[a].cost > UNITS[b].cost) expect(SCALE[a], `${a} costs more than ${b}`).toBeGreaterThan(SCALE[b] * 1.05);
  });
});

describe('after the duel', () => {
  const LEVEL = 4, foe = mindOf(6);
  let games: ReturnType<typeof match>[]; let told: { g: ReturnType<typeof match>; r: Review }[];
  beforeAll(() => {
    games = Array.from({ length: 5 }, (_, n) => match(n + 100, LEVEL, 6));
    told = games.map((g) => { const it = review(g.diary.list, LEVEL, foe); let x = it.next(); while (!x.done) x = it.next(); return { g, r: x.value }; });
  }, 120_000);
  const all = (): Verdict[] => told.flatMap((x) => [x.r.better, x.r.good].filter((v): v is Verdict => v !== null));

  it('has something to say about most duels', () => { expect(told.filter((x) => x.r.better || x.r.good).length).toBeGreaterThanOrEqual(3); });
  it('speaks of a decision that was made, and of one that was possible right then', () => {
    for (const v of all()) {
      const own = games.some((g) => g.diary.list.some((d) => d.s === v.s && same(d.did, v.did)));
      expect(own).toBe(true); expect(same(v.did, v.other)).toBe(false);
      for (const [m, k] of [[v.did, v.didKind], [v.other, v.otherKind]] as const) if (m.slot >= 0) { expect(m.slot).toBeLessThan(HAND); expect(canPlay(v.s, 0, m.slot)).toBe(true); expect(k).toBe(v.s.cards[0][m.slot]); } else expect(k).toBeNull();
      if (v.let) expect(v.s.toys.some((o) => o.s === 1 && o.k === v.let!.k && o.l === v.let!.lane)).toBe(true);
    }
  });
  it('fresh tries find the same side ahead, for the most part by as much as it said', () => {
    const me = mindOf(LEVEL); let said = 0, real = 0;
    for (const v of all()) {
      const [up, low] = v.kind === 'better' ? [v.other, v.did] : [v.did, v.other];
      let d = 0; for (let i = 0; i < 24; i++) d += follow(v.s, up, me, foe, 5000 + i) - follow(v.s, low, me, foe, 5000 + i);
      expect(d / 24, tell(v)).toBeGreaterThan(0.5); said += v.gain; real += d / 24;
    }
    expect(real / said).toBeGreaterThan(0.7); expect(real / said).toBeLessThan(1.3);
  });
  it('says exactly that: animals, lanes, points and puste', () => {
    for (const v of all()) {
      const t = tell(v);
      for (const [m, k] of [[v.did, v.didKind], [v.other, v.otherKind]] as const) if (k) { expect(t).toContain(UNITS[k].name); expect(t).toContain(`Bahn ${m.lane + 1}`); }
      expect(t).toContain(String(Math.max(1, Math.round(v.gain)))); expect(t).toContain('im Schnitt');
      if (/hattest danach/.test(t)) expect(t).toContain(`der Gegner ${v.puste[1]}`);
      expect(v.span).toBeLessThanOrEqual(FOLLOW);
    }
    expect(whom('hai')).toBe('den Hai'); expect(whom('krake')).toBe('die Krake');
  });
  it('the course of the duel ends with the result', () => {
    for (const g of games) { expect(scoreAt(g.diary.course, 999)).toEqual(g.s.score); expect(scoreAt(g.diary.course, 0)).toEqual([0, 0]); const c = g.diary.course; for (let i = 1; i < c.length; i++) expect(c[i]!.score[0] + c[i]!.score[1]).toBeGreaterThan(c[i - 1]!.score[0] + c[i - 1]!.score[1]); }
  });
  it('counts as fended off exactly what brought no point', () => {
    for (const { s } of [...games, ...Array.from({ length: 12 }, (_, n) => match(n + 300, 1 + (n % 8), 3 + (n % 7)))]) {
      const w = waves(s), over = s.plays.filter((p) => p.s === 1 && p.max > 0 && (p.live <= 0 || p.got > 0));
      expect(w.length).toBe(over.length);
      expect(w.filter((x) => x.y >= 0.99).length).toBe(over.filter((p) => p.got === 0).length);
    }
  });
});
