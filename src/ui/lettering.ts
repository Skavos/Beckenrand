/**
 * The game's own letters, drawn as three parallel lines like the lanes and the rings in the water.
 * Every letter is a path of a pen that is three lines wide. Rounds stay rounds, and all the lines run side by side.
 * Units: the pen is 18 wide, small letters are 60 high (0 = base line, up is negative), tall ones 100.
 */
interface Glyph { w: number; d: string; /** Carries a round dot. */ dot?: boolean }
const PEN = 18, X = 60, TOP = 100;
/** Middle of the pen at the edges. */
const h = PEN / 2, x = X - h, t = TOP - h;
const r = 21;

const G: Record<string, Glyph> = {
  a: { w: 60, d: `M51 ${-X} V0 M51 ${-h} H30 A${r} ${r} 0 0 1 30 ${-x} H51` },
  b: { w: 60, d: `M${h} ${-t} V${-h} H30 A${r} ${r} 0 0 0 30 ${-x} H${h}` },
  c: { w: 52, d: `M46 ${-x} H30 A${r} ${r} 0 0 0 30 ${-h} H46` },
  d: { w: 60, d: `M51 ${-t} V${-h} H30 A${r} ${r} 0 0 1 30 ${-x} H51` },
  e: { w: 60, d: `M${h} ${-30} H51 A${r} ${r} 0 1 0 30 ${-h} H48` },
  f: { w: 44, d: `M20 0 V${-t + 16} A16 16 0 0 1 36 ${-t} H42 M4 ${-x} H40` },
  g: { w: 60, d: `M51 ${-h} H30 A${r} ${r} 0 0 1 30 ${-x} H51 V4 A16 16 0 0 1 35 20 H12` },
  h: { w: 60, d: `M${h} ${-t} V0 M${h} ${-x} H30 A${r} ${r} 0 0 1 51 ${-x + r} V0` },
  i: { w: 26, d: `M13 ${-X} V0`, dot: true },
  k: { w: 56, d: `M${h} ${-t} V0 M50 ${-X} C50 -36 34 -30 ${h} -30 M26 -30 C42 -28 50 -16 50 0` },
  l: { w: 34, d: `M${h} ${-t} V${-h - 12} A12 12 0 0 0 ${h + 12} ${-h} H32` },
  m: { w: 90, d: `M${h} ${-X} V0 M${h} ${-x} H31 A14 14 0 0 1 45 ${-x + 14} V0 M45 ${-x} H67 A14 14 0 0 1 81 ${-x + 14} V0` },
  n: { w: 60, d: `M${h} ${-X} V0 M${h} ${-x} H30 A${r} ${r} 0 0 1 51 ${-x + r} V0` },
  o: { w: 60, d: `M30 ${-x} A${r} ${r} 0 1 0 30 ${-h} A${r} ${r} 0 1 0 30 ${-x}Z` },
  p: { w: 60, d: `M${h} 26 V${-x} H30 A${r} ${r} 0 0 1 30 ${-h} H${h}` },
  r: { w: 42, d: `M${h} ${-X} V0 M${h} ${-x} H40` },
  s: { w: 54, d: `M49 ${-x} H19.5 A10.5 10.5 0 0 0 19.5 -30 H34.5 A10.5 10.5 0 0 1 34.5 ${-h} H5` },
  t: { w: 44, d: `M20 ${-t + 6} V${-h - 12} A12 12 0 0 0 32 ${-h} H42 M4 ${-x} H40` },
  u: { w: 60, d: `M${h} ${-X} V${-h - r} A${r} ${r} 0 0 0 30 ${-h} H51 M51 ${-X} V0` },
  v: { w: 60, d: `M7 ${-X} L30 ${-h - 4} L53 ${-X}` },
  w: { w: 86, d: `M${h} ${-X} V${-h - 14} A14 14 0 0 0 23 ${-h} H43 M43 ${-X} V${-h} H63 A14 14 0 0 0 77 ${-h - 14} V${-X}` },
  z: { w: 56, d: `M6 ${-x} H46 C46 -30 10 -30 10 ${-h} H50` },
  ' ': { w: 24, d: '' },
};
/** The numbers stand as high as a tall letter. */
const N: Record<string, Glyph> = {
  0: { w: 64, d: `M${h} -32 V${-t + 23} A23 23 0 0 1 55 ${-t + 23} V-32 A23 23 0 0 1 ${h} -32Z` },
  1: { w: 40, d: `M4 ${-t} H27 V0` },
  2: { w: 62, d: `M8 ${-t} H32 A21 21 0 0 1 32 ${-t + 42} H30 A21 21 0 0 0 ${h} -28 V${-h} H56` },
  3: { w: 60, d: `M8 ${-t} H30 A20.5 20.5 0 0 1 30 -50 H16 M30 -50 A20.5 20.5 0 0 1 30 ${-h} H8` },
  4: { w: 64, d: `M${h} ${-TOP} V-31 H60 M44 -62 V0` },
  5: { w: 60, d: `M53 ${-t} H${h} V-54 H28 A22.5 22.5 0 0 1 28 ${-h} H7` },
  6: { w: 62, d: `M48 ${-t} H38 A29 29 0 0 0 ${h} -62 V-31 A22 22 0 1 0 31 -53 H${h}` },
  7: { w: 56, d: `M4 ${-t} H47 V-70 C47 -40 24 -44 24 0` },
  8: { w: 62, d: `M31 ${-t} A19 19 0 1 0 31.01 ${-t}Z M31 ${-t + 38} A22 22 0 1 0 31.01 ${-t + 38}Z` },
  9: { w: 62, d: `M14 ${-h} H24 A29 29 0 0 0 53 -38 V-69 A22 22 0 1 0 31 -47 H53` },
  '+': { w: 52, d: `M26 -62 V-14 M2 -38 H50` },
  '-': { w: 40, d: `M4 -38 H36` },
};
const find = (c: string): Glyph => N[c] ?? G[c] ?? G[' ']!;

export interface Word { d: string; dots: number[]; w: number }
/** `reach`: how far the tall strokes run on beyond the letter, so a title can hang from the edge of the screen. */
export function word(text: string, reach = 0, gap = 7): Word {
  let at = 0, d = ''; const dots: number[] = [];
  for (const c of text) {
    const g = find(c);
    if (g.dot) dots.push(at + g.w / 2);
    let own = g.d;
    if (reach && 'bdhkl'.includes(c)) own = own.replace(`${-t}`, `${-t - reach}`);
    if (own) d += `<path transform="translate(${at} 0)" d="${own}"/>`;
    at += g.w + gap;
  }
  return { d, dots, w: at - gap };
}

/** Three lines out of one stroke: wide, a gap on top, a line on top of that. Works on any ground through a mask. */
let count = 0;
export function letterSvg(text: string, height: number, o: { reach?: number; color?: string } = {}): string {
  const reach = o.reach ?? 0, q = word(text, reach), id = `l${count++}`;
  const top = -TOP - reach - 1, deep = /[gp]/.test(text) ? 30 : 1, H = -top + deep;
  const scale = height / TOP;
  const dots = q.dots.map((c) => `<circle cx="${c}" cy="${-t + 1}" r="10" fill="#fff"/><circle cx="${c}" cy="${-t + 1}" r="6" fill="#000"/><circle cx="${c}" cy="${-t + 1}" r="2.2" fill="#fff"/>`).join('');
  const lines = `<g fill="none" stroke-linejoin="round">`;
  return `<svg viewBox="-1 ${top} ${q.w + 2} ${H}" width="${((q.w + 2) * scale).toFixed(1)}" height="${(H * scale).toFixed(1)}" aria-hidden="true"><mask id="${id}" maskUnits="userSpaceOnUse" x="-20" y="${top - 20}" width="${q.w + 40}" height="${H + 40}">${lines}<g stroke="#fff" stroke-width="${PEN}">${q.d}</g><g stroke="#000" stroke-width="${PEN - 7.6}">${q.d}</g><g stroke="#fff" stroke-width="3.8">${q.d}</g></g>${dots}</mask><rect x="-20" y="${top - 20}" width="${q.w + 40}" height="${H + 40}" fill="${o.color ?? 'currentColor'}" mask="url(#${id})"/></svg>`;
}
