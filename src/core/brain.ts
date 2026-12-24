import { gumbel, type Rng } from './rng.ts';
import { HAND, LANES, LENGTH, MAX_PUSTE, canPlay, clone, play, step, type Side, type State } from './sim.ts';
import { UNITS, type Kind } from './units.ts';

/**
 * The computer player. It obeys the same rules as the player: same puste, no hidden help. And it knows only what
 * somebody attentive at the other edge would know: the pool, the puste of both sides (anyone can count along, and the
 * player sees his as well), and the toys that were already sent in this duel. Never the cards in the player's hand.
 * It tries every possible move in a copy of the pool, watches what would happen, and takes the best one.
 * Strength comes only from how carefully it looks and how quickly it reacts.
 */
export interface Move { slot: number; lane: number } // slot -1 = wait
export const WAIT: Move = { slot: -1, lane: 0 };

export interface Style {
  /** Above 1 it would rather score, below 1 it would rather hold. */
  attack: number;
  /** What a saved puste is worth. High = patient. */
  thrift: number;
  /** Extra value for a lane it is already pushing in, negative for spreading out. */
  focus: number;
  /** Toys it likes to use. */
  love?: Kind[];
  /** Holds back until somebody comes, unless the puste is nearly full. */
  wait?: number;
  /** Saves up, then sends everything at once. */
  flood?: number;
  /** Sends something off as soon as it can. */
  rush?: number;
  /** Goes where nobody is in the way. */
  gaps?: number;
}

export interface Mind extends Style {
  /** How blurred its judgement is, in points. */
  noise: number;
  /** Seconds between two looks at the pool. */
  every: number;
  /** Seconds from deciding to acting. */
  delay: number;
  /** How far it looks ahead, in seconds. */
  ahead: number;
  /** An idea has to beat waiting by this much. */
  margin: number;
  /** How many of its best ideas it checks against the best answer. */
  reply: number;
}

export const CALM: Style = { attack: 1, thrift: 1, focus: 0 };
const DT = 0.1;

/** What a toy in the water is worth, in points. */
function worth(s: State, side: Side): number {
  let v = 0;
  for (const o of s.toys) {
    if (o.s !== side) continue;
    const u = UNITS[o.k];
    const way = side === 0 ? o.p / 100 : 1 - o.p / 100;
    v += (u.cost / u.count) * (0.3 + 0.7 * (o.hp / u.hp)) * (0.2 + 0.35 * way);
  }
  return v;
}

/** Saved puste is worth more than most toys in the water: whoever answers second, answers better. */
const purse = (x: number): number => 1.3 * Math.min(x, 8) + 0.35 * Math.max(0, Math.min(x, MAX_PUSTE) - 8);

/** How good a position is for `side`, in points. */
export function value(s: State, side: Side, style: Style = CALM): number {
  const foe = (1 - side) as Side;
  const diff = s.score[side] - s.score[foe];
  let v = s.score[side] * style.attack - s.score[foe] * (2 - style.attack);
  if (s.t >= LENGTH) return v * 0.5 + (diff > 0 ? 6 : diff < 0 ? -6 : 0);
  v += worth(s, side) - worth(s, foe) + (purse(s.puste[side]) - purse(s.puste[foe])) * style.thrift;
  return v;
}

export function run(s: State, seconds: number): State {
  const end = Math.min(s.t + seconds, LENGTH + 30);
  while (s.t < end && !s.over) step(s, DT);
  return s;
}

export function moves(s: State, side: Side): Move[] {
  const out: Move[] = [WAIT];
  for (let slot = 0; slot < HAND; slot++) if (canPlay(s, side, slot)) for (let lane = 0; lane < LANES; lane++) {
    if (s.cards[side][slot] === 'welle' && !s.toys.some((o) => o.s !== side && o.l === lane)) continue;
    out.push({ slot, lane });
  }
  return out;
}

/**
 * The toys of `side` the other one has to reckon with: those it has seen in this duel. What went in last is not back
 * in the hand yet, everybody knows the order of the cards.
 */
export function known(s: State, side: Side): Kind[] {
  const sent = s.plays.filter((p) => p.s === side).map((p) => p.k), away = s.cards[side].length - HAND;
  return [...new Set(sent)].filter((k) => away <= 0 || !sent.slice(-away).includes(k));
}
/** What the other side might do now with these toys. Doing nothing is always one of the answers. */
export function answers(s: State, side: Side, kinds: Kind[]): { k: Kind | null; lane: number }[] {
  const out: { k: Kind | null; lane: number }[] = [{ k: null, lane: 0 }];
  for (const k of kinds) if (UNITS[k].cost <= s.puste[side]) for (let lane = 0; lane < LANES; lane++) {
    if (k === 'welle' && !s.toys.some((o) => o.s !== side && o.l === lane)) continue;
    out.push({ k, lane });
  }
  return out;
}

export function tryMove(s: State, side: Side, m: Move, ahead: number, style?: Style): number {
  const c = clone(s, true);
  if (m.slot >= 0) play(c, side, m.slot, m.lane);
  return value(run(c, ahead), side, style);
}

/** One decision, cut into small pieces so it never costs a frame. */
export class Thought {
  readonly list: Move[];
  readonly score: number[] = [];
  private i = 0;
  private top: number[] | null = null;
  private j = 0;
  private after: State | null = null;
  private answers: { k: Kind | null; lane: number }[] = [];
  private worst = 0;
  private readonly s: State;
  private readonly side: Side;
  private readonly mind: Mind;
  /** Taken off every card nobody forced it to play. Negative = it cannot wait to. */
  private readonly gate: number;
  private readonly expects: Kind[];
  constructor(s: State, side: Side, mind: Mind, gate = 0) {
    this.gate = gate;
    this.expects = known(s, (1 - side) as Side);
    this.s = clone(s, true);
    this.side = side;
    this.mind = mind;
    this.list = moves(s, side);
  }

  /** Works off one look ahead. Returns true when everything is judged. */
  work(): boolean {
    const { s, side, mind, list, score } = this;
    if (this.i < list.length) {
      const m = list[this.i]!;
      let v = tryMove(s, side, m, mind.ahead, mind);
      if (m.slot >= 0 && mind.focus) {
        const with_ = s.toys.some((o) => o.s === side && o.l === m.lane);
        v += with_ ? mind.focus : -mind.focus * 0.4;
      }
      if (m.slot >= 0) {
        const met = s.toys.some((o) => o.s !== side && o.l === m.lane);
        v += met ? -(mind.gaps ?? 0) * 0.5 : (mind.gaps ?? 0) - this.gate;
      }
      if (m.slot >= 0 && mind.love?.includes(s.cards[side][m.slot]!)) v += 1;
      score.push(v);
      this.i++;
      return this.i >= list.length && mind.reply === 0;
    }
    if (!this.top) {
      this.top = score.map((_, k) => k).sort((a, b) => score[b]! - score[a]!).slice(0, mind.reply);
      // What was not looked at closely must not win by accident.
      const rest = new Set(this.top);
      score.forEach((_, k) => { if (!rest.has(k)) score[k] = score[k]! - 1.5; });
      if (list.length === 1) return true;
    }
    const k = this.top[this.j]!;
    const foe = (1 - side) as Side;
    if (!this.after) {
      const c = clone(s, true);
      const m = list[k]!;
      if (m.slot >= 0) play(c, side, m.slot, m.lane);
      this.after = run(c, 0.7);
      this.answers = answers(c, foe, this.expects);
      this.worst = 1e9;
    }
    // The answer: whatever hurts most. Waiting is one of the answers too.
    const a = this.answers.pop()!;
    const d = clone(this.after, true);
    if (a.k) { d.cards[foe] = [a.k]; play(d, foe, 0, a.lane); }
    this.worst = Math.min(this.worst, value(run(d, mind.ahead - 0.7), side, mind));
    if (this.answers.length) return false;
    this.after = null;
    score[k] = 0.5 * score[k]! + 0.5 * this.worst;
    this.j++;
    return this.j >= this.top.length;
  }

  choose(blur: (key: string) => number): Move {
    let best = WAIT;
    let top = -1e9;
    this.list.forEach((m, k) => {
      const v = this.score[k]! - (m.slot < 0 ? 0 : this.mind.margin) + blur(m.slot < 0 ? '-' : this.s.cards[this.side][m.slot]! + m.lane);
      if (v > top) { top = v; best = m; }
    });
    return best;
  }
}

/** Drives one side over time. Call `tick` after every step of the pool. */
export class Pilot {
  private wake: number;
  private began = 0;
  private thought: Thought | null = null;
  private due: { at: number; move: Move; k: string } | null = null;
  /** A misjudgement stays for a while. Fresh noise on every look would punish looking often. */
  private blurs = new Map<string, number>();
  private clear = 0;
  private flooding = false;
  readonly side: Side;
  readonly mind: Mind;
  private readonly r: Rng;
  constructor(side: Side, mind: Mind, r: Rng, wake = 1.2) {
    this.side = side;
    this.mind = mind;
    this.r = r;
    this.wake = wake + r() * mind.every;
  }

  /** Starts in the middle of a duel instead of at its beginning. */
  sleep(t: number): void { this.wake += t; }

  private blur = (key: string): number => {
    let v = this.blurs.get(key);
    if (v === undefined) this.blurs.set(key, v = this.mind.noise > 0 ? gumbel(this.r) * this.mind.noise : 0);
    return v;
  };

  /** Habits that need a memory. */
  private gate(s: State): number {
    const x = s.puste[this.side], m = this.mind;
    if (x >= 9) this.flooding = true;
    else if (x < 3) this.flooding = false;
    if (m.flood) return this.flooding ? -m.flood * 0.6 : m.flood;
    if (m.wait) return x >= 9.5 ? 0 : m.wait;
    return -(m.rush ?? 0);
  }

  /** `budget` = how many looks ahead this call may cost. */
  tick(s: State, budget = 1e9): Move | null {
    if (this.due && s.t >= this.due.at) {
      const { move, k } = this.due;
      this.due = null;
      // The hand may have changed meanwhile, then the idea is void.
      if (s.cards[this.side][move.slot] === k && canPlay(s, this.side, move.slot)) return move;
    }
    if (!this.thought && !this.due && s.t >= this.wake) {
      if (s.t >= this.clear) { this.blurs.clear(); this.clear = s.t + 3 + 3 * this.r(); }
      this.thought = new Thought(s, this.side, this.mind, this.gate(s));
      this.began = s.t;
      this.wake = s.t + this.mind.every * (0.7 + 0.6 * this.r());
    }
    if (this.thought) {
      while (budget-- > 0) {
        if (!this.thought.work()) continue;
        const move = this.thought.choose(this.blur);
        if (move.slot >= 0) this.clear = 0;
        this.thought = null;
        if (move.slot >= 0) this.due = { at: this.began + this.mind.delay * (0.8 + 0.4 * this.r()), move, k: s.cards[this.side][move.slot]! };
        break;
      }
    }
    return null;
  }
}

/** Strength 0 to 10 as a mind. The steps between are mixed evenly. */
export function mind(level: number, style: Style = CALM): Mind {
  const x = Math.max(0, Math.min(10, level)) / 10;
  // Strong players keep their habits in check, for them every habit costs much more.
  const h = x <= 0.6 ? 1 : 1 - (x - 0.6) * 1.5;
  return {
    ...style,
    ...(style.wait ? { wait: style.wait * h } : {}), ...(style.flood ? { flood: style.flood * h } : {}),
    ...(style.rush ? { rush: style.rush * h } : {}), ...(style.gaps ? { gaps: style.gaps * h } : {}),
    noise: 8 * (1 - x) ** 1.7,
    every: 3.4 - 3 * x ** 0.8,
    delay: 1.4 - 1.25 * x ** 0.8,
    ahead: 6 + 2.5 * x,
    margin: 2.4,
    reply: x < 0.75 ? 2 : 3,
  };
}

/** A whole duel between two computer players, for tuning and tests. */
export function duel(s: State, a: Pilot, b: Pilot, dt = 0.1): State {
  while (!s.over) {
    step(s, dt);
    for (const p of [a, b]) {
      const m = p.tick(s);
      if (m) play(s, p.side, m.slot, m.lane);
    }
  }
  return s;
}
