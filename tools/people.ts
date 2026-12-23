// Made-up players over weeks: does the game stay close, does it get frustrating or dull, when does what arrive?
// node tools/people.ts [seeds] [duels]. They are assumptions, not people. They show whether the rules hold up, not whether it is fun.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { CALM, Pilot, type Mind } from '../src/core/brain.ts';
import { EXAMS, aim, examRival, finish, nextRival, teamWith, within } from '../src/core/director.ts';
import { boostOf, mindOf } from '../src/core/rating.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { fresh, type Ease, type Save } from '../src/core/save.ts';
import { ENDSPURT, canPlay, play, result, start, step, type Event } from '../src/core/sim.ts';
import { waves } from '../src/core/skills.ts';

/** First value on day one, second where practice leads. Practice helps fast at first, then slowly (power law). */
interface Person {
  name: string; ease: Ease; perDay: number; everyDays: number;
  /** Seconds between two looks, seconds to react, misjudgement in points. */
  look: [number, number]; react: [number, number]; blur: [number, number];
  /** Taps the wrong lane this often. */ slip: number;
  /** Stops for that many days after so many duels. */ gap?: [number, number];
}
const PEOPLE: Person[] = [
  { name: 'Neuling', ease: 'normal', perDay: 3, everyDays: 1, look: [3.4, 1.5], react: [1.4, 0.7], blur: [11, 2.5], slip: 0.05 },
  { name: 'Taktiker', ease: 'normal', perDay: 4, everyDays: 1, look: [3, 1.8], react: [1.3, 0.8], blur: [7, 0.8], slip: 0.02 },
  { name: 'Schneller', ease: 'fordernd', perDay: 8, everyDays: 1, look: [1.5, 0.7], react: [0.7, 0.4], blur: [6, 1.2], slip: 0.05 },
  { name: 'Selten da', ease: 'normal', perDay: 2, everyDays: 3, look: [3.2, 2], react: [1.3, 0.9], blur: [10, 4], slip: 0.05 },
  { name: 'Lernt kaum', ease: 'locker', perDay: 3, everyDays: 1, look: [3.6, 2.8], react: [1.5, 1.2], blur: [12, 8.5], slip: 0.08 },
  { name: 'Mit Pause', ease: 'normal', perDay: 4, everyDays: 1, look: [2.8, 1.4], react: [1.2, 0.7], blur: [9, 2], slip: 0.04, gap: [70, 35] },
];
interface Row { who: number; wins: number[]; gaps: number[]; late: number[]; choices: number[]; plays: number[]; unlocked: number[]; badges: Record<string, number>; said: [number, number][]; rating: number[]; afterGap: number[]; finds: number }

function life(who: number, seed: number, N: number): Row {
  const p = PEOPLE[who]!, r = rng(seed * 977 + who);
  let s: Save = { ...fresh(), ease: p.ease }, day = 0, known = 0, bump = 0;
  const row: Row = { who, wins: [], gaps: [], late: [], choices: [], plays: [], unlocked: [], badges: {}, said: [], rating: [], afterGap: [], finds: 0 };
  const mix = ([a, b]: [number, number]): number => b + (a - b) * (1 + known / 6) ** -0.6;
  let paused = -1;
  for (let n = 0; n < N; n++) {
    if (p.gap && n === p.gap[0]) { day += p.gap[1]; known *= 0.45; paused = n; }
    const date = new Date(2027, 0, 1 + day, 19);
    const v = nextRival(s, r);
    if (v.fresh) bump = 1;
    // A new toy costs some judgement until it is familiar.
    const mind: Mind = { ...mindOf(5, CALM), every: mix(p.look), delay: mix(p.react), noise: mix(p.blur) * (1 + 0.35 * bump), ahead: 5 + 2.5 * (1 - (1 + known / 6) ** -0.6), reply: 2 };
    const duel = (rival: typeof v, team: Save['team']) => {
      const st = start(shuffle(r, team), rival.team, boostOf(rival.level), rival.finds), me = new Pilot(0, mind, r), foe = new Pilot(1, mindOf(rival.level, rival.style), r);
      let last = 0, open = 0, looks = 0, awake = 0; const ev: Event[] = [];
      // Now and then something else needs attention for a while.
      const away = r() < 0.08 ? 15 + r() * 60 : 1e9;
      while (!st.over) {
        const lead = Math.sign(st.score[0] - st.score[1]); step(st, 0.1, ev);
        if (Math.sign(st.score[0] - st.score[1]) !== lead) last = st.t;
        if (st.t - awake > 1) { awake = st.t; looks++; open += [0, 1, 2, 3].filter((i) => canPlay(st, 0, i)).length * 3; }
        const a = me.tick(st);
        if (a && !(st.t > away && st.t < away + 8)) play(st, 0, a.slot, r() < p.slip ? Math.floor(r() * 3) : a.lane);
        const b = foe.tick(st); if (b) play(st, 1, b.slot, b.lane);
      }
      return { st, last, open: open / looks };
    };
    const said = aim(s), d = duel(v, teamWith(s, v.fresh).team), res = result(d.st);
    const f = finish(s, v, { res, score: d.st.score, waves: waves(d.st), samples: [] }, date, r);
    s = f.save; known++; bump *= 0.6;
    row.wins.push(res); row.gaps.push(Math.abs(d.st.score[0] - d.st.score[1])); row.late.push(+(d.last >= ENDSPURT)); row.choices.push(d.open); row.plays.push(d.st.plays.filter((x) => x.s === 0).length);
    row.unlocked.push(s.unlocked); row.said.push([said, res]); row.rating.push(s.rating.r); row.finds += +!!f.change.find;
    if (paused >= 0 && n < paused + 12) row.afterGap.push(res);
    // Tries a badge as soon as the game says it can be done.
    const e = within(s);
    if (e && n % 3 === 0) {
      const x = examRival(e, r), q = duel(x, s.team), g = finish(s, x, { res: result(q.st), score: q.st.score, waves: waves(q.st), samples: [] }, date, r);
      row.badges[`${e.id} tries`] = (row.badges[`${e.id} tries`] ?? 0) + 1;
      if (g.change.passed) row.badges[e.id] = n + 1;
      s = g.save;
    }
    if (n % p.perDay === p.perDay - 1) day += p.everyDays;
  }
  return row;
}

if (!isMainThread) parentPort!.postMessage((workerData as [number, number, number][]).map((j) => life(...j)));
else {
  const seeds = Number(process.argv[2] ?? 5), N = Number(process.argv[3] ?? 150);
  const jobs = PEOPLE.flatMap((_, w) => Array.from({ length: seeds }, (_, i) => [w, i + 1, N] as [number, number, number]));
  const rows = (await Promise.all([0, 1, 2, 3].map((k) => new Promise<Row[]>((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % 4 === k) }); w.once('message', ok); w.once('error', no); })))).flat();
  const mean = (x: number[]): number => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
  const pct = (x: number): string => `${Math.round(100 * x)} %`;
  const runs = (w: number[], v: number): number[] => { const out: number[] = []; let c = 0; for (const x of [...w, -1]) if (x === v) c++; else { if (c) out.push(c); c = 0; } return out; };
  PEOPLE.forEach((p, i) => {
    const x = rows.filter((r) => r.who === i), part = (key: 'wins' | 'gaps' | 'late' | 'choices' | 'plays', a: number, b: number): number => mean(x.flatMap((r) => r[key].slice(a, b)));
    console.log(`\n${p.name} (${p.ease})`);
    console.log(`  wins: first 5 ${pct(part('wins', 0, 5))}, 6 to 20 ${pct(part('wins', 5, 20))}, 21 to 60 ${pct(part('wins', 20, 60))}, after ${pct(part('wins', 60, N))}`);
    const worst = x.map((r) => Math.max(0, ...runs(r.wins, 0))), four = mean(x.map((r) => (100 * runs(r.wins, 0).filter((c) => c >= 4).length) / N)), dull = mean(x.map((r) => (100 * runs(r.wins, 1).filter((c) => c >= 7).length) / N));
    console.log(`  longest run of losses ${worst.join(' ')}, four or more in a row ${four.toFixed(1)} times per 100 duels, seven wins in a row ${dull.toFixed(1)} times`);
    console.log(`  one point or none apart ${pct(mean(x.flatMap((r) => r.gaps.map((g) => +(g <= 1)))))}, five or more apart ${pct(mean(x.flatMap((r) => r.gaps.map((g) => +(g >= 5)))))}, lead changed in the last third ${pct(part('late', 0, N))}`);
    console.log(`  toys known after 5, 10, 20, 40, 80 duels: ${[5, 10, 20, 40, 80].map((n) => mean(x.map((r) => r.unlocked[n - 1]!)).toFixed(1)).join(' ')}`);
    console.log(`  possible moves at a glance: first 5 duels ${part('choices', 0, 5).toFixed(1)}, after 60 ${part('choices', 60, N).toFixed(1)}, own moves per duel ${part('plays', 0, 5).toFixed(0)} then ${part('plays', 60, N).toFixed(0)}`);
    console.log(`  strength after 10, 50, ${N} duels: ${[10, 50, N].map((n) => Math.round(mean(x.map((r) => r.rating[n - 1]!)))).join(' ')}, patterns found ${mean(x.map((r) => r.finds)).toFixed(0)}`);
    console.log(`  badges: ${EXAMS.map((e) => { const got = x.filter((r) => r.badges[e.id]), t = mean(x.map((r) => r.badges[`${e.id} tries`] ?? 0)); return t ? `${e.name} ${got.length} of ${x.length}${got.length ? ` after ${Math.round(mean(got.map((r) => r.badges[e.id]!)))} duels` : ''}, ${t.toFixed(1)} tries` : ''; }).filter(Boolean).join('; ') || 'none'}`);
    if (p.gap) console.log(`  after ${p.gap[1]} days off: wins in the next 12 duels ${pct(mean(x.flatMap((r) => r.afterGap)))}`);
  });
}
