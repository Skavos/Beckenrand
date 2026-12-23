import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
const css = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
const pick = (text: string): Record<string, string> => Object.fromEntries([...text.matchAll(/--([a-z-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1]!, m[2]!]));
const [light, dark] = css.split('@media');
const day = pick(light!), night = { ...day, ...pick(dark!) };
const lum = (hex: string): number => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!; };
const ratio = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
for (const [name, t] of [['light', day], ['dark', night]] as const) {
  it(`text is readable in ${name}`, () => {
    for (const [a, b] of [['text', 'tile'], ['letter', 'board'], ['letter-soft', 'board'], ['me-hi', 'board'], ['me', 'board'], ['me-ink', 'me'], ['sign-text', 'sign'], ['plate-ink', 'plate'], ['towel-ink', 'towel']] as const) expect(ratio(t[a]!, t[b]!), `${a} on ${b}`).toBeGreaterThanOrEqual(7);
    expect(ratio('#ff8fab', t.board!)).toBeGreaterThanOrEqual(7);
    for (const c of ['#bdeef2', '#5fd0dc', '#3dbfd1']) expect(ratio('#07222d', c), c).toBeGreaterThanOrEqual(7);
  });
  it(`outlines and sides stand out in ${name}`, () => {
    // Blue signs have a white frame, that is what stands out from the terrace or, by day, the dark line around it.
    expect(Math.max(ratio('#ffffff', t.tile!), ratio(t.sign!, t.tile!))).toBeGreaterThanOrEqual(3);
    for (const [a, b] of [['me', 'water'], ['text', 'tile'], ['patch-line', 'patch-off']] as const) expect(Math.max(ratio(t[a]!, t[b]!), ratio(day.ink!, t[b]!)), `${a} on ${b}`).toBeGreaterThanOrEqual(a === 'patch-line' ? 2.4 : 3);
  });
}
