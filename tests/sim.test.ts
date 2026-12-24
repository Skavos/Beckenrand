import { describe, expect, it } from 'vitest';
import { Thought, known } from '../src/core/brain.ts';
import { mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { ENDSPURT, FINDS, HAND, LENGTH, MAX_PUSTE, OVERTIME, TICK, clone, play, result, start, step, type Event, type FindKind, type Side, type State } from '../src/core/sim.ts';
import { ORDER, PREY, UNITS, type Kind } from '../src/core/units.ts';
import { match } from './helpers.ts';

const full = (s: State): void => { s.puste = [10, 10]; };
const put = (s: State, side: Side, k: Kind, lane = 0): void => { full(s); s.cards[side] = [k, k, k, k, k]; play(s, side, 0, lane); };
const on = (s: State, k: Kind, side: Side) => s.toys.filter((o) => o.k === k && o.s === side);

describe('rules', () => {
  it('counts every point exactly once', () => {
    for (let n = 0; n < 16; n++) {
      const { s, events } = match(n, 3 + (n % 6), 6);
      for (const side of [0, 1] as const) {
        const plays = s.plays.filter((p) => p.s === side).reduce((a, p) => a + p.got, 0);
        const ducks = events.filter((e) => e.e === 'find' && e.s === side && e.find.k === 'goldente').length;
        const goals = events.reduce((a, e) => a + (e.e === 'goal' && e.toy.s === side ? e.pts : 0), 0);
        expect(s.score[side]).toBe(plays + ducks);
        expect(goals).toBe(plays);
      }
      for (const p of s.plays) { expect(p.got).toBeLessThanOrEqual(p.max); expect(p.live).toBeGreaterThanOrEqual(0); expect(p.live).toBe(s.toys.filter((o) => o.play === p.id).length); }
    }
  });

  it('is fair: swapping the sides swaps the result', () => {
    for (let n = 0; n < 12; n++) {
      const plan = Array.from({ length: 40 }, (_, i) => { const r = rng(n * 100 + i); return { t: 1 + i * 2 + r(), side: (r() < 0.5 ? 0 : 1) as Side, slot: Math.floor(r() * HAND), lane: Math.floor(r() * 3) }; });
      const go = (flip: boolean): State => {
        const r = rng(n), a = ORDER.slice(0, 6).sort(() => r() - 0.5), b = ORDER.slice(6).sort(() => r() - 0.5);
        const s = flip ? start(b, a) : start(a, b);
        let i = 0;
        while (!s.over) { step(s, TICK); while (plan[i] && s.t >= plan[i]!.t) { const m = plan[i++]!; play(s, (flip ? 1 - m.side : m.side) as Side, m.slot, m.lane); } }
        return s;
      };
      const x = go(false), y = go(true);
      expect([y.score[1], y.score[0]]).toEqual(x.score);
    }
  });

  it('gives the same duel for the same moves, and a copy never touches the original', () => {
    expect(match(5, 6, 6).s).toEqual(match(5, 6, 6).s);
    const s = start(['hai', 'enten', 'krake', 'welle'], ['hai', 'enten', 'krake', 'welle']);
    full(s); play(s, 0, 0, 0);
    const text = JSON.stringify(s), c = clone(s);
    for (let i = 0; i < 400; i++) step(c, TICK);
    expect(JSON.stringify(s)).toBe(text);
  });

  it('plays nearly the same with coarser steps, so looking ahead is not blind', () => {
    let same = 0, all = 0;
    for (const k of ORDER) for (const foe of ORDER) {
      if (!UNITS[k].pts || !UNITS[foe].pts) continue;
      const end = [0.05, 0.1].map((dt) => { const s = start([k], [foe]); full(s); play(s, 0, 0, 0); play(s, 1, 0, 0); for (let t = 0; t < 40; t += dt) step(s, dt); return s.score.join(); });
      all++; if (end[0] === end[1]) same++;
    }
    expect(same / all).toBeGreaterThan(0.9);
  });

  it('puste: as said, doubled in the final spurt, never above ten', () => {
    const s = start(['hai'], ['hai']);
    s.puste = [0, 0];
    while (s.t < 10) step(s, TICK);
    const first = s.puste[0];
    while (s.t < ENDSPURT + 0.1) { s.puste = [0, 0]; step(s, TICK); }
    s.puste = [0, 0];
    while (s.t < ENDSPURT + 10.1) step(s, TICK);
    expect(s.puste[0] / first).toBeCloseTo(2, 1);
    while (s.t < 85) step(s, TICK);
    expect(s.puste).toEqual([MAX_PUSTE, MAX_PUSTE]);
  });

  it('after 90 seconds the one with more points wins, otherwise the next point does', () => {
    const lead = start(['hai'], ['hai']); lead.score = [2, 1];
    const ev: Event[] = [];
    while (!lead.over) step(lead, TICK, ev);
    expect(lead.t).toBeCloseTo(LENGTH, 0); expect(result(lead)).toBe(1);
    const tie = start(['schwertfisch'], ['hai']);
    while (tie.t < LENGTH + 1) step(tie, TICK, ev);
    expect(tie.over).toBe(false); expect(ev.some((e) => e.e === 'phase' && e.name === 'verlaengerung')).toBe(true);
    put(tie, 0, 'schwertfisch'); while (!tie.over) step(tie, TICK);
    expect(tie.score).toEqual([1, 0]); expect(result(tie)).toBe(1);
    const none = start(['hai'], ['hai']); while (!none.over) step(none, TICK);
    expect(none.t).toBeCloseTo(LENGTH + OVERTIME, 0); expect(result(none)).toBe(0.5);
  });

  it('a card can only be played when the puste is there, and goes to the end of the row', () => {
    const s = start(['hai', 'enten', 'krake', 'welle', 'delfin', 'qualle'], ['hai']);
    s.puste[0] = 4.9; expect(play(s, 0, 0, 0)).toBeNull();
    s.puste[0] = 5; expect(play(s, 0, 0, 1)).not.toBeNull();
    expect(s.puste[0]).toBe(0); expect(s.cards[0]).toEqual(['delfin', 'enten', 'krake', 'welle', 'qualle', 'hai']);
  });
});

describe('every toy does what its line says', () => {
  const time = (side: Side, k: Kind): number => { const s = start([k], [k]); put(s, side, k); while (!s.score[side]) { s.puste = [0, 0]; step(s, TICK); } return s.t; };
  it('Enten: four at once, one alone is weaker than anything else that swims', () => {
    expect(UNITS.enten.count).toBe(4);
    expect(UNITS.enten.hp).toBe(Math.min(...ORDER.filter((k) => UNITS[k].hp).map((k) => UNITS[k].hp)));
  });
  it('Kugelfisch: hits everyone near him', () => {
    const s = start([], []); put(s, 1, 'enten'); put(s, 0, 'kugelfisch'); const ev: Event[] = [];
    while (!ev.some((e) => e.e === 'hit' && e.from.k === 'kugelfisch')) step(s, TICK, ev);
    expect(new Set(ev.flatMap((e) => (e.e === 'hit' && e.from.k === 'kugelfisch' ? [e.to.id] : []))).size).toBeGreaterThan(1);
  });
  it('Hai: hardest bite, slowest bite', () => {
    const biters = ORDER.filter((k) => UNITS[k].dmg && UNITS[k].speed && UNITS[k].range < 10);
    expect(UNITS.hai.dmg).toBe(Math.max(...biters.map((k) => UNITS[k].dmg)));
    expect(UNITS.hai.cd).toBe(Math.max(...biters.map((k) => UNITS[k].cd)));
  });
  it('Schwertfisch is the fastest, Schildkröte the slowest and toughest', () => {
    const swim = ORDER.filter((k) => UNITS[k].speed), t = swim.map((k) => time(0, k));
    expect(swim[t.indexOf(Math.min(...t))]).toBe('schwertfisch');
    expect(swim[t.indexOf(Math.max(...t))]).toBe('schildkroete');
    expect(UNITS.schildkroete.hp).toBe(Math.max(...swim.filter((k) => k !== 'wal').map((k) => UNITS[k].hp)));
  });
  it('Krake: reaches furthest', () => { expect(UNITS.krake.range).toBe(Math.max(...ORDER.map((k) => UNITS[k].range))); });
  it('Luftmatratze: holds up everybody for a while, but for dolphin, frog and the sword that bursts it', () => {
    for (const k of ORDER.filter((x) => UNITS[x].pts && !['delfin', 'frosch', 'schwertfisch'].includes(x))) {
      const s = start([], []); put(s, 0, 'luftmatratze'); put(s, 1, k);
      while (!s.score[1]) { s.puste = [0, 0]; step(s, TICK); }
      expect(s.t - time(1, k), k).toBeGreaterThan(4);
    }
  });
  it('Delfin: gets over the first one in his way, whoever it is', () => {
    for (const k of ORDER.filter((x) => UNITS[x].pts && x !== 'delfin')) {
      const s = start([], []); put(s, 0, 'delfin'); for (let t = 0; t < 2; t += TICK) step(s, TICK); put(s, 1, k); const ev: Event[] = [];
      while (on(s, 'delfin', 0).length && s.t < 60) { s.puste = [0, 0]; step(s, TICK, ev); }
      expect(ev.filter((e) => e.e === 'jump').length, k).toBe(1);
      if (k !== 'enten') expect(s.score[0], k).toBe(1);
    }
  });
  it('Welle: pushes back every opponent in that lane and nobody else', () => {
    const s = start([], []); put(s, 1, 'hai', 0); put(s, 1, 'enten', 0); put(s, 1, 'schildkroete', 1); put(s, 0, 'krake', 0);
    for (let t = 0; t < 4; t += TICK) step(s, TICK);
    const c = clone(s); put(s, 0, 'welle', 0);
    for (let t = 0; t < 0.5; t += TICK) { step(s, TICK); step(c, TICK); }
    for (const o of c.toys) { const q = s.toys.find((x) => x.id === o.id); if (o.s === 1 && o.l === 0) { if (q) expect(q.p).toBeGreaterThan(o.p + 10); } else if (o.s === 1) expect(q!.p).toBeCloseTo(o.p, 5); else expect(q!.p).toBeGreaterThanOrEqual(o.p - 1e-6); }
  });
  it('Qualle: makes slow whom she touches', () => {
    const s = start([], []); put(s, 1, 'schildkroete'); put(s, 0, 'qualle');
    let slow = false;
    while (s.t < 40 && !slow) { step(s, TICK); slow = on(s, 'schildkroete', 1).some((o) => o.slow > 0); }
    expect(slow).toBe(true);
  });
  it('Zitterrochen: his current jumps on and stuns', () => {
    const s = start([], []); put(s, 1, 'enten'); put(s, 0, 'rochen'); const ev: Event[] = [];
    while (!ev.some((e) => e.e === 'hit' && e.from.k === 'rochen') && s.t < 40) step(s, TICK, ev);
    expect(ev.filter((e) => e.e === 'hit' && e.from.k === 'rochen').length).toBeGreaterThan(1);
    const slow = start([], []); put(slow, 1, 'schildkroete'); put(slow, 0, 'rochen'); let held = false;
    while (slow.t < 40 && !held) { step(slow, TICK); held = slow.toys.some((o) => o.s === 1 && o.stun > 0); }
    expect(held).toBe(true);
  });
  it('Flamingo: pumps up friends in the lane, not himself and not next door', () => {
    const s = start([], []); put(s, 0, 'schildkroete', 0); put(s, 0, 'schildkroete', 1); put(s, 0, 'flamingo', 0);
    for (const o of s.toys) o.hp -= 40;
    const was = s.toys.map((o) => o.hp); for (let t = 0; t < 2.5; t += TICK) step(s, TICK);
    expect(s.toys[0]!.hp).toBeGreaterThan(was[0]!); expect(s.toys[1]!.hp).toBe(was[1]); expect(s.toys[2]!.hp).toBe(was[2]);
  });
});

describe('the later toys do what their line says', () => {
  it('Robbe: pushes back whom she hits, but not an air bed', () => {
    const s = start([], []); put(s, 1, 'schildkroete'); put(s, 0, 'robbe'); let back = 0;
    while (s.t < 40 && !back) { const was = on(s, 'schildkroete', 1)[0]!.p; step(s, TICK); back = Math.max(0, on(s, 'schildkroete', 1)[0]!.p - was); }
    expect(back).toBeGreaterThan(1);
    const m = start([], []); put(m, 1, 'luftmatratze'); put(m, 0, 'robbe'); while (m.t < 14) { step(m, TICK); for (const o of on(m, 'luftmatratze', 1)) expect(o.p).toBe(76); }
  });
  it('Frosch: gets out of the way once, to the lane where less is waiting', () => {
    const s = start([], []); put(s, 1, 'schildkroete', 1); put(s, 1, 'schildkroete', 0); put(s, 0, 'frosch', 1); const ev: Event[] = [];
    while (on(s, 'frosch', 0).length && s.t < 40) { s.puste = [0, 0]; step(s, TICK, ev); }
    expect(ev.filter((e) => e.e === 'jump').map((e) => (e.e === 'jump' ? e.toy.l : -1))).toEqual([2]); expect(s.score[0]).toBe(1);
  });
  it('Pelikan: swallows with one bite those his line names, and nobody else', () => {
    for (const k of ORDER.filter((x) => UNITS[x].pts)) {
      const s = start([], []); put(s, 1, k); put(s, 0, 'pelikan'); const ev: Event[] = [];
      while (!ev.some((e) => e.e === 'hit' && e.from.k === 'pelikan') && s.t < 40 && !s.score[0]) step(s, TICK, ev);
      const first = ev.find((e) => e.e === 'hit' && e.from.k === 'pelikan');
      if (first?.e === 'hit') expect(first.to.hp <= 0, k).toBe(PREY.pelikan!.includes(k));
    }
  });
  it('Wal: brings the most and costs the most', () => { for (const k of ORDER) if (k !== 'wal') { expect(UNITS.wal.pts).toBeGreaterThan(UNITS[k].pts * UNITS[k].count); expect(UNITS.wal.cost).toBeGreaterThan(UNITS[k].cost); } });
});

describe('what drifts into the pool', () => {
  const pool = (k: FindKind): State => start([], [], 1, [{ k, l: 1, p: 50, t: 0, ready: 0, end: 40 }]);
  it('goes to whoever is there first, for either side', () => {
    for (const side of [0, 1] as const) {
      const a = pool('pumpe'); put(a, side, 'schwertfisch', 1); a.puste = [2, 2]; const b = clone(a); b.finds = [];
      for (let i = 0; i < 80; i++) { step(a, TICK); step(b, TICK); }
      expect(a.puste[side] - b.puste[side]).toBeCloseTo(3); expect(a.puste[1 - side]).toBeCloseTo(b.puste[1 - side]!);
      const g = pool('goldente'); put(g, side, 'schwertfisch', 1);
      for (let i = 0; i < 80; i++) step(g, TICK);
      expect(g.score[side]).toBe(1); expect(g.score[1 - side]).toBe(0);
    }
    expect(FINDS.pumpe.note).toContain('3 Puste'); expect(FINDS.goldente.note).toContain('1 Punkt');
  });
  it('the whirl slows everyone in its lane and only there', () => {
    const s = pool('strudel'); for (const side of [0, 1] as const) for (const l of [0, 1]) put(s, side, 'schwertfisch', l);
    for (let i = 0; i < 20; i++) step(s, TICK);
    const way = (side: Side, l: number): number => { const o = s.toys.find((x) => x.s === side && x.l === l)!; return side ? 100 - o.p : o.p; };
    for (const side of [0, 1] as const) expect(way(side, 1)).toBeLessThan(way(side, 0) - 5);
  });
});

describe('the other side is fair', () => {
  it('decides the same whatever the player holds, as long as it was not shown', () => {
    for (let seed = 1; seed < 30; seed++) {
      const r = rng(seed), { s } = match(seed, 5, 5);
      const at = start([...s.cards[0]], [...s.cards[1]]);
      at.t = 20 + seed; at.puste = [6, 7];
      play(at, 1, 0, seed % 3); for (let i = 0; i < 30; i++) step(at, 0.1);
      const other = clone(at); other.cards[0] = shuffle(r, ORDER.filter((k) => !at.cards[0].includes(k))).slice(0, 6);
      const mind = { ...mindOf(8), noise: 0 }, think = (x: State): unknown => { const t = new Thought(x, 1, mind); while (!t.work()); return t.choose(() => 0); };
      expect(think(other)).toEqual(think(at));
    }
  });
  it('reckons with what was sent, but not with what cannot be back in the hand yet', () => {
    const s = start(['enten', 'hai', 'krake', 'schwertfisch', 'kugelfisch', 'schildkroete'], ORDER.slice(0, 6)); s.puste = [10, 10];
    expect(known(s, 0)).toEqual([]);
    play(s, 0, 0, 0); expect(known(s, 0)).toEqual([]);
    s.puste = [10, 10]; play(s, 0, 1, 0); play(s, 0, 2, 1); expect(known(s, 0)).toEqual(['enten']);
  });
});
