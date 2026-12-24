import { describe, expect, it } from 'vitest';
import { result } from '../src/core/sim.ts';
import { HABITS, habit } from '../tools/habits.ts';

/** Knowing who stops whom has to pay, a stubborn trick must not. Otherwise there would be nothing to learn. */
const wins = (name: string, level: number, n: number): number => { let w = 0; for (let i = 0; i < n; i++) w += result(habit(name, level, i * 77 + level)); return w / n; };
const BLIND = Object.keys(HABITS).filter((n) => n !== 'nur aufhalten, was stark ist');
describe('thinking pays', () => {
  it.each(BLIND)('"%s" does not get anybody past strength 4', (name) => { expect(wins(name, 4, 24)).toBeLessThan(0.5); }, 60000);
  it('who knows what stops what gets much further, but not to the top', () => {
    expect(wins('nur aufhalten, was stark ist', 4, 24)).toBeGreaterThan(0.6);
    expect(wins('nur aufhalten, was stark ist', 8, 24)).toBeLessThan(0.5);
  }, 60000);
});
