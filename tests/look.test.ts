import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The same thing looks the same, different things look different. Read from the style sheet, the meaning of each look is in docs/GESTALTUNG.md. */
const css = readFileSync(new URL('../src/ui/style.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = readFileSync(new URL('../src/ui/tokens.css', import.meta.url), 'utf8');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => [m[1]!.trim(), m[2]!] as const);
const rule = (sel: string): string => rules.filter(([s]) => s === sel).map(([, b]) => b).join(';');
const get = (sel: string, name: string): string => [...rule(sel).matchAll(new RegExp(`(?:^|[;\\s])${name}:\\s*([^;]+)`, 'g'))].at(-1)?.[1]?.trim() ?? '';

describe('contrast and repetition', () => {
  it('letters come in the few sizes of the scale, never in between', () => {
    const sizes = rules.flatMap(([s, b]) => [...b.matchAll(/(?:font|font-size):\s*([^;]+)/g)].map((m) => [s, m[1]!] as const)).filter(([, v]) => /rem|px|\dem/.test(v));
    expect(sizes).toEqual([]);
    const px = ['small', 'text', 'head', 'board', 'title'].map((n) => Number(tokens.match(new RegExp(`--f-${n}: ([\\d.]+)rem`))![1]) * 16);
    expect(px[0]).toBeGreaterThanOrEqual(15);
    // Headings must be told apart from text at a glance.
    for (let i = 2; i < px.length; i++) expect(px[i]! / px[i - 1]!).toBeGreaterThanOrEqual(1.19);
  });
  it('every role has its own look', () => {
    const roles = { main: '.go', choice: '.plate', way: '.picto', out: '.link', read: '.board', toy: '.towel', news: '.note' };
    const looks = Object.entries(roles).map(([n, s]) => [n, ['background', 'border', 'border-radius', 'text-decoration'].map((k) => get(s, k)).join('|')] as const);
    for (const [a, x] of looks) for (const [b, y] of looks) if (a !== b) expect(x, `${a} looks like ${b}`).not.toBe(y);
  });
  it('news is paper without a frame, so nobody takes it for a button', () => {
    for (const s of ['.note', '.board .new']) { expect(get(s, 'background')).toBe('var(--slip)'); expect(get(s, 'border')).toBe(''); expect(get(s, 'border-radius')).toBe(''); }
    for (const s of ['.go', '.plate', '.picto', '.round']) { expect(get(s, 'border')).not.toBe(''); expect(get(s, 'border-radius')).not.toBe(''); }
  });
  it('all blue signs are the same sign', () => { for (const k of ['background', 'border', 'border-radius', 'box-shadow', 'color']) expect(get('.picto', k)).toBe(get('.round', k)); });
  it('chosen always means filled with yellow', () => {
    for (const s of ['.ease button[aria-checked=true]', '.chips button[aria-checked=true]', '.badges button[aria-checked=true]', '.switch[aria-checked=true] i']) expect(get(s, 'background'), s).toBe('var(--me)');
    expect(get('.towel.picked', 'background-color')).toBe('var(--me)');
  });
});

describe('colours have one meaning', () => {
  const uses = (v: RegExp): string[] => [...new Set(rules.filter(([, b]) => v.test(b)).map(([s]) => s))];
  it('yellow is mine: my points, my choice, my next step', () => {
    const mine = /^\.go|aria-checked=true|picked|\.me$|^\.fend \.bar b$/;
    expect(uses(/var\(--me\)|var\(--me-hi\)|var\(--me-lo\)|#ffc41f/).filter((s) => !mine.test(s))).toEqual([]);
  });
  it('raspberry is the other side', () => { expect(uses(/var\(--foe/).filter((s) => !/\.foe$/.test(s))).toEqual([]); });
  it('pale turquoise is puste', () => { expect(uses(/var\(--puste\)/).filter((s) => !/bubbles|price/.test(s))).toEqual([]); });
  it('blue signs are the only thing in that blue', () => { expect(uses(/var\(--sign\)/).filter((s) => !/^\.(picto|round)$/.test(s))).toEqual([]); });
});
