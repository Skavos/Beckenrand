import { describe, expect, it } from 'vitest';
import { EXAMS, LOOKS, PERSONAS, TARGET, aim, examRival, finish, focus, nextRival, pastSelf, ready, rematch, shadowRival, strength, teamWith, within, type Rival } from '../src/core/director.ts';
import { FRESH, LADDER, LEAD, SPREAD, boostOf, chance, levelOf, mindOf, rate, ratingOf, rested, rivalFor } from '../src/core/rating.ts';
import { gauss, rng } from '../src/core/rng.ts';
import { FORMAT, dayOf, fresh, read, type Save } from '../src/core/save.ts';
import { defend, freshSkills, learn } from '../src/core/skills.ts';
import { ORDER, START, TEAM, UNITS, type Kind } from '../src/core/units.ts';
import { a, dateText, list, points, the } from '../src/ui/words.ts';

const day = (n: number): Date => new Date(2027, 0, 1 + n, 12);
const over = (s: Save, v: Rival, res: number, d = day(0), r = rng(s.rounds + 1)) => finish(s, v, { res, score: res === 1 ? [5, 3] : res ? [4, 4] : [2, 6], waves: [], samples: [] }, d, r);
const played = (n: number, res: (i: number) => number, from = fresh(), perDay = 4): Save => { let s = from; const r = rng(9); for (let i = 0; i < n; i++) s = over(s, nextRival(s, r), res(i), day(Math.floor(i / perDay)), r).save; return s; };

describe('strength', () => {
  it('the scale goes up without a gap, both ways', () => {
    for (let i = 1; i < LADDER.length; i++) { expect(LADDER[i]![0]).toBeGreaterThan(LADDER[i - 1]![0]); expect(LADDER[i]![1]).toBeGreaterThan(LADDER[i - 1]![1]); }
    for (let l = -4; l <= 18; l += 0.5) expect(levelOf(ratingOf(l))).toBeCloseTo(l, 6);
    expect(chance(700, rivalFor(700, 0.62))).toBeCloseTo(0.62, 6);
  });
  it('goes by the points ahead: a clear win says more than a close one', () => {
    const me = { r: 480, sd: 200 };
    expect(rate(me, 480, 10).r).toBeGreaterThan(rate(me, 480, 2).r); expect(rate(me, 480, 2).r).toBeGreaterThan(480); expect(rate(me, 480, -2).r).toBeLessThan(480);
    // Losing narrowly to somebody much stronger is a good sign.
    expect(rate(me, 900, -2).r).toBeGreaterThan(480);
  });
  /** Leads as they were measured: around the difference in strength, with that much luck. */
  const meet = (real: number, o: number, r: () => number): number => Math.round(LEAD * (real - o) + gauss(r) * SPREAD);
  it('finds somebody new within a few duels, whoever comes', () => {
    for (const real of [450, 700, 1000, 1250]) {
      let off = 0;
      for (let n = 0; n < 60; n++) { const r = rng(n + 1); let me = { ...FRESH }; for (let i = 0; i < 5; i++) me = rate(me, rivalFor(me.r - 0.35 * Math.max(0, me.sd - 60), 0.62), meet(real, rivalFor(me.r - 0.35 * Math.max(0, me.sd - 60), 0.62), r)); off += Math.abs(me.r - real); }
      expect(off / 60, String(real)).toBeLessThan(170);
    }
  });
  it('keeps up with somebody who gets better, and does not jump because of one duel', () => {
    const r = rng(4); let me = { r: 600, sd: 80 }, real = 600, lag = 0;
    for (let i = 0; i < 150; i++) { real += 3; const was = me.r, o = rivalFor(me.r, 0.62); me = rate(me, o, meet(real, o, r)); expect(Math.abs(me.r - was)).toBeLessThan(50); if (i > 50) lag += real - me.r; }
    expect(lag / 99).toBeLessThan(140); expect(me.sd).toBeLessThan(90);
  });
  it('is less sure after a long break, and not at all after a night', () => {
    const me = { r: 800, sd: 70 };
    expect(rested(me, 0)).toEqual(me); expect(rested(me, 1)).toEqual(me); expect(rested(me, 30).sd).toBeGreaterThan(140); expect(rested(me, 3000).sd).toBe(FRESH.sd); expect(rested(me, 30).r).toBe(800);
    let s = played(12, () => 1); const sd = s.rating.sd; s = over(s, nextRival(s, rng(1)), 0, day(60)).save; expect(s.rating.sd).toBeGreaterThan(sd * 1.4);
  });
  it('thinking harder is what makes an opponent stronger up to 10, puste only beyond', () => {
    for (let l = 0; l <= 10; l++) expect(boostOf(l)).toBe(1);
    for (let l = 1; l <= 10; l++) { const x = mindOf(l - 1), y = mindOf(l); expect(y.noise).toBeLessThan(x.noise); expect(y.every).toBeLessThan(x.every); expect(y.delay).toBeLessThan(x.delay); expect(y.ahead).toBeGreaterThan(x.ahead); }
  });
});

describe('who comes next', () => {
  it('is as strong as the choice says', () => {
    for (const ease of ['locker', 'normal', 'fordernd'] as const) {
      const s: Save = { ...fresh(), rounds: 30, unlocked: ORDER.length, rating: { r: 800, sd: 60 }, ease, form: [] };
      for (let n = 0; n < 20; n++) expect(chance(800, nextRival(s, rng(n)).rating)).toBeCloseTo(TARGET[ease], 2);
    }
    expect(TARGET.locker).toBeGreaterThan(TARGET.normal); expect(TARGET.normal).toBeGreaterThan(TARGET.fordernd);
  });
  it('gets easier after losses and harder after a run of wins', () => {
    const s = (form: number[]): Save => ({ ...fresh(), form });
    expect(aim(s([1, 0, 0]))).toBeGreaterThan(aim(s([1, 0, 1]))); expect(aim(s([0, 0, 0]))).toBeGreaterThan(aim(s([1, 0, 0]))); expect(aim(s([1, 1, 1]))).toBeLessThan(aim(s([0, 1, 1])));
  });
  it('shows a true strength and says how much puste it has', () => {
    const r = rng(2);
    for (let i = 0; i < 60; i++) {
      const s: Save = { ...fresh(), rounds: 9, unlocked: 15, rating: { r: 300 + i * 25, sd: 60 } };
      const v = nextRival(s, r), who = PERSONAS.find((p) => p.face === v.face)!;
      expect(v.rating).toBeCloseTo(strength(who, v.level), 6); expect(v.plays).toBe(who.plays);
      expect(v.team.length).toBe(TEAM); expect(new Set(v.team).size).toBe(TEAM); expect(v.team.every((k) => ORDER.slice(0, s.unlocked + 1).includes(k))).toBe(true);
    }
  });
  it('every character gets stronger with every level', () => { for (const p of PERSONAS) for (let l = -3; l < 17; l += 0.25) expect(strength(p, l + 0.25), p.face).toBeGreaterThan(strength(p, l)); });
  it('never the same face twice in a row', () => { const r = rng(1); let last = nextRival(fresh(), r).face; for (let i = 0; i < 60; i++) { const f = nextRival(fresh(), r, last).face; expect(f).not.toBe(last); last = f; } });
});

describe('new toys', () => {
  it('join both sides, exactly as announced', () => {
    let s = fresh(); const r = rng(3); const seen: Kind[] = [];
    for (let i = 0; i < 95; i++) {
      const v = nextRival(s, r), { team, out } = teamWith(s, v.fresh);
      if (v.fresh) { seen.push(v.fresh); expect(v.team).toContain(v.fresh); expect(team).toContain(v.fresh); if (out) expect(team).not.toContain(out); }
      const was = s.team; s = over(s, v, i % 3 ? 1 : 0, day(i >> 2), r).save;
      expect(s.team).toEqual(v.fresh ? team : was);
    }
    expect(seen).toEqual(ORDER.slice(START)); expect(s.unlocked).toBe(ORDER.length); expect(ready(s)).toBe(false);
  });
});

describe('what is practised', () => {
  it('is mostly what the player still gets wrong but could learn, not what always works', () => {
    // Hai is held about 3 of 4 times, everything else nearly always.
    let s: Save = { ...fresh(), unlocked: 6, team: ORDER.slice(0, 6), rounds: 40 };
    for (let i = 0; i < 160; i++) for (const k of ORDER.slice(0, 6)) s = { ...s, skills: learn(s.skills, k, 600, 0, k === 'hai' ? +(i % 4 > 0) : 1) };
    const n: Partial<Record<Kind, number>> = {}, r = rng(5);
    for (let i = 0; i < 400; i++) for (const k of focus(s, r, 600, ORDER.slice(0, 6))) n[k] = (n[k] ?? 0) + 1;
    for (const k of ORDER.slice(0, 6)) if (k !== 'hai') expect(n.hai!, k).toBeGreaterThan((n[k] ?? 0) * 1.4);
  });
  it('comes back to what was not up for a while', () => {
    const s: Save = { ...fresh(), unlocked: 6, team: ORDER.slice(0, 6), rest: { enten: 0, kugelfisch: 0, hai: 0, schwertfisch: 0, krake: 6, schildkroete: 0 } };
    let krake = 0; const r = rng(8); for (let i = 0; i < 400; i++) krake += +focus(s, r, 480, ORDER.slice(0, 6)).includes('krake');
    // Two of six by chance would be a third.
    expect(krake / 400).toBeGreaterThan(0.55);
  });
});

describe('luck', () => {
  it('nothing drifts by in the first two duels, in exams or against the shadow', () => {
    for (let n = 0; n < 50; n++) {
      expect(nextRival(fresh(), rng(n)).finds).toEqual([]);
      for (const e of EXAMS) expect(examRival(e, rng(n)).finds).toEqual([]);
      expect(shadowRival({ d: '2027-01-01', w: [], r: 600, team: ORDER.slice(0, 6) }, rng(n)).finds).toEqual([]);
    }
  });
  it('a pattern turns up now and then, never twice, and changes nothing but the look', () => {
    const s = played(200, (i) => +(i % 5 < 3)); const all = Object.entries(s.finds).flatMap(([k, l]) => l!.map((x) => k + x));
    expect(new Set(all).size).toBe(all.length); expect(all.length / 197).toBeGreaterThan(0.15); expect(all.length / 197).toBeLessThan(0.34);
    expect(all.every((x) => LOOKS.some((l) => x.endsWith(l.id)))).toBe(true); expect(s.wear).toEqual({});
  });
});

describe('exams', () => {
  it('stay the same whatever the player did', () => {
    for (const e of EXAMS) { const x = examRival(e, rng(1)), y = examRival(e, rng(2)); expect({ ...x, seed: 0 }).toEqual({ ...y, seed: 0 }); expect(x.level).toBe(e.level); }
    for (let i = 1; i < EXAMS.length; i++) { expect(EXAMS[i]!.level).toBeGreaterThan(EXAMS[i - 1]!.level); expect(EXAMS[i]!.rating).toBeGreaterThan(EXAMS[i - 1]!.rating + 50); }
  });
  it('say truly how much puste he has', () => {
    for (const e of EXAMS) { const more = Math.round((boostOf(e.level) - 1) * 100), said = e.task.match(/(\d+) %/); expect(said ? Number(said[1]) : 0, e.name).toBe(more); }
  });
  it('only a win counts, and a badge is never lost again', () => {
    const v = examRival(EXAMS[0]!, rng(1)); let s = fresh();
    for (const res of [0, 0.5]) { const x = over(s, v, res); expect(x.change.passed).toBeNull(); s = x.save; }
    expect(s.exams.seepferdchen).toMatchObject({ won: false, tries: 2, best: 0 });
    const w = over(s, v, 1); expect(w.change.passed).toBe('seepferdchen'); const l = over(w.save, v, 0); expect(l.save.exams.seepferdchen!.won).toBe(true); expect(over(l.save, v, 1).change.passed).toBeNull();
    expect(w.save.form).toEqual([]); expect(w.save.unlocked).toBe(START);
  });
  it('a badge is called doable only from a fair chance on', () => {
    const s = (r: number, sd = 70): Save => ({ ...fresh(), rating: { r, sd } });
    const first = EXAMS[0]!.rating;
    expect(within(s(first))?.id).toBe('seepferdchen'); expect(within(s(first, 150))).toBeNull(); expect(within(s(300))).toBeNull();
    for (let r = 200; r < 2000; r += 20) { const e = within(s(r)); if (e) expect(chance(r, e.rating)).toBeGreaterThanOrEqual(0.45); }
  });
});

describe('looking back', () => {
  it('the shadow is the one from about a month ago, never from today', () => {
    const s = played(200, (i) => i % 2); const today = dayOf(day(49));
    expect(s.shadow.snaps.length).toBeGreaterThan(35);
    expect(pastSelf(s, today)!.d).toBe(dayOf(day(19)));
    const one = played(8, () => 1, fresh(), 8), few = played(4, () => 1);
    expect(pastSelf(one, dayOf(day(0)))).toBeNull(); expect(pastSelf(one, dayOf(day(1)))!.d).toBe(dayOf(day(0)));
    // After four duels it does not know the player yet.
    expect(pastSelf(few, dayOf(day(5)))).toBeNull();
  });
  it('one entry per day, with the strength at its end', () => { const s = played(23, () => 1); expect(s.days.map((d) => d.d)).toEqual([0, 1, 2, 3, 4, 5].map((n) => dayOf(day(n)))); expect(s.days.at(-1)!.r).toBe(Math.round(s.rating.r)); });
  it('the first mark for "since then" waits until something is known', () => { expect(played(11, () => 1).marks).toEqual([]); expect(played(12, () => 1).marks.length).toBe(1); });
  it('a duel against the shadow leaves strength and difficulty alone', () => {
    const s = played(8, (i) => i % 2), v = shadowRival(s.shadow.snaps[0]!, rng(1)), x = over(s, v, 0, day(3)).save;
    expect([x.rating, x.form, x.unlocked]).toEqual([rested(s.rating, 2), s.form, s.unlocked]); expect(x.shadowDuels).toEqual([{ d: dayOf(day(3)), of: s.shadow.snaps[0]!.d, res: 0 }]);
  });
  it('a rematch is the same opponent with the same team', () => { const v = nextRival({ ...fresh(), rounds: 5, unlocked: 12 }, rng(1)), w = rematch(v, rng(2)); expect([w.face, w.level, w.rating, [...w.team].sort()]).toEqual([v.face, v.level, v.rating, [...v.team].sort()]); expect(w.fresh).toBeNull(); expect(w.seed).not.toBe(v.seed); });
});

describe('what the player can fend off', () => {
  it('finds the real share, toy by toy', () => {
    const r = rng(6), real: Partial<Record<Kind, number>> = { enten: 0.9, hai: 0.35, krake: 0.65 }; let s = freshSkills();
    for (let i = 0; i < 120; i++) for (const [k, p] of Object.entries(real)) s = learn(s, k as Kind, 700, 1, r() < p ? 1 : 0);
    for (const [k, p] of Object.entries(real)) expect(Math.abs(defend(s, k as Kind, 700, 1).p - p), k).toBeLessThan(0.12);
  });
  it('a stronger opponent is harder to fend off', () => { const s = freshSkills(); for (const k of ORDER) expect(defend(s, k, 1200).p).toBeLessThan(defend(s, k, 600).p); });
});

describe('saved game', () => {
  it('comes back as it was', () => { const s = played(40, (i) => i % 2); expect(read(JSON.stringify(s))).toEqual(s); });
  it('refuses anything else and repairs what is broken', () => {
    for (const x of [null, '', 'x', '{}', '[]', 'null', '{"format":"tresor"}']) expect(read(x)).toBeNull();
    const s = read(JSON.stringify({ format: FORMAT, rounds: 3, rating: { r: 'a' }, team: ['hai', 'hai', 'nix'], unlocked: 99, skills: { w: [1] }, wear: null, days: 4 }))!;
    expect(s.rating).toEqual(fresh().rating); expect(s.team.length).toBe(TEAM); expect(s.unlocked).toBe(ORDER.length); expect(s.days).toEqual([]);
    expect(() => nextRival(s, rng(1))).not.toThrow();
  });
});

describe('a game saved when there were twelve animals', () => {
  // As it was stored by the first version, with everything the models had learnt.
  const old = (): Save => { const s = played(40, (i) => i % 2), cut = (w: number[]): number[] => [...w.slice(0, 12), ...w.slice(16)];
    return { ...s, unlocked: 12, team: ORDER.slice(0, 6), taught: { 'hai-krake': 3 }, rating: { r: 677, sd: 58 }, skills: { w: cut(s.skills.w), v: cut(s.skills.v), n: s.skills.n.slice(0, 12) }, marks: s.marks.map((m) => ({ ...m, w: cut(m.w) })), shadow: { ...s.shadow, w: s.shadow.w.slice(0, -4), snaps: s.shadow.snaps.map((x) => ({ ...x, w: x.w.slice(0, -4) })) } }; };
  it('keeps what was learnt and lets the new ones in', () => {
    const was = old(), s = read(JSON.stringify(was))!;
    expect(s.skills.w.length).toBe(ORDER.length + 2); expect(s.skills.w.slice(0, 12)).toEqual(was.skills.w.slice(0, 12)); expect(s.skills.w.slice(-2)).toEqual(was.skills.w.slice(-2));
    expect(s.skills.w.slice(12, 16)).toEqual(freshSkills().w.slice(12, 16)); expect(s.shadow.snaps.length).toBe(was.shadow.snaps.length); expect(s.shadow.snaps.length).toBeGreaterThan(5);
    expect([s.rounds, s.team, s.days, s.exams, s.finds, s.unlocked, s.rating.r]).toEqual([was.rounds, was.team, was.days, was.exams, was.finds, 12, 677]);
    // The old number was slow, so the game looks again. Who beats whom changed, so every pair is new.
    expect(s.rating.sd).toBe(230); expect(s.taught).toEqual({}); expect(s.marks.every((m) => m.w.length === ORDER.length + 2)).toBe(true);
    let seen: Kind | null = null, t = s; const r = rng(3); for (let i = 0; i < 12 && !seen; i++) { const v = nextRival(t, r); seen = v.fresh; t = over(t, v, 1, day(60 + i), r).save; } expect(seen).toBe(ORDER[12]);
  });
  it('does that only once', () => { const s = read(JSON.stringify(old()))!; const again = read(JSON.stringify({ ...s, rating: { r: 700, sd: 80 }, taught: { a: 1 } }))!; expect([again.rating.sd, again.taught]).toEqual([80, { a: 1 }]); });
});

describe('German', () => {
  it('uses the right article', () => {
    expect(ORDER.map(the)).toEqual(['Die Enten', 'Der Kugelfisch', 'Der Hai', 'Der Schwertfisch', 'Die Krake', 'Die Schildkröte', 'Die Luftmatratze', 'Der Delfin', 'Die Welle', 'Die Qualle', 'Der Zitterrochen', 'Der Flamingo', 'Die Robbe', 'Der Frosch', 'Der Pelikan', 'Der Wal']);
    expect([a('enten'), a('hai'), a('krake')]).toEqual(['Enten', 'Ein Hai', 'Eine Krake']); expect([points(1), points(2)]).toEqual(['1 Punkt', '2 Punkte']);
    expect(dateText('2027-03-05')).toBe('5. März'); expect(list(['hai'])).toBe('Hai'); expect(list(['hai', 'enten', 'krake'])).toBe('Hai, Enten und Krake');
  });
  it('no filler signs in what the player reads', () => { for (const t of [...ORDER.map((k) => UNITS[k].note), ...PERSONAS.map((p) => p.plays), ...EXAMS.map((e) => e.task)]) expect(t).not.toMatch(/[→…·–—]/); });
});
