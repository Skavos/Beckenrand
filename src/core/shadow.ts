import { WAIT, moves, tryMove, type Move } from './brain.ts';
import type { Rng } from './rng.ts';
import { canPlay, clone, type Side, type State } from './sim.ts';
import { ORDER, UNITS, type Kind } from './units.ts';

/**
 * The player's shadow: a small model that learns to play like the player, by watching.
 * Once a second it asks "which of all possible moves did they take, or did they wait?" and shifts its weights
 * towards that. It picks up strength (how closely moves follow what works), habits (favourite toys and lanes)
 * and tempo (how long they wait) at the same time. An old copy of it is an opponent: yourself, weeks ago.
 */
export const BEAT = 1;
const AHEAD = 7;
const BASE = 9;
export const SIZE = BASE + ORDER.length;

export interface Look { x: number[][]; list: Move[]; kinds: (Kind | null)[] }
export interface Sample { x: number[][]; y: number }

/** Someone average. The model starts here and only moves as far as the player's own moves pull it. */
export const PRIOR: number[] = [1.2, 0.9, -1.6, -0.4, 0, 0.3, 0, 0, 0, ...ORDER.map(() => 0)];

export class Eye {
  readonly list: Move[];
  private readonly s: State;
  private readonly side: Side;
  private readonly last: number;
  private readonly v: number[] = [];
  constructor(s: State, side: Side, last: number) {
    this.s = clone(s, true);
    this.side = side;
    this.last = last;
    this.list = moves(this.s, side);
  }
  work(): boolean {
    this.v.push(tryMove(this.s, this.side, this.list[this.v.length]!, AHEAD));
    return this.v.length >= this.list.length;
  }
  look(): Look {
    const { s, side, list, v } = this;
    const top = Math.max(...v);
    const busy = [0, 1, 2].map((l) => s.toys.filter((o) => o.l === l && o.s !== side && (side === 0 ? o.p < 60 : o.p > 40)).length);
    const own = [0, 1, 2].map((l) => s.toys.some((o) => o.l === l && o.s === side));
    const danger = busy.some((n, l) => n > 0 && !own[l]) ? 1 : 0;
    const kinds = list.map((m) => (m.slot < 0 ? null : s.cards[side][m.slot]!));
    const x = list.map((m, i) => {
      const f = new Array<number>(SIZE).fill(0);
      f[1] = Math.max(-4, (v[i]! - top) / 1.5);
      if (m.slot < 0) {
        f[0] = 1;
        f[2] = s.puste[side] / 10;
        f[3] = danger;
      } else {
        f[4] = UNITS[kinds[i]!].cost / 5;
        f[5] = busy[m.lane]! > 0 ? 1 : 0;
        f[6] = busy[m.lane] === 0 && !own[m.lane] ? 1 : 0;
        f[7] = own[m.lane] ? 1 : 0;
        f[8] = m.lane === this.last ? 1 : 0;
        f[BASE + ORDER.indexOf(kinds[i]!)] = 1;
      }
      return f;
    });
    return { x, list, kinds };
  }
}

export function odds(w: number[], x: number[][]): number[] {
  const z = x.map((f) => f.reduce((a, v, i) => a + v * w[i]!, 0));
  const top = Math.max(...z);
  const e = z.map((v) => Math.exp(v - top));
  const sum = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / sum);
}

/** Learns one duel. `seen` is the number of duels before it: the more, the smaller the steps. */
export function study(w0: number[], samples: Sample[], seen: number): number[] {
  const w = [...w0];
  const lr = 0.16 / Math.sqrt(1 + seen / 6);
  for (let round = 0; round < 3; round++) for (const { x, y } of samples) {
    const p = odds(w, x);
    for (let j = 0; j < SIZE; j++) {
      let g = x[y]![j]!;
      for (let i = 0; i < x.length; i++) g -= p[i]! * x[i]![j]!;
      w[j] = w[j]! + lr * (g - 0.002 * (w[j]! - PRIOR[j]!));
    }
  }
  return w;
}

/** Watches one side during a duel and collects what the shadow learns from. */
export class Watcher {
  readonly samples: Sample[] = [];
  private eye: Eye | null = null;
  private done: Look | null = null;
  private at = 0;
  private last = -1;
  private did: Move | null = null;
  private readonly side: Side;
  constructor(side: Side = 0) { this.side = side; }

  /** Call right before the player's card is placed. */
  played(m: Move): void {
    this.did ??= { ...m };
    this.last = m.lane;
  }
  tick(s: State, budget = 1e9): void {
    if (this.eye && !this.done) while (budget-- > 0) if (this.eye.work()) { this.done = this.eye.look(); break; }
    if (s.t < this.at || (this.eye && !this.done)) return;
    if (this.done) {
      const did = this.did ?? WAIT;
      const y = this.done.list.findIndex((m) => m.slot === did.slot && (m.slot < 0 || m.lane === did.lane));
      if (y >= 0 && this.done.list.length > 1) this.samples.push({ x: this.done.x, y });
    }
    this.did = null;
    this.done = null;
    this.eye = new Eye(s, this.side, this.last);
    this.at = s.t + BEAT;
  }
}

/** Plays like the shadow. Same shape as `Pilot`. */
export class ShadowPilot {
  readonly side: Side;
  private readonly w: number[];
  private readonly r: Rng;
  private eye: Eye | null = null;
  private at: number;
  private last = -1;
  constructor(side: Side, w: number[], r: Rng) {
    this.side = side;
    this.w = w;
    this.r = r;
    this.at = 1 + r() * 0.5;
  }
  /** Starts in the middle of a duel instead of at its beginning. */
  sleep(t: number): void { this.at += t; }
  tick(s: State, budget = 1e9): Move | null {
    if (!this.eye && s.t >= this.at) {
      this.eye = new Eye(s, this.side, this.last);
      this.at = s.t + BEAT;
    }
    if (this.eye) while (budget-- > 0) {
      if (!this.eye.work()) continue;
      const look = this.eye.look();
      this.eye = null;
      let x = this.r();
      const i = odds(this.w, look.x).findIndex((p) => (x -= p) <= 0);
      const m = look.list[Math.max(0, i)]!;
      if (m.slot >= 0 && s.cards[this.side][m.slot] === look.kinds[i] && canPlay(s, this.side, m.slot)) {
        this.last = m.lane;
        return m;
      }
      break;
    }
    return null;
  }
}
