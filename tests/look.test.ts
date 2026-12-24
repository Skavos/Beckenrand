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
    // Only the points of a duel have a size of their own, they sit in a disc.
    const sizes = rules.flatMap(([s, b]) => [...b.matchAll(/(?:font|font-size):\s*([^;]+)/g)].map((m) => [s, m[1]!] as const)).filter(([s, v]) => /rem|px|\dem/.test(v) && s !== '.score > b');
    expect(sizes).toEqual([]);
    const px = ['small', 'text', 'head', 'board', 'title'].map((n) => Number(tokens.match(new RegExp(`--f-${n}: ([\\d.]+)rem`))![1]) * 16);
    expect(px[0]).toBeGreaterThanOrEqual(15);
    // Headings must be told apart from text at a glance.
    for (let i = 2; i < px.length; i++) expect(px[i]! / px[i - 1]!).toBeGreaterThanOrEqual(1.19);
  });
  it('every role has its own look', () => {
    const roles = { main: '.go', choice: '.plate', way: '.way', out: '.link', toy: '.card', news: '.note' };
    const looks = Object.entries(roles).map(([n, s]) => [n, ['background', 'border', 'border-radius', 'text-decoration'].map((k) => get(s, k)).join('|')] as const);
    for (const [a, x] of looks) for (const [b, y] of looks) if (a !== b) expect(x, `${a} looks like ${b}`).not.toBe(y);
  });
  it('news is a white slip with square corners, so nobody takes it for a button', () => {
    for (const s of ['.note', '.new']) { expect(get(s, 'background')).toBe('var(--news)'); expect(get(s, 'border')).toBe(''); expect(get(s, 'border-radius')).toBe(''); }
    for (const s of ['.go', '.plate', '.card']) expect(get(s, 'border-radius'), s).not.toBe('');
  });
  it('chosen always means a yellow line, never a filled box', () => {
    const frame = rules.find(([s]) => s.includes('.card.picked::after'))!;
    for (const s of ['.chips button[aria-checked=true]::after', '.badges button[aria-checked=true]::after']) expect(frame[0]).toContain(s);
    expect(frame[1]).toContain('solid var(--me)');
    expect(get('.ease button[aria-checked=true]', 'border-color')).toBe('var(--me)');
  });
  it('puste of both sides is drawn by the same rule', () => { expect(rule('.puste i::before')).toContain('var(--puste)'); expect(rule('.puste.foe i')).not.toMatch(/background|border/); });
});

describe('colours have one meaning', () => {
  const uses = (v: RegExp): string[] => [...new Set(rules.filter(([, b]) => v.test(b)).map(([s]) => s))];
  it('yellow is mine: my points, my choice, my next step', () => {
    const mine = /^\.go|aria-checked=true|picked|\.me$|^\.fend \.bar b$/;
    expect(uses(/var\(--me\)|var\(--me-two\)|#ffd21f/).filter((s) => !mine.test(s))).toEqual([]);
  });
  it('indigo and coral are the other side', () => { expect(uses(/var\(--foe/).filter((s) => !/\.foe$/.test(s))).toEqual([]); });
  it('pale turquoise is puste', () => { expect(uses(/var\(--puste\)/).filter((s) => !/puste|price/.test(s))).toEqual([]); });
  it('white boxes are news', () => { expect(uses(/var\(--news\)/).filter((s) => !/^\.(new|note)$/.test(s))).toEqual([]); });
});
