import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXAMS } from '../src/core/director.ts';
import { mindOf } from '../src/core/rating.ts';
import { STUDIES } from '../src/ui/studies.ts';

const root = new URL('../', import.meta.url);
const code = (dir: string): [string, string][] => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.ts')).map((f) => [f, readFileSync(new URL(dir + f, root), 'utf8')]);
/** Everything between quotes that looks like German for a reader. Comments and code are left out. */
const texts = [...code('src/ui/'), ...code('src/core/')].flatMap(([file, src]) =>
  [...src.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g)]
    .map((m) => (m[1] ?? m[2])!).filter((t) => !t.includes('<') && !/^[a-z0-9 .:_/#()-]*$/.test(t)).map((t) => ({ file, t })));

/** One thing, one word. Left: what must not come back. Right: what it is called. */
const ONE_WORD: [RegExp, string][] = [
  [/\bRunden?\b/, 'Duell'], [/abgewehrt|abwehren|Abwehr/i, 'aufhalten'], [/Badetier|Spielfigur|Einheit/, 'Tier'],
  [/\bLiege\b|Ersatzbank/, 'nicht im Team'], [/\bUfer\b|andere Seite/, 'Beckenrand'], [/Prüfung|Medaille/, 'Abzeichen'],
  [/\bLevel\b|\bRating\b|Elo/, 'Stärke'], [/\b(in|In) (einer|der|dieser|seiner|jeder) Bahn\b/, 'auf der Bahn'],
  [/\b(ersten|alle|anderen) Gegner\b|\bGegner der Bahn|\bFreunde?\b(?! macht)/, 'Tiere vom Gegner, eigene Tiere'],
  [/Backup|Sicherung/, 'Spielstand'], [/[Hh]ält allein (niemand|auf)/, 'stark gegen'], [/Energie|\bLuft kostet/, 'Puste'],
  [/Nochmal ab hier|Noch einmal/, 'Ab hier nochmal'], [/\bSkin\b|\bDesign\b|Kostüm/, 'Muster'], [/Spielzeug|Wasserbahn/, 'Tier, Bahn'],
];

describe('one thing, one word', () => {
  it('finds the texts at all', () => { expect(texts.length).toBeGreaterThan(120); expect(texts.some((x) => x.t === 'Duell starten')).toBe(true); });
  it.each(ONE_WORD)('no %s, it is called "%s"', (bad) => { expect(texts.filter((x) => bad.test(x.t) && !/Freude/.test(x.t)).map((x) => `${x.file}: ${x.t}`)).toEqual([]); });
  it('no filler signs and no half sentences', () => { expect(texts.filter((x) => /[→…·–—]/.test(x.t)).map((x) => x.t)).toEqual([]); });
  it('buttons that do different things have different names', () => {
    const all = [...code('src/ui/')].flatMap(([, s]) => [...s.matchAll(/(?:plate|go)\('([^']+)'/g)].map((m) => m[1]!));
    expect(all.filter((t, i) => all.indexOf(t) !== i)).toEqual([]);
  });
});

describe('what an exam says about the teacher', () => {
  it('is how often he really looks', () => {
    for (const e of EXAMS) { const said = e.task.match(/alle (\d),(\d) Sekunden/); if (said) expect(mindOf(e.level).every, e.name).toBeCloseTo(Number(`${said[1]}.${said[2]}`), 1); }
    expect(EXAMS.filter((e) => /Sekunden/.test(e.task)).length).toBe(5);
  });
});

describe('studies', () => {
  const doc = readFileSync(new URL('docs/GRUNDLAGEN.md', root), 'utf8');
  const urls = STUDIES.flatMap((t) => t.list.map((x) => x.url));
  it('the page in the game and the document name the same ones', () => { expect([...new Set([...doc.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]!))].sort()).toEqual([...urls].sort()); });
  it('stay short', () => { for (const x of STUDIES.flatMap((t) => t.list)) { expect(`${x.so} ${x.found} ${x.but ?? ''}`.split(' ').length, x.by).toBeLessThan(62); expect(x.url).toMatch(/^https:/); } });
});
