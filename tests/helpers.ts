import { Pilot, type Style } from '../src/core/brain.ts';
import { mindOf } from '../src/core/rating.ts';
import { Diary } from '../src/core/review.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { drift, play, start, step, type Event, type State } from '../src/core/sim.ts';
import { ORDER, TEAM } from '../src/core/units.ts';

/** A whole duel between two computer players, with everything the app would see. */
export function match(seed: number, me: number, foe: number, o: { style?: Style; finds?: boolean; dt?: number } = {}): { s: State; diary: Diary; events: Event[] } {
  const r = rng(seed);
  const s = start(shuffle(r, ORDER).slice(0, TEAM), shuffle(r, ORDER).slice(0, TEAM), 1, o.finds === false ? [] : drift(r));
  const a = new Pilot(0, mindOf(me), r), b = new Pilot(1, mindOf(foe, o.style), r);
  const diary = new Diary(), events: Event[] = [];
  while (!s.over) {
    step(s, o.dt ?? 0.1, events);
    diary.tick(s);
    const m = a.tick(s);
    if (m) { diary.played(s, m); play(s, 0, m.slot, m.lane, events); }
    const q = b.tick(s);
    if (q && play(s, 1, q.slot, q.lane, events)) diary.came(s);
  }
  return { s, diary, events };
}
