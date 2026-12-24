import { beforeAll, describe, expect, it } from 'vitest';
import { Pilot, WAIT } from '../src/core/brain.ts';
import { edge, fade, swimming } from '../src/core/edge.ts';
import { mindOf } from '../src/core/rating.ts';
import { compare, type Stood } from '../src/core/review.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { LENGTH, play, start, step, type State } from '../src/core/sim.ts';
import { ORDER, UNITS } from '../src/core/units.ts';
import { compared } from '../src/ui/words.ts';
import { match } from './helpers.ts';

const flip = (s: State): State => ({ ...s, score: [s.score[1], s.score[0]], puste: [s.puste[1], s.puste[0]], toys: s.toys.map((o) => ({ ...o, s: (1 - o.s) as 0 | 1 })) });
describe('Vorteil', () => {
  it('ein Tier zählt mit seinem Preis, mit halbem Leben halb, vier Enten zusammen so viel wie die Karte', () => {
    for (const k of ORDER.filter((x) => UNITS[x].count > 0)) {
      const s = start([k], ['hai']); s.puste = [10, 10]; play(s, 0, 0, 0); expect(swimming(s, 0), k).toBeCloseTo(UNITS[k].cost, 5); expect(swimming(s, 1)).toBe(0);
      for (const o of s.toys) o.hp /= 2; expect(swimming(s, 0), k).toBeCloseTo(UNITS[k].cost / 2, 5);
    }
  });
  it('von der anderen Seite ist er genau das Gegenteil', () => { for (let n = 0; n < 6; n++) { const { s } = match(n + 40, 3, 4); expect(edge(flip(s)).all).toBeCloseTo(-edge(s).all, 6); } });
  it('kurz vor Schluss zählen fast nur noch Punkte', () => { expect(fade(30)).toBe(1); expect(fade(LENGTH - 5)).toBeCloseTo(0.2); expect(fade(LENGTH - 0.01)).toBeLessThan(0.01); expect(fade(LENGTH + 3)).toBe(1); });
  let rows: { all: number; points: number; end: number }[];
  beforeAll(() => {
    rows = Array.from({ length: 70 }, (_, n) => {
      const r = rng(n * 17 + 1), s = start(shuffle(r, ORDER).slice(0, 6), shuffle(r, ORDER).slice(0, 6)), p = [new Pilot(0, mindOf(3), r, 1), new Pilot(1, mindOf(3), r, 1)], at: { all: number; points: number }[] = [];
      while (!s.over && s.t < LENGTH) { step(s, 0.1); for (const q of p) { const m = q.tick(s); if (m) play(s, q.side, m.slot, m.lane); } if (at.length < 4 && s.t >= 15 * (at.length + 1)) { const e = edge(s); at.push({ all: e.all, points: e.points }); } }
      return at.map((x) => ({ ...x, end: s.score[0] - s.score[1] }));
    }).flat();
  }, 120_000);
  it('sagt den Endstand besser voraus als die Punkte allein', () => { const off = (f: (x: typeof rows[0]) => number): number => rows.reduce((q, x) => q + (x.end - f(x)) ** 2, 0) / rows.length; expect(off((x) => x.all)).toBeLessThan(off((x) => x.points) * 0.9); });
});

describe('nach „Ab hier nochmal“', () => {
  const line = (v: number[]): Stood[] => v.map((all, i) => ({ t: 30 + i, all, points: all, pool: 0, puste: 0, swim: [0, 0], breath: [0, 0] })), flat = line(Array.from({ length: 26 }, () => 0));
  const say = (v: number[]): string => compared(compare(line(v), flat, 30, 25)!);
  it('steht da, ob es besser ging, auch wenn der Vorteil später verloren ging', () => {
    expect(say(flat.map((_, i) => Math.min(3, i / 3)))).toBe('Nach 25 Sekunden stehst du 3 Punkte besser da als im Duell.');
    expect(say(flat.map((_, i) => (i <= 9 ? i / 3 : Math.max(0, 3 - (i - 9) / 3))))).toBe('Nach 9 Sekunden standest du 3 Punkte besser da als im Duell. Danach ging das wieder verloren.');
    expect(say(flat.map(() => 0.2))).toBe('Diesmal stehst du am Ende etwa so gut da wie im Duell.');
    expect(say(flat.map((_, i) => -i / 12))).toBe('Diesmal stehst du 2 Punkte schlechter da als im Duell. Der Rat stimmt im Schnitt, nicht jedes Mal.');
  });
  it('vergleicht dieselben Sekunden, und das Tagebuch hat für jede einen Eintrag', () => {
    const { diary, s } = match(77, 3, 4); const t = diary.stood.map((x) => x.t); expect(t).toEqual(t.map((_, i) => i)); expect(t.length).toBeGreaterThanOrEqual(LENGTH - 1); expect(s.over).toBe(true);
    const c = compare(diary.stood, diary.stood, 40.3, 25)!; expect(c.now[0]!.t).toBe(40); expect(c.now.at(-1)!.t).toBe(65); expect(c.end).toBe(0); expect(WAIT.slot).toBe(-1);
  });
});
