import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { INK } from '../src/ui/toys.ts';
const css = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
const t = Object.fromEntries([...css.matchAll(/--([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
const lum = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
it('text is readable everywhere', () => {
  for (const [a, b] of [['text', 'deep'], ['soft', 'deep'], ['text', 'field'], ['me-ink', 'me'], ['news-ink', 'news'], ['news-ink', 'puste'], ['me', 'deep'], ['text', 'foe']] as const) expect(ratio(t[a]!, t[b]!), `${a} on ${b}`).toBeGreaterThanOrEqual(7);
  // The points are huge.
  for (const c of ['me', 'foe-text']) expect(ratio(t[c]!, t.deep!), c).toBeGreaterThanOrEqual(7);
  // Names on cards are large and bold, and lie on full puste.
  expect(ratio(t.text!, t.water!)).toBeGreaterThanOrEqual(4.3);
});
it('sides and signs stand out from what lies under them', () => {
  for (const [a, b] of [['me', 'water'], ['foe', 'water'], ['me', 'foe'], ['puste', 'field'], ['foe-two', 'deep'], ['line', 'deep']] as const) expect(ratio(t[a]!, t[b]!), `${a} on ${b}`).toBeGreaterThanOrEqual(3);
  // Toys and page speak the same colours.
  expect([INK[0].base, INK[0].second, INK[1].second]).toEqual([t.me, t['me-two'], t['foe-two']]);
});
