import { Pilot, Thought, WAIT, type Mind, type Move } from './brain.ts';
import { edge, swimming, type Edge } from './edge.ts';
import { rng } from './rng.ts';
import { HAND, LENGTH, canPlay, clone, play, step, type Side, type State } from './sim.ts';
import { mindOf } from './rating.ts';
import type { Kind } from './units.ts';

/**
 * Looks back at a whole duel. The last mistake is rarely the one that mattered: whoever stands there without puste
 * went wrong earlier. So every decision is played on from exactly that situation, against the same opponent and with
 * the player's own strength, once the way it went and once the other way. Only what is clearly better is told,
 * and the number that is told comes from fresh tries, not from those that picked it.
 */
export interface Decision { /** Just before it. */ s: State; did: Move }
export interface Against { level: number; mind: Mind }
/** How long a decision is followed. After that everything it set off has reached an edge. */
export const FOLLOW = 25;
export interface Verdict {
  kind: 'better' | 'good';
  s: State; did: Move; other: Move;
  didKind: Kind | null; otherKind: Kind | null;
  /** How much better the one was than the other on average, always positive. In points, with what still swims and the puste that is left. */
  gain: number;
  /** Seconds that were followed. */
  span: number;
  /** Puste of both right after it. */
  puste: [number, number];
  /** An open threat the player rightly let through, if that is what made it good. */
  let: { k: Kind; lane: number } | null;
}

/** At the end only points count, before that also what they are about to come from. */
const stand = (s: State): number => (s.over || s.t >= LENGTH ? s.score[0] - s.score[1] : edge(s).all);
export const same = (a: Move, b: Move): boolean => a.slot === b.slot && (a.slot < 0 || a.lane === b.lane);

/** Plays on from a decision and returns how much better or worse one stands then. */
export function follow(d: State, m: Move, me: Mind, foe: Mind, seed: number): number {
  const s = clone(d), r = rng(seed), from = stand(s), end = d.t + FOLLOW;
  s.finds = s.finds.filter((f) => f.t <= s.t);
  if (m.slot >= 0) play(s, 0, m.slot, m.lane);
  // Doing nothing means doing nothing for a moment, not for good.
  const a = new Pilot(0, me, r, 1.6), b = new Pilot(1, foe, r, 0.4);
  a.sleep(s.t); b.sleep(s.t);
  while (!s.over && s.t < end) {
    step(s, 0.1);
    for (const p of [a, b]) { const q = p.tick(s); if (q) play(s, p.side, q.slot, q.lane); }
  }
  return stand(s) - from;
}

/** For playing on, one look per idea is enough. That makes it four times as fast. */
const light = (m: Mind): Mind => ({ ...m, reply: 0 });
const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);

interface Look { d: Decision; order: Move[]; /** How much worse the quick look finds what was done. */ worse: number; /** How much better than anything else. */ ahead: number }
const SHARP: Mind = { ...mindOf(9), noise: 0, margin: 0 };

function look(d: Decision): Look | null {
  const th = new Thought(d.s, 0, SHARP);
  while (!th.work());
  if (th.list.length < 2) return null;
  const at = th.list.findIndex((m) => same(m, d.did));
  if (at < 0) return null;
  const others = th.list.map((m, i) => ({ m, v: th.score[i]! })).filter((_, i) => i !== at).sort((a, b) => b.v - a.v);
  return { d, order: others.map((x) => x.m), worse: others[0]!.v - th.score[at]!, ahead: th.score[at]! - others[0]!.v };
}

/** Somebody unanswered on the way to the player's edge. */
function threat(s: State): { k: Kind; lane: number } | null {
  const open = s.toys.filter((o) => o.s === 1 && o.p < 80 && !s.toys.some((x) => x.s === 0 && x.l === o.l && x.p < o.p + 5)).sort((a, b) => a.p - b.p)[0];
  return open ? { k: open.k, lane: open.l } : null;
}

export interface Review { better: Verdict | null; good: Verdict | null }
const PICK = 7, CHECK = 12, CLEAR = 1.4;

/** One piece of work per `next()`, so it can run beside a page or in a worker. */
export function* review(list: Decision[], level: number, foe: Mind): Generator<void, Review> {
  const me = light(mindOf(Math.max(0, Math.min(10, level)))), him = light(foe);
  const looks: Look[] = [];
  for (const d of list) if (d.s.t < LENGTH - 5) { const l = look(d); if (l) looks.push(l); yield; }
  const out: Review = { better: null, good: null };

  const compare = function* (d: Decision, a: Move, b: Move, n: number, seed: number): Generator<void, { gain: number; often: number }> {
    const x: number[] = [], y: number[] = [];
    for (let i = 0; i < n; i++) { x.push(follow(d.s, a, me, him, seed + i)); y.push(follow(d.s, b, me, him, seed + i)); yield; }
    let won = 0;
    for (const p of x) for (const q of y) won += p > q ? 1 : p === q ? 0.5 : 0;
    return { gain: mean(x) - mean(y), often: won / (n * n) };
  };
  const verdict = (kind: Verdict['kind'], d: Decision, other: Move, gain: number): Verdict => {
    const s = clone(d.s), k = (m: Move): Kind | null => (m.slot < 0 ? null : d.s.cards[0][m.slot]!);
    if (d.did.slot >= 0) play(s, 0, d.did.slot, d.did.lane);
    const open = threat(d.s);
    return {
      kind, s: d.s, did: d.did, other, didKind: k(d.did), otherKind: k(other), gain, span: Math.min(FOLLOW, LENGTH - d.s.t), puste: [Math.floor(s.puste[0]), Math.floor(s.puste[1])],
      let: kind === 'good' && open && (d.did.slot < 0 || d.did.lane !== open.lane) && other.slot >= 0 && other.lane === open.lane ? open : null,
    };
  };

  // First a rough try of the most promising ones, then the best of them once more with fresh luck.
  const rough: { l: Look; m: Move; gain: number }[] = [];
  for (const l of [...looks].sort((a, b) => b.worse - a.worse).slice(0, PICK)) if (l.worse > 0.4) for (const m of l.order.slice(0, 2)) {
    const c = yield* compare(l.d, m, l.d.did, 5, 100);
    rough.push({ l, m, gain: c.gain });
  }
  // Nearly the same gain earlier on is the better advice: that is where it began.
  rough.sort((a, b) => b.gain - a.gain);
  const top = rough[0]?.gain ?? 0;
  const first = rough.filter((x) => x.gain > CLEAR && x.gain >= top * 0.75).sort((a, b) => a.l.d.s.t - b.l.d.s.t);
  for (const x of [...first, ...rough.filter((y) => y.gain > CLEAR && !first.includes(y))].slice(0, 3)) {
    const c = yield* compare(x.l.d, x.m, x.l.d.did, CHECK, 900);
    if (c.gain >= CLEAR && c.often >= 0.6) { out.better = verdict('better', x.l.d, x.m, c.gain); break; }
  }
  const fine: { l: Look; gain: number }[] = [];
  for (const l of [...looks].sort((a, b) => b.ahead - a.ahead).slice(0, 5)) if (l.ahead > 0.2 && l.d !== undefined) fine.push({ l, gain: (yield* compare(l.d, l.d.did, l.order[0]!, 5, 300)).gain });
  for (const x of fine.sort((a, b) => b.gain - a.gain).slice(0, 2)) {
    if (x.gain < CLEAR) break;
    const c = yield* compare(x.l.d, x.l.d.did, x.l.order[0]!, CHECK, 1300);
    if (c.gain >= CLEAR && c.often >= 0.6) { out.good = verdict('good', x.l.d, x.l.order[0]!, c.gain); break; }
  }
  return out;
}

export interface Stood extends Edge { t: number; swim: [number, number]; breath: [number, number] }
/** How practising a moment compares with the duel. `at` is the second in which the difference was greatest. */
export interface Compared { now: Stood[]; then: Stood[]; end: number; best: number; at: number }
export function compare(now: readonly Stood[], then: readonly Stood[], from: number, span: number): Compared | null {
  const cut = (x: readonly Stood[]): Stood[] => x.filter((q) => q.t >= Math.floor(from) && q.t <= from + span + 0.5), a = cut(now), b = cut(then), n = Math.min(a.length, b.length);
  if (n < 5) return null;
  const gap = Array.from({ length: n }, (_, i) => a[i]!.all - b[i]!.all), best = Math.max(...gap);
  return { now: a.slice(0, n), then: b.slice(0, n), end: gap.at(-1)!, best, at: Math.round(a[gap.indexOf(best)]!.t - from) };
}

/** Collects the decisions of one side while a duel runs. */
export class Diary {
  readonly list: Decision[] = [];
  /** Score after every change, for the course of the duel. */
  readonly course: { t: number; score: [number, number] }[] = [{ t: 0, score: [0, 0] }];
  /** How one really stood, second by second. */
  readonly stood: Stood[] = [];
  private open: { s: State; until: number } | null = null;
  private readonly side: Side = 0;

  /** Right before the player's card is placed. */
  played(s: State, m: Move): void { this.open = null; this.list.push({ s: clone(s), did: { ...m } }); }
  /** Right after the opponent placed one. */
  came(s: State): void { if (!this.open && [...Array(HAND).keys()].some((i) => canPlay(s, this.side, i))) this.open = { s: clone(s), until: s.t + 3 }; }
  /** After every step. */
  tick(s: State): void {
    // Seeing something come and letting it come is a decision too.
    if (this.open && s.t >= this.open.until) { this.list.push({ s: this.open.s, did: WAIT }); this.open = null; }
    if (!s.over && s.t >= (this.stood.at(-1)?.t ?? -1) + 1) this.stood.push({ t: Math.floor(s.t + 1e-6), ...edge(s), swim: [swimming(s, 0), swimming(s, 1)], breath: [Math.floor(s.puste[0]), Math.floor(s.puste[1])] });
    const last = this.course.at(-1)!;
    if (last.score[0] !== s.score[0] || last.score[1] !== s.score[1]) this.course.push({ t: s.t, score: [s.score[0], s.score[1]] });
  }
}
/** Score at a moment of the duel. */
export const scoreAt = (course: Diary['course'], t: number): [number, number] => course.filter((x) => x.t <= t).at(-1)?.score ?? [0, 0];
