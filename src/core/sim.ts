import type { Rng } from './rng.ts';
import { PREY, SPIKES, UNITS, type Kind } from './units.ts';

/**
 * The duel itself: three lanes, two sides, plain data. No randomness and no clock of its own,
 * so the same moves always give the same duel and a computer player can look ahead cheaply.
 * Side 0 is the player at the bottom and swims towards 100, side 1 swims towards 0.
 */
export type Side = 0 | 1;

export interface Toy {
  id: number; k: Kind; s: Side; l: number; p: number; hp: number;
  /** Seconds until the next hit. */
  cd: number;
  slow: number; stun: number;
  /** Distance a wave still pushes it back. */
  push: number;
  /** Dolphin and frog: 1 while it may still jump. Flamingo: its clock for pumping. */
  jump: number;
  /** Seconds left in the air, out of reach. */
  air: number;
  life: number;
  /** The play it belongs to. */
  play: number;
  /** Only for drawing: place within a group. */
  n: number;
}

export interface Play { id: number; s: Side; k: Kind; l: number; t: number; max: number; got: number; live: number }

/**
 * Something that drifts into the pool. Both sides see it before anyone can reach it:
 * luck brings the chance, using it is up to the player. Exams have none.
 */
export interface Find { k: FindKind; l: number; p: number; /** Shown from here on. */ t: number; /** Can be taken from here on. */ ready: number; end: number }
export type FindKind = 'pumpe' | 'goldente' | 'strudel';
export const FINDS: Record<FindKind, { name: string; note: string }> = {
  pumpe: { name: 'Luftpumpe', note: 'Wer zuerst da ist, bekommt 3 Puste.' },
  goldente: { name: 'Goldente', note: 'Wer zuerst da ist, bekommt 1 Punkt.' },
  strudel: { name: 'Strudel', note: 'Bremst alle auf dieser Bahn.' },
};

export interface State {
  t: number;
  toys: Toy[];
  puste: [number, number];
  score: [number, number];
  /** First four are the hand, the rest waits. */
  cards: [Kind[], Kind[]];
  plays: Play[];
  /** Puste per second relative to normal, 1 unless a side gets a head start. */
  boost: [number, number];
  next: number;
  over: boolean;
  finds: Find[];
}

export type Event =
  | { e: 'hit'; from: Toy; to: Toy; dmg: number }
  | { e: 'pop'; toy: Toy }
  | { e: 'goal'; toy: Toy; pts: number }
  | { e: 'play'; s: Side; k: Kind; l: number }
  | { e: 'wave'; s: Side; l: number }
  | { e: 'heal'; from: Toy; to: Toy }
  | { e: 'jump'; toy: Toy }
  | { e: 'find'; find: Find; s: Side }
  | { e: 'phase'; name: 'endspurt' | 'verlaengerung' | 'ende' };

export const LANES = 3;
export const HAND = 4;
export const LENGTH = 90;
export const ENDSPURT = 60;
export const OVERTIME = 30;
export const MAX_PUSTE = 10;
export const RATE = 0.46;
/** Close to the other edge the jets push against everyone. That gives the defender time to answer. */
export const JETS = 40;
export const DRAG = 0.55;
export const TICK = 0.05;
/** Both sides count from opposite ends, so the last digit differs. This keeps it from deciding anything. */
const EPS = 1e-6;
const PUSH = 26, NUDGE = 5;
const HEAL = 9;

export function start(mine: Kind[], theirs: Kind[], boost = 1, finds: Find[] = []): State {
  return {
    t: 0, toys: [], puste: [5, 5], score: [0, 0], cards: [[...mine], [...theirs]],
    plays: [], boost: [1, boost], next: 1, over: false, finds,
  };
}

/** `light` leaves the log of plays behind, which a look ahead never needs. */
export function clone(s: State, light = false): State {
  const toys = new Array<Toy>(s.toys.length);
  for (let i = 0; i < toys.length; i++) toys[i] = { ...s.toys[i]! };
  return {
    t: s.t, toys, puste: [s.puste[0], s.puste[1]], score: [s.score[0], s.score[1]],
    cards: [s.cards[0].slice(), s.cards[1].slice()], plays: light ? [] : s.plays.map((p) => ({ ...p })),
    boost: [s.boost[0], s.boost[1]], next: s.next, over: s.over, finds: s.finds,
  };
}

export const rate = (s: State, side: Side): number => RATE * s.boost[side] * (s.t >= ENDSPURT ? 2 : 1);
export const canPlay = (s: State, side: Side, slot: number): boolean => {
  const k = s.cards[side][slot];
  return !s.over && slot < HAND && k !== undefined && s.puste[side] >= UNITS[k].cost;
};

/** Places a card. Returns the play, or null when it was not allowed. */
export function play(s: State, side: Side, slot: number, lane: number, ev?: Event[]): Play | null {
  if (!canPlay(s, side, slot)) return null;
  const cards = s.cards[side];
  const k = cards[slot]!;
  const u = UNITS[k];
  s.puste[side] -= u.cost;
  if (cards.length > HAND) {
    cards[slot] = cards[HAND]!;
    cards.splice(HAND, 1);
    cards.push(k);
  }
  const p: Play = { id: s.next++, s: side, k, l: lane, t: s.t, max: u.pts * u.count, got: 0, live: u.count };
  s.plays.push(p);
  ev?.push({ e: 'play', s: side, k, l: lane });
  if (k === 'welle') {
    ev?.push({ e: 'wave', s: side, l: lane });
    for (const o of s.toys) if (o.s !== side && o.l === lane) { o.push = PUSH; hurt(o, u.dmg, ev); }
    sweep(s, ev);
  }
  for (let i = 0; i < u.count; i++) {
    const depth = k === 'luftmatratze' ? 24 : 2 - i * 1.4;
    s.toys.push({
      id: s.next++, k, s: side, l: lane, p: side === 0 ? depth : 100 - depth, hp: u.hp, cd: 0.35, slow: 0, stun: 0,
      push: 0, jump: k === 'delfin' || k === 'frosch' ? 1 : 0, air: 0, life: u.life ?? 1e9, play: p.id, n: i,
    });
  }
  return p;
}

function hurt(o: Toy, dmg: number, ev?: Event[], from?: Toy): void {
  o.hp -= dmg;
  if (ev && from) ev.push({ e: 'hit', from, to: o, dmg });
}

function sweep(s: State, ev?: Event[]): void {
  let gone = false;
  for (const o of s.toys) if (o.hp <= 0 || o.life <= 0) { gone = true; ev?.push({ e: 'pop', toy: o }); drop(s, o); }
  if (gone) s.toys = s.toys.filter((o) => o.hp > 0 && o.life > 0);
}

function drop(s: State, o: Toy): void {
  for (let i = s.plays.length - 1; i >= 0; i--) if (s.plays[i]!.id === o.play) { s.plays[i]!.live--; return; }
}

/** How much of the other side stands ahead of `o` on lane `l`. */
const inWay = (toys: Toy[], o: Toy, l: number): number => toys.reduce((n, e) => n + (e.s !== o.s && e.l === l && (e.p - o.p) * (o.s === 0 ? 1 : -1) > EPS ? UNITS[e.k].cost / UNITS[e.k].count : 0), 0);

/** One step. Hits of the same step land together, so neither side has an advantage. */
export function step(s: State, dt: number, ev?: Event[]): void {
  if (s.over) return;
  const before = s.t;
  s.t += dt;
  for (const side of [0, 1] as const) s.puste[side] = Math.min(MAX_PUSTE, s.puste[side] + rate(s, side) * dt);
  if (before < ENDSPURT && s.t >= ENDSPURT) ev?.push({ e: 'phase', name: 'endspurt' });

  const toys = s.toys;
  let whirl = -1;
  let find: Find | null = null;
  // The list is shared between copies, so it is replaced, never changed.
  for (const f of s.finds) if (s.t >= f.ready && s.t < f.end) { if (f.k === 'strudel') whirl = f.l; else find = f; }
  const hits: [Toy, Toy, number][] = [];
  // Everyone looks at the pool as it was before this step, otherwise the order in the list would decide duels.
  const to: number[] = [];
  const aside: [Toy, number][] = [];
  let goals = false;
  for (const o of toys) {
    const u = UNITS[o.k];
    const dir = o.s === 0 ? 1 : -1;
    o.life -= dt;
    if (o.push > 0) {
      const d = Math.min(o.push, 65 * dt);
      o.push -= d;
      to.push(Math.min(99, Math.max(1, o.p - dir * d)));
      continue;
    }
    if (o.stun > 0) { o.stun -= dt; to.push(o.p); continue; }
    const pace = o.slow > 0 ? 0.5 : 1;
    if (o.slow > 0) o.slow -= dt;
    if (o.air > 0) { o.air -= dt; to.push(o.p + dir * 34 * dt); continue; }

    // Nearest enemy ahead in the same lane. Someone just past still counts as "here".
    let target: Toy | null = null;
    let best = 1e9;
    if (u.dmg > 0) for (const e of toys) {
      if (e.s === o.s || e.l !== o.l || e.air > 0) continue;
      const d = (e.p - o.p) * dir;
      if (d > -2.5 - EPS && d < best - EPS) { best = d; target = e; }
    }
    if (target && o.k === 'delfin' && o.jump > 0 && best < 11 - EPS && best > EPS) {
      o.jump = 0;
      o.air = 0.62;
      ev?.push({ e: 'jump', toy: o });
      to.push(o.p);
      continue;
    }
    if (target && o.k === 'frosch' && o.jump > 0 && best < 11 - EPS && best > EPS) {
      o.jump = 0;
      o.air = 0.34;
      aside.push([o, o.l === 1 ? (inWay(toys, o, 0) <= inWay(toys, o, 2) ? 0 : 2) : 1]);
      ev?.push({ e: 'jump', toy: o });
      to.push(o.p);
      continue;
    }
    o.cd -= dt * pace;
    if (target && best <= u.range + EPS) {
      to.push(o.p);
      if (o.cd <= 0) {
        o.cd = u.cd;
        if (u.splash) {
          for (const e of toys) if (e.s !== o.s && e.l === o.l && e.air <= 0 && Math.abs(e.p - target.p) <= u.splash + EPS) hits.push([o, e, u.dmg]);
        } else {
          hits.push([o, target, PREY[o.k]?.includes(target.k) ? 1e4 : u.dmg]);
          if (target.k === 'kugelfisch' && u.range < 10 && o.k !== 'schildkroete' && !PREY[o.k]?.includes(target.k)) hits.push([target, o, SPIKES]);
        }
        if (o.k === 'rochen') {
          let left = 2;
          for (const e of toys) if (left > 0 && e !== target && e.s !== o.s && e.l === o.l && e.air <= 0 && Math.abs(e.p - target.p) <= 14 + EPS) { hits.push([o, e, u.dmg / 2]); left--; }
        }
      }
    } else {
      // Nobody bites the moment they meet: slow hitters need a moment to swing.
      o.cd = Math.max(o.cd, 0.35 * u.cd);
      const left = o.s === 0 ? 100 - o.p : o.p;
      to.push(o.p + dir * u.speed * pace * (left < JETS + EPS ? DRAG : 1) * (o.l === whirl ? 0.35 : 1) * dt);
    }
    if (o.k === 'flamingo') {
      o.jump -= dt;
      if (o.jump <= -1) {
        o.jump = 0;
        for (const f of toys) {
          if (f.s === o.s && f.l === o.l && f !== o && Math.abs(f.p - o.p) < 30 - EPS && f.hp < UNITS[f.k].hp) {
            f.hp = Math.min(UNITS[f.k].hp, f.hp + HEAL);
            ev?.push({ e: 'heal', from: o, to: f });
          }
        }
      }
    }
  }
  for (let i = 0; i < toys.length; i++) {
    const o = toys[i]!;
    o.p = to[i]!;
    if (o.p >= 100 - EPS || o.p <= EPS) goals = true;
  }
  for (const [o, l] of aside) o.l = l;
  if (find) {
    let who = -1;
    let near = 4;
    for (const o of toys) if (o.l === find.l && o.air <= 0) {
      const d = Math.abs(o.p - find.p);
      if (d < near) { near = d; who = o.s; } else if (d === near && who !== o.s) who = -1;
    }
    if (who >= 0) {
      const f = find;
      s.finds = s.finds.filter((x) => x !== f);
      if (f.k === 'pumpe') s.puste[who as Side] = Math.min(MAX_PUSTE, s.puste[who as Side] + 3);
      else s.score[who as Side]++;
      ev?.push({ e: 'find', find: f, s: who as Side });
    }
  }
  for (const [from, at, dmg] of hits) {
    hurt(at, dmg, ev, from);
    if (from.k === 'qualle') at.slow = 2.5;
    if (from.k === 'rochen') at.stun = Math.max(at.stun, 0.5);
    if (from.k === 'robbe' && UNITS[at.k].speed > 0) at.push = Math.max(at.push, NUDGE);
  }
  if (hits.length || toys.some((o) => o.life <= 0)) sweep(s, ev);

  if (goals) {
    for (const o of s.toys) {
      if (o.p < 100 - EPS && o.p > EPS) continue;
      const own = o.s === 0 ? o.p >= 100 - EPS : o.p <= EPS;
      if (!own) { o.p = Math.min(99.5, Math.max(0.5, o.p)); continue; }
      const pts = UNITS[o.k].pts;
      s.score[o.s] += pts;
      const p = s.plays.find((x) => x.id === o.play);
      if (p) { p.got += pts; p.live--; }
      ev?.push({ e: 'goal', toy: o, pts });
      o.hp = -1e9;
    }
    s.toys = s.toys.filter((o) => o.hp > -1e8);
  }

  if (before < LENGTH && s.t >= LENGTH && s.score[0] === s.score[1]) ev?.push({ e: 'phase', name: 'verlaengerung' });
  if (s.t >= LENGTH && (s.score[0] !== s.score[1] || s.t >= LENGTH + OVERTIME)) {
    s.over = true;
    ev?.push({ e: 'phase', name: 'ende' });
  }
}

/** Zero to three finds, in the middle so nobody is closer. */
export function drift(r: Rng): Find[] {
  const out: Find[] = [];
  let t = 12 + r() * 14;
  while (t < 78) {
    const x = r();
    const k: FindKind = x < 0.5 ? 'pumpe' : x < 0.75 ? 'goldente' : 'strudel';
    out.push({ k, l: Math.floor(r() * LANES), p: 50, t, ready: t + 4, end: t + (k === 'strudel' ? 14 : 24) });
    t += 22 + r() * 30;
  }
  return out;
}

export const result = (s: State): 1 | 0 | 0.5 => (s.score[0] > s.score[1] ? 1 : s.score[0] < s.score[1] ? 0 : 0.5);
