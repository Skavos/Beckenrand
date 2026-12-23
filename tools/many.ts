// Plays many duels on all cores. Each job: { a, b (minds), seed, teams?, finds? } -> result row.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { Pilot, duel, type Mind } from '../src/core/brain.ts';
import { rng, shuffle } from '../src/core/rng.ts';
import { drift, result, start } from '../src/core/sim.ts';
import { ORDER, TEAM, UNITS, type Kind } from '../src/core/units.ts';

export interface Job { a: Mind; b: Mind; seed: number; teams?: [Kind[], Kind[]]; boost?: number; tag?: number }
export interface Row { tag: number; res: number; score: [number, number]; t: number; teams: [Kind[], Kind[]]; plays: { k: Kind; s: 0 | 1; got: number; max: number }[] }

export function one(j: Job): Row {
  const r = rng(j.seed);
  const teams = j.teams ?? [shuffle(r, ORDER).slice(0, TEAM), shuffle(r, ORDER).slice(0, TEAM)];
  const s = duel(start(teams[0], teams[1], j.boost ?? 1, drift(r)), new Pilot(0, j.a, r), new Pilot(1, j.b, r));
  return { tag: j.tag ?? 0, res: result(s), score: s.score, t: s.t, teams, plays: s.plays.map(({ k, s: side, got, max }) => ({ k, s: side, got, max })) };
}

export async function many(jobs: Job[]): Promise<Row[]> {
  const n = Math.max(1, availableParallelism());
  const parts = Array.from({ length: n }, (_, i) => jobs.filter((_, k) => k % n === i));
  const rows = await Promise.all(parts.map((part) => new Promise<Row[]>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { part, units: UNITS } });
    w.once('message', ok); w.once('error', no);
  })));
  return rows.flat();
}

if (!isMainThread && workerData?.part) {
  Object.assign(UNITS, workerData.units);
  parentPort!.postMessage((workerData.part as Job[]).map(one));
}
