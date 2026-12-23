// Does a shadow play as well as the one it watched? node tools/shadow.ts [duels to watch] [duels to test]
import { Pilot, mind } from '../src/core/brain.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { PRIOR, ShadowPilot, Watcher, study } from '../src/core/shadow.ts';
import { drift, play, result, start, step } from '../src/core/sim.ts';
import { ORDER } from '../src/core/units.ts';
const W = Number(process.argv[2] ?? 12), T = Number(process.argv[3] ?? 40);
const level = Number(process.argv[4] ?? 5);
let w = PRIOR;
const team = () => shuffle(rng(7), ORDER).slice(0, 6);
for (let n = 0; n < W; n++) {
  const r = rng(n + 50);
  const s = start(team(), shuffle(r, ORDER).slice(0, 6), 1, drift(r));
  const me = new Pilot(0, mind(level), r), foe = new Pilot(1, mind(level), r), eye = new Watcher(0);
  while (!s.over) { step(s, 0.1); eye.tick(s); const a = me.tick(s); if (a) { eye.played(a); play(s, 0, a.slot, a.lane); } const b = foe.tick(s); if (b) play(s, 1, b.slot, b.lane); }
  w = study(w, eye.samples, n);
}
console.log('level', level, w.slice(0, 9).map((x) => x.toFixed(2)).join(' '));
for (const other of [level]) {
  let win = 0, plays = 0, his = 0;
  for (let n = 0; n < T; n++) {
    const r = rng(n + 900);
    const s = start(team(), team(), 1, drift(r));
    const me = new ShadowPilot(0, w, r), foe = new Pilot(1, mind(other), r);
    while (!s.over) { step(s, 0.1); const a = me.tick(s); if (a) play(s, 0, a.slot, a.lane); const b = foe.tick(s); if (b) play(s, 1, b.slot, b.lane); }
    win += result(s); plays += s.plays.filter((p) => p.s === 0).length; his += s.plays.filter((p) => p.s === 1).length;
  }
  console.log(`shadow of ${level} against ${other}: ${(100 * win / T).toFixed(0)} %, plays ${(plays / T).toFixed(0)} vs ${(his / T).toFixed(0)}`);
}
