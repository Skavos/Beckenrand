import { beforeAll, describe, expect, it } from 'vitest';
import { CALM, Pilot, type Style } from '../src/core/brain.ts';
import { PERSONAS, type Face } from '../src/core/director.ts';
import { mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { play, start, step } from '../src/core/sim.ts';
import { ORDER, UNITS, type Kind } from '../src/core/units.ts';

/** The sign says how somebody plays. Here everybody plays, and the habits are counted. */
interface Habit { first: number; small: number; big: number; free: number; own: number; burst: number }
function watch(style: Style, level: number, games: number): Habit {
  let n = 0, first = 0, small = 0, big = 0, free = 0, own = 0, burst = 0;
  for (let g = 0; g < games; g++) {
    const r = rng(g * 31 + 5), team = [...new Set([...(style.love ?? []).slice(0, 2), ...shuffle(r, ORDER)])].slice(0, 6) as Kind[];
    const s = start(shuffle(r, ORDER).slice(0, 6), team), a = new Pilot(0, mindOf(level), r), b = new Pilot(1, mindOf(level, style), r, 1.4), at: number[] = [];
    while (!s.over) {
      step(s, 0.1);
      const m = a.tick(s); if (m) play(s, 0, m.slot, m.lane);
      const q = b.tick(s); if (!q) continue;
      const k = s.cards[1][q.slot]!, met = s.toys.some((o) => o.s === 0 && o.l === q.lane), mine = s.toys.some((o) => o.s === 1 && o.l === q.lane);
      if (!play(s, 1, q.slot, q.lane)) continue;
      n++; at.push(s.t); if (at.length === 1) first += s.t;
      small += +(UNITS[k].cost <= 3 && ['enten', 'schwertfisch', 'qualle'].includes(k)); big += +['hai', 'schildkroete', 'kugelfisch'].includes(k); free += +!met; own += +mine;
    }
    at.forEach((_, i) => { if (at.some((t, j) => j <= i && j + 2 >= i && at[j + 2]! - t < 4.5)) burst++; });
  }
  return { first: first / games, small: small / n, big: big / n, free: free / n, own: own / n, burst: burst / n };
}
describe.each([4, 7])('at strength %i', (level) => {
  let plain: Habit;
  const who = (f: Face): Habit => watch(PERSONAS.find((p) => p.face === f)!.style, level, 22);
  beforeAll(() => { plain = watch(CALM, level, 22); });
  it('Bademeister: waits until you come', () => { const h = who('bademeister'); expect(h.free).toBeLessThan(plain.free * 0.65); expect(h.first).toBeGreaterThan(plain.first); });
  it('Frühschwimmerin: saves up, then sends a lot at once', () => { const h = who('fruehschwimmerin'); expect(h.burst).toBeGreaterThan(plain.burst * 1.2); expect(h.first).toBeGreaterThan(plain.first); });
  it('Turmspringer: attacks at once', () => { const h = who('springer'); expect(h.first).toBeLessThan(plain.first); expect(h.free).toBeGreaterThan(plain.free * 1.2); });
  it('Kioskfrau: many small ones', () => { expect(who('kioskfrau').small).toBeGreaterThan(plain.small + 0.15); });
  it('Taucher: looks for free lanes', () => { expect(who('taucher').free).toBeGreaterThan(plain.free * 1.3); });
  it('Arschbomber: the big ones', () => { expect(who('bomber').big).toBeGreaterThan(plain.big + 0.06); });
  it('Trainerin: builds groups in one lane', () => { expect(who('trainerin').own).toBeGreaterThan(plain.own + 0.05); });
});
