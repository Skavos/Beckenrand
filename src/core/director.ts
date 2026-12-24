import { CALM, type Style } from './brain.ts';
import { gauss, gumbel, pick, shuffle, type Rng } from './rng.ts';
import { SURE, chance, levelOf, rate, ratingOf, rested, rivalFor } from './rating.ts';
import { dayOf, daysBetween, type Ease, type Save, type Snap } from './save.ts';
import { drift, type Find } from './sim.ts';
import { defend, learn, type Wave } from './skills.ts';
import { study, type Sample } from './shadow.ts';
import { ORDER, START, TEAM, type Kind } from './units.ts';

/** Who stands at the other edge. */
export type Face = 'bademeister' | 'fruehschwimmerin' | 'springer' | 'kioskfrau' | 'taucher' | 'bomber' | 'trainerin' | 'lehrer' | 'schatten';
const AT = [2.5, 5.5, 9] as const;
interface Persona { face: Face; name: string; plays: string; style: Style; /** Stronger or weaker than a plain player of the same level, at the levels in `AT`, measured with `tools/styles.ts`. */ off: [number, number, number] }
export const PERSONAS: Persona[] = [
  { face: 'bademeister', name: 'Der Bademeister', plays: 'Wartet, bis du kommst, und kontert.', style: { attack: 0.95, thrift: 1.05, focus: 0, wait: 6 }, off: [60, 110, 0] },
  { face: 'fruehschwimmerin', name: 'Die Frühschwimmerin', plays: 'Sammelt Puste und schickt dann viel auf einmal.', style: { attack: 1.05, thrift: 1, focus: 0.8, flood: 11 }, off: [-10, 30, -95] },
  { face: 'springer', name: 'Der Turmspringer', plays: 'Greift sofort an und hört nicht auf.', style: { attack: 1.1, thrift: 0.8, focus: 0, rush: 1.5 }, off: [-20, -115, -105] },
  { face: 'kioskfrau', name: 'Die Kioskfrau', plays: 'Schickt viele kleine Tiere.', style: { attack: 1, thrift: 0.95, focus: -0.3, love: ['enten', 'schwertfisch', 'qualle'] }, off: [40, -50, -20] },
  { face: 'taucher', name: 'Der Taucher', plays: 'Sucht sich freie Bahnen.', style: { attack: 1.05, thrift: 1, focus: -0.6, gaps: 1.8 }, off: [-15, -115, -165] },
  { face: 'bomber', name: 'Der Arschbomber', plays: 'Schickt am liebsten große Tiere.', style: { attack: 1, thrift: 1.05, focus: 0.3, love: ['hai', 'schildkroete', 'kugelfisch'] }, off: [35, 55, -75] },
  { face: 'trainerin', name: 'Die Trainerin', plays: 'Baut Gruppen auf einer Bahn.', style: { attack: 1, thrift: 1, focus: 1.5, love: ['krake', 'flamingo', 'rochen'] }, off: [15, -40, -185] },
];

/** The true strength of a character at a level. A habit costs a strong player more than a weak one. */
export function strength(who: Persona, level: number): number {
  const [a, b, c] = who.off, x = Math.max(AT[0], Math.min(AT[2], level));
  return ratingOf(level) + (x < AT[1] ? a + ((b - a) * (x - AT[0])) / (AT[1] - AT[0]) : b + ((c - b) * (x - AT[1])) / (AT[2] - AT[1]));
}
/** The level at which a character is as strong as wanted. */
function levelFor(who: Persona, wish: number): number {
  let lo = levelOf(wish) - 6, hi = lo + 12;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (strength(who, m) < wish) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export interface Rival {
  mode: 'duell' | 'pruefung' | 'schatten';
  face: Face; name: string; plays: string;
  style: Style; level: number; rating: number;
  team: Kind[];
  /** The toys this duel is meant to practise. */
  focus: Kind[];
  /** Joins with this duel, for both sides. */
  fresh: Kind | null;
  finds: Find[];
  seed: number;
  snap?: Snap;
  exam?: string;
}

/** How often the player should win. Close duels are the exciting ones, but nobody likes to lose most of them. */
export const TARGET: Record<Ease, number> = { locker: 0.75, normal: 0.62, fordernd: 0.48 };

/** After losses it gets easier for a moment, after a run of wins a bit harder. */
export function aim(s: Save): number {
  const f = s.form;
  let p = TARGET[s.ease];
  // Luck, style and tempo shift the real win rate a little. This pulls it back to where it should be.
  if (f.length >= 6) p -= 0.45 * (f.reduce((a, b) => a + b, 0) / f.length - TARGET[s.ease]);
  if (f.length >= 2 && f.at(-1) === 0 && f.at(-2) === 0) p += f.at(-3) === 0 ? 0.22 : 0.13;
  if (f.length >= 3 && f.slice(-3).every((x) => x === 1)) p -= 0.08;
  return Math.min(0.9, p);
}

/** A new toy comes when the ones so far are mostly under control, or after a few duels anyway. */
export function ready(s: Save): boolean {
  if (s.unlocked >= ORDER.length || s.rounds === 0) return false;
  if (s.unlocked < TEAM) return s.since >= 1;
  if (s.since < 2) return false;
  const known = ORDER.slice(0, s.unlocked).filter((k) => k !== 'welle' && k !== 'luftmatratze');
  const mean = known.reduce((a, k) => a + defend(s.skills, k, s.rating.r).p, 0) / known.length;
  return mean > 0.7 || s.since >= 5;
}

/** Picks what to practise: where there is something to gain, where the model is unsure, and what was not up lately. */
export function focus(s: Save, r: Rng, rival: number, from: Kind[]): Kind[] {
  const score = (k: Kind): number => {
    if (k === 'welle' || k === 'luftmatratze') return -1;
    const { p, sd } = defend(s.skills, k, rival);
    // A draw from what the model believes, instead of its mean: unsure toys get tried more often.
    const guess = Math.min(0.98, Math.max(0.02, p + gauss(r) * sd * 0.18));
    const gain = Math.exp(-(((guess - 0.76) / 0.16) ** 2) / 2);
    return gain + 0.06 * Math.min(6, s.rest[k] ?? 6) + gumbel(r) * 0.1;
  };
  return from.map((k) => [score(k), k] as const).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1]);
}

/** The team the player goes in with: a new toy takes the last place when the team is full. */
export function teamWith(s: Save, joins: Kind | null): { team: Kind[]; out: Kind | null } {
  if (!joins || s.team.includes(joins)) return { team: s.team, out: null };
  if (s.team.length < TEAM) return { team: [...s.team, joins], out: null };
  return { team: [...s.team.slice(0, -1), joins], out: s.team.at(-1)! };
}

export function nextRival(s: Save, r: Rng, last?: Face): Rival {
  const joins = ready(s) ? ORDER[s.unlocked]! : null;
  const free = ORDER.slice(0, s.unlocked + (joins ? 1 : 0));
  // While it is still unsure about the player it rather starts too easy.
  const wish = rivalFor(s.rating.r - 0.35 * Math.max(0, s.rating.sd - 60), aim(s));
  const who = pick(r, PERSONAS.filter((p) => p.face !== last));
  const level = levelFor(who, wish);
  const rating = strength(who, level);
  const f = focus(s, r, rating, free.filter((k) => k !== joins));
  if (joins && joins !== 'welle' && joins !== 'luftmatratze') f[1] = joins;
  const love = (who.style.love ?? []).filter((k) => free.includes(k));
  const team = [...new Set([...(joins ? [joins] : []), ...f, ...love.slice(0, 2), ...shuffle(r, free)])].slice(0, Math.min(TEAM, free.length));
  return {
    mode: 'duell', face: who.face, name: who.name, plays: who.plays, style: { ...who.style, love: [...love, ...f] }, level, rating,
    team: shuffle(r, team), focus: f, fresh: joins, seed: Math.floor(r() * 2 ** 31), finds: s.rounds < 2 ? [] : drift(r),
  };
}

/** The same opponent once more: same strength, new shuffle, nothing new joins. */
export const rematch = (v: Rival, r: Rng): Rival => ({ ...v, fresh: null, seed: Math.floor(r() * 2 ** 31), team: shuffle(r, v.team), finds: v.finds.length ? drift(r) : [] });

/** The next badge, once there is a fair chance for it. */
export function within(s: Save): Exam | null {
  const next = EXAMS.find((e) => !s.exams[e.id]?.won);
  return next && s.rating.sd <= SURE && chance(s.rating.r, next.rating) >= 0.45 ? next : null;
}

/** Exams never adapt and have no luck in them. What someone passes here is real progress.
 *  `rating` is measured with exactly this team (`tools/exams.ts`): a fixed team of good toys is stronger than a random one. */
export interface Exam { id: string; name: string; level: number; rating: number; team: Kind[]; task: string }
const SIMPLE: Kind[] = ['enten', 'kugelfisch', 'schwertfisch', 'krake', 'schildkroete', 'luftmatratze'];
const STRONG: Kind[] = ['enten', 'kugelfisch', 'hai', 'schwertfisch', 'krake', 'schildkroete'];
export const EXAMS: Exam[] = [
  { id: 'seepferdchen', name: 'Seepferdchen', level: 1, rating: 635, team: SIMPLE, task: 'Schaut etwa alle 2,9 Sekunden hin.' },
  { id: 'seeraeuber', name: 'Seeräuber', level: 2, rating: 730, team: STRONG, task: 'Schaut etwa alle 2,6 Sekunden hin.' },
  { id: 'bronze', name: 'Bronze', level: 5, rating: 810, team: STRONG, task: 'Schaut etwa alle 1,7 Sekunden hin.' },
  { id: 'silber', name: 'Silber', level: 7, rating: 1000, team: STRONG, task: 'Schaut etwa alle 1,1 Sekunden hin.' },
  { id: 'gold', name: 'Gold', level: 9, rating: 1180, team: STRONG, task: 'Schaut etwa alle 0,6 Sekunden hin.' },
  { id: 'retter-bronze', name: 'Rettung Bronze', level: 11, rating: 1340, team: STRONG, task: 'Hat 8 % mehr Puste als du.' },
  { id: 'retter-silber', name: 'Rettung Silber', level: 13, rating: 1485, team: STRONG, task: 'Hat 24 % mehr Puste als du.' },
  { id: 'retter-gold', name: 'Rettung Gold', level: 16, rating: 1715, team: STRONG, task: 'Hat 48 % mehr Puste als du.' },
];

export const examRival = (e: Exam, r: Rng): Rival => ({
  mode: 'pruefung', face: 'lehrer', name: 'Der Schwimmlehrer', plays: e.task, style: CALM, level: e.level, rating: e.rating,
  team: e.team, focus: [], fresh: null, finds: [], seed: Math.floor(r() * 2 ** 31), exam: e.id,
});

/** Before that many duels the shadow is still mostly somebody average. */
export const KNOWN = 6;
/** The copy closest to 30 days ago. None from today: playing against this morning's self shows nothing. */
export function pastSelf(s: Save, today: string): Snap | null {
  const old = s.shadow.snaps.filter((x) => daysBetween(x.d, today) >= 1 && (x.n ?? KNOWN) >= KNOWN);
  if (!old.length) return null;
  return old.reduce((a, b) => (Math.abs(daysBetween(b.d, today) - 30) < Math.abs(daysBetween(a.d, today) - 30) ? b : a));
}

export const shadowRival = (snap: Snap, r: Rng): Rival => ({
  mode: 'schatten', face: 'schatten', name: 'Dein Schatten', plays: 'Spielt so, wie du damals gespielt hast.', style: CALM,
  level: levelOf(snap.r), rating: snap.r, team: shuffle(r, snap.team), focus: [], fresh: null, finds: [], seed: Math.floor(r() * 2 ** 31), snap,
});

export interface Outcome { res: number; score: [number, number]; waves: Wave[]; samples: Sample[] }
export interface Change { before: number; after: number; joined: Kind | null; passed: string | null; find: { k: Kind; look: string } | null }

export const LOOKS: { id: string; name: string }[] = [
  { id: 'streifen', name: 'Streifen' }, { id: 'punkte', name: 'Punkte' }, { id: 'karo', name: 'Karo' },
  { id: 'tiger', name: 'Tiger' }, { id: 'sterne', name: 'Sterne' }, { id: 'wellen', name: 'Wellen' },
];

/** Sometimes something lies by the pool. Never announced, never an advantage, never for sale. */
function treasure(s: Save, r: Rng): { k: Kind; look: string } | null {
  if (s.rounds < 3 || r() > (s.rounds === 3 ? 1 : 0.24)) return null;
  const left = ORDER.slice(0, s.unlocked).filter((k) => k !== 'welle').flatMap((k) => LOOKS.filter((l) => !s.finds[k]?.includes(l.id)).map((l) => ({ k, look: l.id })));
  return left.length ? pick(r, left) : null;
}

/** Everything a finished duel changes, in one place. Returns a new save. */
export function finish(s0: Save, rival: Rival, o: Outcome, now: Date, r: Rng): { save: Save; change: Change } {
  const today = dayOf(now);
  const s: Save = { ...s0, rest: { ...s0.rest }, exams: { ...s0.exams }, finds: { ...s0.finds }, shadow: { ...s0.shadow, snaps: [...s0.shadow.snaps] } };
  const before = s.rating.r;
  s.rounds++;
  const seen = s.days.at(-1)?.d;
  if (seen) s.rating = rested(s.rating, daysBetween(seen, today));
  // Against the shadow the rating stays: its strength is only an estimate.
  if (rival.mode !== 'schatten') s.rating = rate(s.rating, rival.rating, o.score[0] - o.score[1]);
  else s.shadowDuels = [...s.shadowDuels, { d: today, of: rival.snap!.d, res: o.res }].slice(-60);
  // How hard a wave is depends on how well he thinks, not on the team he brings.
  const thinks = rival.exam ? ratingOf(rival.level) : rival.rating;
  for (const w of o.waves) s.skills = learn(s.skills, w.k, thinks, w.load, w.y);
  s.shadow.w = study(s.shadow.w, o.samples, s.shadow.n);
  s.shadow.n++;
  s.days = [...s.days.filter((x) => x.d !== today), { d: today, r: Math.round(s.rating.r) }];
  const snap: Snap = { d: today, w: s.shadow.w.map((x) => Math.round(x * 1e4) / 1e4), r: Math.round(s.rating.r), team: s.team, n: s.shadow.n };
  const snaps = [...s.shadow.snaps.filter((x) => x.d !== today), snap];
  // Every day of the last weeks, then one per week.
  s.shadow.snaps = snaps.filter((x, i) => {
    const age = daysBetween(x.d, today);
    return age <= 40 || i === 0 || daysBetween(snaps[i - 1]!.d, x.d) >= 7 || Math.floor(Date.parse(x.d) / 6048e5) !== Math.floor(Date.parse(snaps[i - 1]!.d) / 6048e5);
  }).slice(-120);
  // The first mark waits until the model knows something about this player.
  if (s.marks.length ? daysBetween(s.marks.at(-1)!.d, today) >= 14 : s.rounds >= 12) s.marks = [...s.marks, { d: today, w: [...s.skills.w] }].slice(-60);

  let joined: Kind | null = null;
  let passed: string | null = null;
  let find: Change['find'] = null;
  if (rival.mode === 'duell') {
    s.form = [...s.form, o.res].slice(-10);
    s.since++;
    for (const k of ORDER) s.rest[k] = rival.focus.includes(k) ? 0 : (s.rest[k] ?? 6) + 1;
    if (rival.fresh) { joined = rival.fresh; s.unlocked = Math.max(s.unlocked, ORDER.indexOf(rival.fresh) + 1); s.team = teamWith(s0, rival.fresh).team; s.since = 0; }
    find = treasure(s, r);
    if (find) s.finds[find.k] = [...(s.finds[find.k] ?? []), find.look];
  }
  if (rival.exam) {
    const old = s.exams[rival.exam] ?? { won: false, tries: 0, best: -99 };
    const won = o.res === 1;
    if (won && !old.won) passed = rival.exam;
    s.exams[rival.exam] = { won: old.won || won, tries: old.tries + 1, best: Math.max(old.best, o.score[0] - o.score[1]) };
  }
  return { save: s, change: { before, after: s.rating.r, joined, passed, find } };
}

export const winChance = (s: Save, rival: Rival): number => chance(s.rating.r, rival.rating);
export { START };
