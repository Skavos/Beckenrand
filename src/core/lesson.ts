import { HAND, clone, play, rate, step, type Play, type State } from './sim.ts';
import { UNITS, type Kind } from './units.ts';

/**
 * The one moment of a duel that was worth the most: where most points got through although a card in hand would have
 * stopped them. Not an opinion: every suggestion was played out from exactly that situation.
 */
export interface Moment { s: State; play: Play }
export interface Lesson {
  /** The pool at that moment, playable again from here. */
  s: State;
  /** The opposing play it is about. */
  play: number;
  k: Kind; lane: number; lost: number;
  /** What would have helped, null when there was not enough puste for anything. */
  best: { k: Kind; saved: number; /** Nothing at all would have come through. */ all: boolean; /** Only after waiting for puste. */ wait: boolean } | null;
  puste: number;
}

/** Keeps the pool as it was just after each opposing play. */
export class Notebook {
  readonly list: Moment[] = [];
  note(s: State, p: Play): void {
    if (p.max > 0) this.list.push({ s: clone(s), play: { ...p } });
  }
}

/** Points that play still makes when `slot` goes into its lane after `delay` seconds and nobody plays anything else. */
export function through(s: State, p: { id: number; l: number }, slot: number | null, delay: number, puste?: number): number {
  const c = clone(s);
  const own = c.plays.find((x) => x.id === p.id);
  if (!own) return 0;
  const from = own.got;
  c.finds = [];
  if (puste !== undefined) c.puste[0] = puste;
  for (let t = 0; t < delay && !c.over; t += 0.1) step(c, 0.1);
  if (slot !== null && !play(c, 0, slot, p.l)) return Infinity;
  for (let t = 0; t < 45 && own.live > 0 && !c.over; t += 0.1) step(c, 0.1);
  return own.got - from;
}

/** Nobody reacts at once, and nobody always reacts equally fast. A hint has to hold for both. */
const SEE = 0.6, LATE = 0.8, PATIENCE = 4;

export function lesson(book: Moment[], end: State): Lesson | null {
  const got = (p: Play): number => end.plays.find((x) => x.id === p.id)?.got ?? 0;
  const worst = book.filter((m) => got(m.play) > 0 && m.play.t < 86).sort((a, b) => got(b.play) - got(a.play)).slice(0, 4);
  let fallback: Lesson | null = null;
  for (const m of worst) {
    const none = through(m.s, m.play, null, 0);
    if (none <= 0) continue;
    let best: Lesson['best'] = null;
    let affordable = false;
    const now = m.s.puste[0] + rate(m.s, 0) * SEE;
    for (let slot = 0; slot < HAND; slot++) {
      const k = m.s.cards[0][slot];
      if (!k) continue;
      const missing = Math.max(0, (UNITS[k].cost - now) / rate(m.s, 0));
      if (missing > PATIENCE) continue;
      if (missing === 0) affordable = true;
      const at = SEE + (missing > 0 ? missing + 0.15 : 0);
      const saved = none - Math.max(through(m.s, m.play, slot, at), through(m.s, m.play, slot, at + LATE));
      if (saved <= 0) continue;
      if (!best || saved > best.saved || (saved === best.saved && UNITS[k].cost < UNITS[best.k].cost)) best = { k, saved, all: saved === none, wait: missing > 0 };
    }
    const base = { s: m.s, play: m.play.id, k: m.play.k, lane: m.play.l, lost: got(m.play), puste: Math.floor(now) };
    if (best && best.saved * 2 >= none) return { ...base, best };
    // "Save some puste" is only good advice when more puste would really have helped.
    if (!best && !affordable && !fallback && m.s.cards[0].slice(0, HAND).some((_, slot) => through(m.s, m.play, slot, SEE, 10) === 0)) fallback = { ...base, best: null };
  }
  return fallback;
}
