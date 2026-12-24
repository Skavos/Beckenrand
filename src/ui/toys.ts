import type { Side } from '../core/sim.ts';
import type { Kind } from '../core/units.ts';

/**
 * The toys, drawn in code: seen from above, heading up, inside a box from -50 to 50.
 * Flat shapes from circles and arcs, no outline. Where two parts meet, the water shows through as a thin gap.
 * Three parallel lines are the handwriting of the whole game: every toy carries them somewhere.
 */
type C = CanvasRenderingContext2D;
export interface Ink { /** Body. */ base: string; /** Fins, arms, beak. */ second: string; /** Lines and eyes. */ pale: string; dark: string }
/** Mine is lighter than the water, theirs is darker. That holds without seeing any colour. */
export const INK: [Ink, Ink] = [
  { base: '#ffd21f', second: '#ff7f1f', pale: '#fff6cf', dark: '#10233f' },
  { base: '#2b1b78', second: '#ff5476', pale: '#e3d9ff', dark: '#12093f' },
];
/**
 * Size in the water. The bigger an animal, the dearer it is, so nobody has to learn prices (`tests/claims.test.ts`).
 * Ducks come as four, the air bed and the wave are no animals.
 */
export const SCALE: Record<Kind, number> = {
  schwertfisch: 0.74, qualle: 0.72, frosch: 0.72,
  krake: 0.85, delfin: 0.85, enten: 0.5,
  kugelfisch: 0.95, schildkroete: 0.97, flamingo: 0.95, rochen: 0.98, robbe: 0.95, pelikan: 0.97,
  hai: 1.09, wal: 1.24,
  luftmatratze: 0.86, welle: 0.86,
};
/** On a card there is less room between small and big, but the order is the same. */
export const onCard = (cost: number): number => 48 + cost * 4.6;

const p = (d: string): Path2D => new Path2D(d);
const circle = (x: number, y: number, r: number): Path2D => { const c = new Path2D(); c.arc(x, y, r, 0, 7); return c; };
/** The same shape on both sides. */
const both = (d: string): Path2D => { const one = p(d), all = new Path2D(one); all.addPath(one, new DOMMatrix([-1, 0, 0, 1, 0, 0])); return all; };

const GAP = 3.2;
/** Lays a part on top of the others, with a gap around it. */
function part(c: C, shape: Path2D, color: string, gap = GAP): void {
  if (gap) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.lineWidth = gap * 2;
    c.lineJoin = 'round';
    c.stroke(shape);
    c.restore();
  }
  c.fillStyle = color;
  c.fill(shape);
}
function line(c: C, d: string | Path2D, color: string, w: number, gap = 0): void {
  const q = typeof d === 'string' ? p(d) : d;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (gap) { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = w + gap * 2; c.stroke(q); c.restore(); }
  c.strokeStyle = color; c.lineWidth = w; c.stroke(q);
}
function eyes(c: C, i: Ink, x: number, y: number, r: number): void {
  for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.fill(circle(s * x, y, r)); c.fillStyle = i.dark; c.fill(circle(s * x, y - r * 0.22, r * 0.56)); }
}

function star(c: C, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.fill();
}
/** Found patterns lie on the body only. Without one it carries its own lines. */
function body(c: C, shape: Path2D, i: Ink, look: string | undefined, own: () => void, gap = GAP): void {
  part(c, shape, i.base, gap);
  c.save();
  c.clip(shape);
  if (!look) own();
  else {
    c.fillStyle = c.strokeStyle = i.second;
    if (look === 'streifen') for (let y = -52; y < 60; y += 15) c.fillRect(-60, y, 120, 6.5);
    if (look === 'punkte') for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) c.fill(circle(-56 + a * 15 + (b % 2) * 7.5, -56 + b * 14, 3.9));
    if (look === 'karo') for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) if ((a + b) % 2) c.fillRect(-58 + a * 13, -58 + b * 13, 13, 13);
    if (look === 'tiger') for (let y = -46; y < 56; y += 15) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 60, y - 6); c.quadraticCurveTo(s * 26, y - 3, s * 9, y + 6); c.quadraticCurveTo(s * 28, y + 5, s * 60, y + 5); c.fill(); }
    if (look === 'sterne') for (let a = 0; a < 6; a++) for (let b = 0; b < 7; b++) star(c, -50 + a * 21 + (b % 2) * 10, -50 + b * 17, 6.8);
    if (look === 'wellen') for (let y = -50; y < 60; y += 14) { c.lineWidth = 5; c.beginPath(); for (let x = -60; x <= 60; x += 4) c.lineTo(x, y + Math.sin(x / 6) * 4); c.stroke(); }
  }
  c.restore();
}
/** Three rings around one point. */
const rings = (c: C, x: number, y: number, r: number[], color: string, w: number, from = 0, to = 7): void => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'butt'; for (const q of r) { c.beginPath(); c.arc(x, y, q, from, to); c.stroke(); } };

const DRAW: Record<Kind, (c: C, i: Ink, look?: string) => void> = {
  enten(c, i, look) {
    part(c, p('M-11 34 C-8 40 -4 46 0 51 C4 46 8 40 11 34Z'), i.base);
    body(c, circle(0, 13, 30), i, look, () => { for (const s of [-1, 1]) rings(c, s * 34, 16, [9, 16, 23], i.second, 4.2); });
    part(c, p('M-13 -31 C-18 -52 18 -52 13 -31Z'), i.second);
    part(c, circle(0, -18, 18), i.base);
    eyes(c, i, 9, -21, 5.6);
  },
  kugelfisch(c, i, look) {
    const spikes = new Path2D();
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2 + 0.175; spikes.moveTo(Math.cos(a) * 38, Math.sin(a) * 38); spikes.lineTo(Math.cos(a) * 46, Math.sin(a) * 46); }
    line(c, spikes, i.second, 5.5);
    body(c, circle(0, 0, 35), i, look, () => rings(c, 0, -2, [8, 17, 26], i.second, 4.6, 0.32, 2.82));
    eyes(c, i, 15, -13, 9.5);
    line(c, 'M-5 -29 L5 -29', i.dark, 4.6);
  },
  hai(c, i, look) {
    part(c, both('M14 -10 C30 -2 44 14 49 34 C36 24 24 20 12 20Z'), i.second);
    part(c, p('M0 30 C6 38 18 42 28 50 C16 51 6 49 0 44 C-6 49 -16 51 -28 50 C-18 42 -6 38 0 30Z'), i.second);
    body(c, p('M0 -50 C17 -36 23 -14 20 6 C18 22 9 34 0 42 C-9 34 -18 22 -20 6 C-23 -14 -17 -36 0 -50Z'), i, look, () => { for (const s of [-1, 1]) for (const x of [0, 6, 12]) line(c, `M${s * 22} ${-6 + x} L${s * 11} ${-2 + x}`, i.second, 3.2); });
    part(c, p('M0 4 C6 12 5 24 0 34 C-5 24 -6 12 0 4Z'), i.second, 0);
    c.fillStyle = '#fff'; c.fill(p('M-10.5 -38 L-7 -29 L-3.5 -37 L0 -28 L3.5 -37 L7 -29 L10.5 -38 C6 -46 -6 -46 -10.5 -38Z'));
    eyes(c, i, 11.5, -17, 5.6);
  },
  schwertfisch(c, i, look) {
    part(c, p('M-2.6 -14 L0 -50 L2.6 -14Z'), i.second, 0);
    part(c, both('M8 -4 C18 2 26 12 30 24 C21 19 13 17 6 17Z'), i.second);
    part(c, p('M0 32 L22 50 C12 50 5 48 0 44 C-5 48 -12 50 -22 50Z'), i.second);
    body(c, p('M0 -32 C12 -20 15 -6 13 8 C11 22 5 32 0 40 C-5 32 -11 22 -13 8 C-15 -6 -12 -20 0 -32Z'), i, look, () => { for (const y of [4, 12, 20]) line(c, `M-16 ${y + 7} L0 ${y} L16 ${y + 7}`, i.second, 3.4); });
    eyes(c, i, 7, -11, 4.8);
  },
  krake(c, i, look) {
    // Three arms to each side, one inside the other.
    for (const s of [-1, 1]) for (const [a, b, e] of [[45, 10, -6], [33, 24, 22], [19, 40, 44]] as const) line(c, `M${s * 9} 4 C${s * (a - 14)} ${b - 6} ${s * (a + 5)} ${b + 6} ${s * a} ${e}`, i.second, 8.5, 2.4);
    body(c, p('M0 -49 C19 -49 28 -34 27 -16 C26 -1 15 14 0 14 C-15 14 -26 -1 -27 -16 C-28 -34 -19 -49 0 -49Z'), i, look, () => rings(c, 0, -14, [20, 27, 34], i.second, 3.8, -2.5, -0.64));
    eyes(c, i, 11.5, -10, 8.6);
  },
  schildkroete(c, i, look) {
    part(c, both('M18 -22 C28 -38 44 -40 49 -30 C48 -18 38 -10 26 -6Z'), i.second);
    part(c, both('M20 24 C32 26 40 36 36 46 C26 48 16 42 10 34Z'), i.second);
    part(c, p('M-12 -28 C-13 -54 13 -54 12 -28Z'), i.second);
    eyes(c, i, 5.6, -40, 4);
    body(c, circle(0, 6, 36), i, look, () => { rings(c, 0, 6, [27, 17.5], i.second, 4.6); c.fillStyle = i.second; c.fill(circle(0, 6, 8.5)); });
  },
  luftmatratze(c, i, look) {
    const bed = new Path2D(); bed.roundRect(-49, -30, 98, 60, 15);
    body(c, bed, i, look, () => { for (const y of [-15, 0, 15]) line(c, `M-18 ${y} L41 ${y}`, i.second, 5); }, 0);
    const head = new Path2D(); head.roundRect(-49, -30, 22, 60, 11);
    part(c, head, i.second);
  },
  delfin(c, i, look) {
    part(c, p('M17 -14 C31 -16 42 -8 45 5 C35 2 26 5 17 12Z'), i.second);
    part(c, p('M-4 32 C-18 28 -32 32 -38 42 C-26 42 -14 44 -6 42 C0 50 12 52 22 48 C18 38 8 32 -4 32Z'), i.second);
    part(c, p('M-12 -33 C-24 -38 -36 -36 -37 -31 C-36 -26 -24 -23 -12 -24Z'), i.second);
    body(c, p('M-22 -28 C-14 -50 14 -48 22 -24 C30 0 18 24 0 40 L-9 36 C0 20 -2 4 -8 -8 C-12 -16 -22 -18 -22 -28Z'), i, look, () => rings(c, -34, 6, [36, 43, 50], i.second, 3.6, -0.75, 1));
    c.fillStyle = '#fff'; c.fill(circle(-6, -29, 5.6)); c.fillStyle = i.dark; c.fill(circle(-7, -30, 3.2));
  },
  welle(c, i) {
    // Three crests, one behind the other.
    for (const [y, color] of [[-20, i.base], [6, i.second], [32, i.base]] as const) line(c, `M-43 ${y + 9} C-33 ${y - 17} -13 ${y - 17} -1 ${y} C11 ${y + 17} 31 ${y + 17} 43 ${y - 7}`, color, 14.5);
  },
  qualle(c, i, look) {
    for (const [x, e] of [[-24, 40], [-8, 48], [8, 48], [24, 40]] as const) line(c, `M${x} 4 C${x - 9} 14 ${x + 9} 24 ${x} ${e}`, i.second, 6.6);
    body(c, p('M-40 4 C-41 -28 -22 -46 0 -46 C22 -46 41 -28 40 4 C40 11 -40 11 -40 4Z'), i, look, () => rings(c, 0, 4, [33, 41], i.second, 4.4, 3.4, 6.03));
    eyes(c, i, 12, -8, 7.4);
  },
  flamingo(c, i, look) {
    const ring = new Path2D(); ring.arc(0, 15, 34, 0, 7); ring.closePath(); ring.moveTo(12, 15); ring.arc(0, 15, 12, 0, 7, true);
    body(c, ring, i, look, () => rings(c, 0, 15, [17.5, 23.5, 29.5], i.second, 2.8, 0.5, 2.64), 0);
    line(c, 'M0 -8 C-20 -12 -20 -34 -2 -35', i.base, 13, GAP);
    part(c, p('M6 -43 C20 -48 29 -40 27 -27 C22 -32 14 -31 7 -28Z'), i.second);
    c.fillStyle = i.dark; c.fill(p('M22 -42 C28 -39 29 -33 27 -27 C24.5 -30 21.5 -31 19 -31Z'));
    part(c, circle(0, -35, 11.5), i.base);
    c.fillStyle = '#fff'; c.fill(circle(1, -37, 4.8)); c.fillStyle = i.dark; c.fill(circle(1.5, -38, 2.7));
  },
  rochen(c, i, look) {
    line(c, 'M0 28 C5 36 -5 42 0 49', i.second, 5.5);
    body(c, p('M0 -42 C14 -34 26 -20 49 -4 C36 6 18 14 7 34 L-7 34 C-18 14 -36 6 -49 -4 C-26 -20 -14 -34 0 -42Z'), i, look, () => { for (const s of [-1, 1]) for (const d of [0, 7, 14]) line(c, `M${s * (47 - d)} ${-10 - d * 0.65} C${s * (36 - d)} ${-1} ${s * (25 - d * 0.7)} ${5} ${s * (17 - d * 0.5)} ${18}`, i.second, 2.8); });
    c.fillStyle = i.pale; c.fill(p('M5 -14 L-9 5 L-1.5 5 L-5 22 L9 0 L1.5 0Z'));
    eyes(c, i, 8.5, -24, 4.8);
  },
  robbe(c, i, look) {
    part(c, both('M20 0 C36 2 47 16 47 32 C35 32 22 26 14 18Z'), i.second);
    part(c, both('M2 32 C14 32 27 39 30 49 C18 52 6 49 1 42Z'), i.second);
    body(c, p('M0 -34 C17 -34 21 -20 23 -4 C26 16 14 34 0 41 C-14 34 -26 16 -23 -4 C-21 -20 -17 -34 0 -34Z'), i, look, () => { c.fillStyle = i.second; for (const [x, y, r] of [[-9, 6, 4], [8, 1, 3], [6, 15, 4.6], [-6, 20, 3]] as const) c.fill(circle(x, y, r)); });
    for (const s of [-1, 1]) for (const [y, e] of [[-29, -37], [-26, -28], [-23, -19]] as const) line(c, `M${s * 7} ${y} L${s * 29} ${e}`, i.pale, 2.6);
    // The ball she nudges with.
    part(c, circle(0, -40, 9.5), i.second);
    eyes(c, i, 10, -14, 5.6);
  },
  frosch(c, i, look) {
    // Folded legs, ready to jump.
    for (const s of [-1, 1]) { line(c, `M${s * 18} 22 C${s * 46} 8 ${s * 50} 30 ${s * 30} 34 C${s * 22} 36 ${s * 26} 46 ${s * 40} 46`, i.second, 8.5); line(c, `M${s * 20} -8 C${s * 32} -10 ${s * 38} -18 ${s * 40} -28`, i.second, 7.5); }
    body(c, p('M0 -34 C22 -34 31 -16 28 6 C25 28 12 42 0 42 C-12 42 -25 28 -28 6 C-31 -16 -22 -34 0 -34Z'), i, look, () => { for (const x of [-9, 0, 9]) line(c, `M${x} ${8 - Math.abs(x) * 0.3} L${x} 50`, i.second, 4); });
    for (const s of [-1, 1]) part(c, circle(s * 17, -31, 12.5), i.base);
    eyes(c, i, 17, -32, 8.5);
    line(c, 'M-10 -16 C-5 -12 5 -12 10 -16', i.dark, 3.6);
  },
  pelikan(c, i, look) {
    // Broad wings, and a beak that is half the bird.
    part(c, both('M8 8 C22 -4 42 -2 49 14 C48 30 38 38 24 40 C20 32 14 26 6 24Z'), i.second);
    for (const s of [-1, 1]) for (const d of [0, 7, 14]) line(c, `M${s * (43 - d)} ${11 + d * 0.3} C${s * (41 - d)} ${22 + d * 0.3} ${s * (36 - d)} ${28 + d * 0.3} ${s * (28 - d * 0.8)} ${32 + d * 0.2}`, i.base, 2.6);
    body(c, p('M0 -6 C15 -4 18 12 15 26 C12 38 6 45 0 50 C-6 45 -12 38 -15 26 C-18 12 -15 -4 0 -6Z'), i, look, () => undefined);
    part(c, p('M-14 -8 C-21 -26 -9 -44 0 -51 C9 -44 21 -26 14 -8Z'), i.second);
    line(c, 'M0 -43 L0 -14', i.pale, 3.6);
    part(c, circle(0, -1, 14.5), i.base);
    eyes(c, i, 7.6, -4, 5);
  },
  wal(c, i, look) {
    part(c, p('M0 34 C8 38 24 36 32 44 C22 52 8 50 0 46 C-8 50 -22 52 -32 44 C-24 36 -8 38 0 34Z'), i.second);
    part(c, both('M32 -2 C44 4 50 14 49 26 C40 24 32 20 26 14Z'), i.second);
    body(c, p('M0 -50 C26 -50 40 -32 38 -8 C36 16 14 28 6 42 L-6 42 C-14 28 -36 16 -38 -8 C-40 -32 -26 -50 0 -50Z'), i, look, () => { for (const x of [-18, -9, 0, 9, 18]) line(c, `M${x} ${-54} L${x} ${-34 + Math.abs(x) * 0.2}`, i.second, 3.8); });
    rings(c, 0, -2, [5.5], i.second, 4);
    eyes(c, i, 24, -20, 5.6);
  },
};

export function drawToy(c: C, k: Kind, side: Side, look?: string): void { DRAW[k](c, INK[side], look); }

const cache = new Map<string, HTMLCanvasElement>();
function paint(k: Kind, side: Side, px: number, look: string | undefined, turn: boolean): HTMLCanvasElement {
  const el = document.createElement('canvas');
  el.width = el.height = Math.round(px);
  const c = el.getContext('2d')!;
  c.translate(px / 2, px / 2);
  c.scale(px / 104, px / 104);
  if (turn) c.rotate(Math.PI);
  drawToy(c, k, side, look);
  return el;
}
/** A finished picture, so nothing has to be drawn while playing. `px` is its edge in real pixels. `flat` = its shape in one colour. */
export function sprite(k: Kind, side: Side, px: number, look?: string, flat?: string): HTMLCanvasElement {
  const key = `${k}${side}${Math.round(px)}${look ?? ''}${flat ?? ''}`;
  let el = cache.get(key);
  if (!el) {
    el = paint(k, side, px, look, side === 1);
    if (flat) { const c = el.getContext('2d')!; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = flat; c.fillRect(0, 0, el.width, el.height); }
    cache.set(key, el);
  }
  return el;
}
export const forget = (): void => cache.clear();

/** For cards and lists: always upright. */
export function picture(k: Kind, side: Side, size: number, look?: string): HTMLCanvasElement {
  const el = paint(k, side, size * Math.min(3, window.devicePixelRatio || 1), look, false);
  el.style.width = el.style.height = `${size}px`;
  el.setAttribute('aria-hidden', 'true');
  return el;
}
