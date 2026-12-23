import type { Rating } from './rating.ts';
import { FRESH } from './rating.ts';
import { PRIOR, SIZE } from './shadow.ts';
import { freshSkills, type Skills } from './skills.ts';
import { ORDER, START, TEAM, type Kind } from './units.ts';

export const KEY = 'beckenrand';
export const FORMAT = 'beckenrand-spielstand';
export type Ease = 'locker' | 'normal' | 'fordernd';

/** The player's shadow at the end of a day. `n` = duels it had watched by then. */
export interface Snap { d: string; w: number[]; r: number; team: Kind[]; n?: number }
export interface Save {
  format: typeof FORMAT;
  v: 1;
  rounds: number;
  rating: Rating;
  /** Rating after each day that was played. */
  days: { d: string; r: number }[];
  skills: Skills;
  /** What the player could fend off at the start of each month-ish, for "since then". */
  marks: { d: string; w: number[] }[];
  /** How many toys of ORDER are in play. */
  unlocked: number;
  /** Rounds since the last new toy. */
  since: number;
  team: Kind[];
  ease: Ease;
  /** Last results, newest last: 1, 0.5, 0. */
  form: number[];
  /** Rounds since a toy was in focus, to spread practice. */
  rest: Partial<Record<Kind, number>>;
  exams: Partial<Record<string, { won: boolean; tries: number; best: number }>>;
  shadow: { w: number[]; n: number; snaps: Snap[] };
  shadowDuels: { d: string; of: string; res: number }[];
  finds: Partial<Record<Kind, string[]>>;
  wear: Partial<Record<Kind, string>>;
  /** Pairs for which "stark gegen" was said. Once is enough. */
  taught: Record<string, number>;
  sound: boolean;
  music: boolean;
  buzz: boolean;
  seenHelp: boolean;
}

export const fresh = (): Save => ({
  format: FORMAT, v: 1, rounds: 0, rating: { ...FRESH }, days: [], skills: freshSkills(), marks: [], unlocked: START, since: 0,
  team: ORDER.slice(0, START), ease: 'normal', form: [], rest: {}, exams: {}, shadow: { w: [...PRIOR], n: 0, snaps: [] },
  shadowDuels: [], finds: {}, wear: {}, taught: {}, sound: true, music: true, buzz: true, seenHelp: false,
});

const numbers = (x: unknown, n: number): x is number[] => Array.isArray(x) && x.length === n && x.every((v) => typeof v === 'number' && Number.isFinite(v));

/** Reads a stored or pasted game. Anything missing or broken falls back, null when it is something else entirely. */
export function read(text: string | null): Save | null {
  if (!text) return null;
  let o: Partial<Save>;
  try { o = JSON.parse(text) as Partial<Save>; } catch { return null; }
  if (!o || typeof o !== 'object' || o.format !== FORMAT) return null;
  const f = fresh();
  const s: Save = { ...f, ...o, v: 1 };
  if (!s.rating || !Number.isFinite(s.rating.r) || !Number.isFinite(s.rating.sd)) s.rating = f.rating;
  if (!s.skills || !numbers(s.skills.w, f.skills.w.length) || !numbers(s.skills.v, f.skills.v.length) || !numbers(s.skills.n, f.skills.n.length)) s.skills = f.skills;
  if (!s.shadow || !numbers(s.shadow.w, SIZE)) s.shadow = f.shadow;
  s.shadow.snaps = (s.shadow.snaps ?? []).filter((x) => numbers(x.w, SIZE));
  s.unlocked = Math.max(START, Math.min(ORDER.length, Math.round(Number(s.unlocked)) || START));
  const free = ORDER.slice(0, s.unlocked);
  s.team = [...new Set(Array.isArray(s.team) ? s.team : [])].filter((k) => free.includes(k)).slice(0, TEAM);
  for (const k of free) if (s.team.length < Math.min(TEAM, s.unlocked) && !s.team.includes(k)) s.team.push(k);
  if (!['locker', 'normal', 'fordernd'].includes(s.ease)) s.ease = 'normal';
  for (const key of ['days', 'marks', 'form', 'shadowDuels'] as const) if (!Array.isArray(s[key])) (s[key] as unknown[]) = [];
  for (const key of ['rest', 'exams', 'finds', 'wear', 'taught'] as const) if (!s[key] || typeof s[key] !== 'object') (s[key] as object) = {};
  return s;
}

/** Local calendar day. */
export const dayOf = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(`${b}T12:00`) - Date.parse(`${a}T12:00`)) / 864e5);
