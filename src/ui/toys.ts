import type { Side } from '../core/sim.ts';
import type { Kind } from '../core/units.ts';

/**
 * The inflatables, drawn in code: seen from above, heading up, inside a box from -50 to 50.
 * One colour per side, the kind shows in the outline alone. A lighter spot and a darker rim make them look blown up.
 */
type C = CanvasRenderingContext2D;
interface Ink { base: string; hi: string; lo: string; line: string; spot: string }
export const INK: [Ink, Ink] = [
  { base: '#ffc41f', hi: '#fff0b0', lo: '#e58a00', line: '#442600', spot: '#ff6a2b' },
  { base: '#f4517c', hi: '#ffc2d0', lo: '#b91f50', line: '#3d0718', spot: '#fff1dc' },
];
/** Size relative to the lane width. */
export const SCALE: Record<Kind, number> = {
  enten: 0.5, kugelfisch: 0.82, hai: 1.06, schwertfisch: 0.86, krake: 0.84, schildkroete: 0.98,
  luftmatratze: 0.95, delfin: 0.86, welle: 0.9, qualle: 0.7, flamingo: 0.9, rochen: 0.98,
};

const p = (d: string): Path2D => new Path2D(d);
const circle = (x: number, y: number, r: number): Path2D => { const c = new Path2D(); c.arc(x, y, r, 0, 7); return c; };
const oval = (x: number, y: number, a: number, b: number, turn = 0): Path2D => { const c = new Path2D(); c.ellipse(x, y, a, b, turn, 0, 7); return c; };
const LINE = 5;

function pattern(c: C, look: string | undefined, ink: Ink): void {
  if (!look) return;
  c.save();
  c.globalAlpha = 0.85;
  c.fillStyle = c.strokeStyle = ink.spot;
  c.lineWidth = 7;
  if (look === 'streifen') for (let y = -52; y < 60; y += 17) c.fillRect(-60, y, 120, 7);
  if (look === 'punkte') for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { c.beginPath(); c.arc(-56 + i * 15 + (j % 2) * 7.5, -56 + j * 14, 3.8, 0, 7); c.fill(); }
  if (look === 'karo') for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) c.fillRect(-58 + i * 13, -58 + j * 13, 13, 13);
  if (look === 'tiger') for (let y = -46; y < 56; y += 15) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 60, y - 6); c.quadraticCurveTo(s * 26, y - 3, s * 9, y + 6); c.quadraticCurveTo(s * 28, y + 5, s * 60, y + 5); c.fill(); }
  if (look === 'sterne') for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) star(c, -50 + i * 21 + (j % 2) * 10, -50 + j * 17, 6.5);
  if (look === 'wellen') for (let y = -50; y < 60; y += 15) { c.lineWidth = 5; c.beginPath(); for (let x = -60; x <= 60; x += 4) c.lineTo(x, y + Math.sin(x / 6) * 4); c.stroke(); }
  c.restore();
}
function star(c: C, x: number, y: number, r: number): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.fill();
}

/** Fills a shape so it looks full of air. */
function air(c: C, shape: Path2D, ink: Ink, look?: string, base = ink.base): void {
  c.save();
  c.lineWidth = LINE * 2;
  c.strokeStyle = ink.line;
  c.stroke(shape);
  c.clip(shape);
  c.fillStyle = base === ink.base ? ink.lo : ink.lo;
  c.fillRect(-90, -90, 180, 180);
  c.translate(-3.5, -4.5);
  c.fillStyle = base;
  c.fill(shape);
  c.translate(3.5, 4.5);
  pattern(c, look, ink);
  c.restore();
}
function shine(c: C, ink: Ink, d: string, w = 5): void {
  c.save();
  c.strokeStyle = ink.hi;
  c.globalAlpha = 0.95;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.stroke(p(d));
  c.restore();
}
function eyes(c: C, x: number, y: number, r = 5): void {
  for (const s of [-1, 1]) {
    c.fillStyle = '#fff'; c.fill(circle(s * x, y, r));
    c.fillStyle = '#1b1020'; c.fill(circle(s * (x - 0.5), y - r * 0.3, r * 0.58));
  }
}
function valve(c: C, ink: Ink, x: number, y: number): void {
  c.fillStyle = ink.line; c.fill(circle(x, y, 4)); c.fillStyle = ink.hi; c.fill(circle(x, y, 2));
}
const seam = (c: C, ink: Ink, d: string, w = 2.4): void => { c.save(); c.strokeStyle = ink.lo; c.lineWidth = w; c.lineCap = 'round'; c.stroke(p(d)); c.restore(); };

const DRAW: Record<Kind, (c: C, i: Ink, look?: string) => void> = {
  enten(c, i, look) {
    air(c, p('M0 46 C-10 46 -14 40 -12 34 L12 34 C14 40 10 46 0 46Z'), i);
    air(c, oval(0, 12, 32, 30), i, look);
    air(c, circle(0, -19, 20), i);
    air(c, p('M-13 -35 C-13 -49 13 -49 13 -35 C8 -31 -8 -31 -13 -35Z'), i, undefined, i.spot);
    seam(c, i, 'M-22 6 C-20 20 -14 28 -8 30 M22 6 C20 20 14 28 8 30', 3);
    eyes(c, 11, -20, 5.5);
    shine(c, i, 'M-25 16 C-26 10 -24 5 -22 3');
  },
  kugelfisch(c, i, look) {
    const spikes = new Path2D();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const at = (r: number, d: number): [number, number] => [Math.cos(a + d) * r, Math.sin(a + d) * r + 2];
      spikes.moveTo(...at(30, -0.16)); spikes.lineTo(...at(47, 0)); spikes.lineTo(...at(30, 0.16));
    }
    c.fillStyle = i.line; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = i.line; c.stroke(spikes); c.fill(spikes);
    c.fillStyle = i.spot; c.fill(spikes);
    air(c, circle(0, 2, 35), i, look);
    eyes(c, 15, -15, 8);
    c.fillStyle = i.line; c.fill(oval(0, -27, 6, 4.5));
    shine(c, i, 'M-25 6 C-24 14 -20 20 -15 24');
    valve(c, i, 12, 22);
  },
  hai(c, i, look) {
    air(c, p('M-15 -6 C-30 0 -44 14 -47 26 C-34 22 -20 20 -12 20Z M15 -6 C30 0 44 14 47 26 C34 22 20 20 12 20Z'), i);
    air(c, p('M-4 30 C-10 40 -22 46 -28 50 C-14 52 -4 48 0 43 C4 48 14 52 28 50 C22 46 10 40 4 30Z'), i);
    air(c, p('M0 -50 C16 -44 22 -22 20 -2 C18 16 10 30 5 40 L-5 40 C-10 30 -18 16 -20 -2 C-22 -22 -16 -44 0 -50Z'), i, look);
    c.fillStyle = '#fff'; c.strokeStyle = i.line; c.lineWidth = 2; c.lineJoin = 'round';
    const teeth = p('M-13 -35 L-9 -28 L-5 -36 L0 -28 L5 -36 L9 -28 L13 -35 C8 -45 -8 -45 -13 -35Z');
    c.fill(teeth); c.stroke(teeth);
    eyes(c, 12, -18, 5);
    seam(c, i, 'M-15 0 C-13 3 -13 7 -14 10 M-10 1 C-8 4 -8 8 -9 11 M15 0 C13 3 13 7 14 10 M10 1 C8 4 8 8 9 11', 3);
    c.fillStyle = i.lo; c.fill(p('M0 2 C5 10 4 20 0 26 C-4 20 -5 10 0 2Z'));
  },
  schwertfisch(c, i, look) {
    air(c, p('M-6 -14 L-2 -50 L2 -50 L6 -14Z'), i, undefined, '#ffffff');
    air(c, p('M-10 -4 C-22 0 -28 8 -30 14 C-20 13 -12 12 -8 12Z M10 -4 C22 0 28 8 30 14 C20 13 12 12 8 12Z'), i);
    air(c, p('M0 30 C-6 38 -20 42 -26 50 C-12 50 -4 46 0 42 C4 46 12 50 26 50 C20 42 6 38 0 30Z'), i);
    air(c, p('M0 -24 C10 -22 15 -10 14 2 C13 16 6 28 3 36 L-3 36 C-6 28 -13 16 -14 2 C-15 -10 -10 -22 0 -24Z'), i, look);
    eyes(c, 8, -10, 4.8);
    c.fillStyle = i.lo; c.fill(p('M0 -2 C6 6 4 16 0 24 C-4 16 -6 6 0 -2Z'));
    shine(c, i, 'M-8 2 C-8 7 -7 12 -6 15', 3.5);
  },
  krake(c, i, look) {
    c.translate(0, -2); c.scale(0.94, 0.94);
    c.lineCap = 'round'; c.lineJoin = 'round';
    const arms = p('M-14 6 C-30 6 -40 14 -44 4 M-13 14 C-26 22 -36 30 -44 26 M-7 18 C-10 32 -22 42 -26 48 M14 6 C30 6 40 14 44 4 M13 14 C26 22 36 30 44 26 M7 18 C10 32 22 42 26 48');
    c.strokeStyle = i.line; c.lineWidth = 20; c.stroke(arms);
    c.strokeStyle = i.lo; c.lineWidth = 11; c.stroke(arms);
    c.save(); c.translate(-1, -2); c.strokeStyle = i.base; c.lineWidth = 8; c.stroke(arms); c.restore();
    air(c, p('M-6 -42 L-5 -50 L5 -50 L6 -42Z'), i, undefined, i.spot);
    air(c, oval(0, -10, 27, 32), i, look);
    eyes(c, 12, -4, 8.5);
    shine(c, i, 'M-16 -20 C-14 -28 -9 -33 -4 -35');
    valve(c, i, 0, 15);
  },
  schildkroete(c, i, look) {
    air(c, p('M-20 -20 C-34 -34 -46 -32 -48 -22 C-42 -14 -32 -8 -22 -6Z M20 -20 C34 -34 46 -32 48 -22 C42 -14 32 -8 22 -6Z M-22 22 C-32 28 -38 40 -34 45 C-26 46 -16 40 -12 34Z M22 22 C32 28 38 40 34 45 C26 46 16 40 12 34Z'), i, undefined, i.spot);
    air(c, oval(0, -36, 13, 14), i, undefined, i.spot);
    eyes(c, 6, -41, 3.8);
    air(c, oval(0, 6, 33, 37), i, look);
    seam(c, i, 'M0 -14 L14 -4 L14 14 L0 24 L-14 14 L-14 -4Z M0 -14 L0 -30 M14 -4 L30 -10 M14 14 L29 22 M0 24 L0 42 M-14 14 L-29 22 M-14 -4 L-30 -10', 4);
    shine(c, i, 'M-24 0 C-24 -8 -20 -16 -14 -20');
  },
  // Long tubes and a pillow, so nobody takes it for the main button, which is an air bed too.
  luftmatratze(c, i, look) {
    const b = new Path2D(); b.roundRect(-48, -27, 96, 54, 15);
    air(c, b, i, look);
    for (const y of [-9.5, 9.5]) seam(c, i, `M-14 ${y} L42 ${y}`, 4);
    for (const y of [-18, 0, 18]) shine(c, i, `M-6 ${y - 2} L18 ${y - 2}`, 4);
    const q = new Path2D(); q.roundRect(-49, -31, 30, 62, 12);
    air(c, q, i, undefined, i.spot);
  },
  delfin(c, i, look) {
    air(c, p('M16 -18 C30 -22 42 -16 46 -6 C38 -6 30 0 24 8Z'), i);
    air(c, p('M-6 34 C-18 32 -32 36 -38 46 C-24 47 -12 47 -4 43 C2 50 14 52 24 48 C20 38 10 33 0 32Z'), i);
    air(c, p('M-16 -34 C-26 -36 -36 -33 -36 -28 C-35 -23 -24 -21 -14 -21Z'), i, undefined, i.spot);
    air(c, p('M-22 -32 C-14 -48 10 -46 20 -26 C30 -4 18 24 2 40 L-8 37 C-2 22 -2 4 -8 -8 C-12 -15 -22 -16 -24 -22Z'), i, look);
    air(c, p('M-2 -8 C-12 -4 -22 4 -24 15 C-14 14 -2 10 6 2Z'), i);
    c.fillStyle = '#fff'; c.fill(circle(-7, -30, 5.5)); c.fillStyle = '#1b1020'; c.fill(circle(-8.5, -31, 3.2));
    shine(c, i, 'M6 -34 C12 -29 16 -20 16 -12', 5);
  },
  welle(c, i) {
    c.lineJoin = 'round';
    const w = p('M-50 40 C-46 0 -26 -40 10 -42 C34 -43 48 -26 46 -8 C45 4 34 10 26 5 C20 1 21 -8 28 -10 C20 -20 4 -16 2 2 C0 20 18 34 50 40Z');
    c.lineWidth = LINE * 2; c.strokeStyle = i.line; c.stroke(w);
    c.fillStyle = '#eafcff'; c.fill(w);
    c.save(); c.clip(w);
    c.fillStyle = i.base; c.fill(p('M-60 50 C-50 4 -24 -28 8 -29 C20 -29 28 -24 32 -17 C18 -22 -4 -16 -6 4 C-8 22 14 40 60 48Z'));
    c.strokeStyle = i.lo; c.lineWidth = 5; c.lineCap = 'round';
    c.stroke(p('M-34 38 C-32 14 -22 -4 -8 -14 M-18 40 C-20 28 -18 16 -15 8'));
    c.restore();
  },
  qualle(c, i, look) {
    c.lineCap = 'round';
    const legs = p('M-22 4 C-30 16 -16 24 -24 42 M-8 6 C-14 20 0 28 -8 47 M8 6 C2 20 16 28 8 47 M22 4 C16 16 30 24 24 42');
    c.strokeStyle = i.line; c.lineWidth = 14; c.stroke(legs); c.strokeStyle = i.spot; c.lineWidth = 6; c.stroke(legs);
    air(c, p('M-36 4 C-38 -30 -18 -44 0 -44 C18 -44 38 -30 36 4 C30 12 22 12 18 4 C12 12 4 12 0 4 C-4 12 -12 12 -18 4 C-22 12 -30 12 -36 4Z'), i, look);
    eyes(c, 12, -14, 7);
    shine(c, i, 'M-24 -18 C-22 -26 -16 -33 -8 -35');
  },
  flamingo(c, i, look) {
    const ring = new Path2D(); ring.arc(0, 16, 32, 0, 7); ring.arc(0, 16, 12, 0, 7, true);
    c.save(); c.lineWidth = LINE * 2; c.strokeStyle = i.line; c.stroke(ring); c.restore();
    air(c, ring, i, look);
    air(c, p('M-34 8 C-48 14 -46 34 -36 38 C-34 28 -34 18 -34 8Z M34 8 C48 14 46 34 36 38 C34 28 34 18 34 8Z'), i, undefined, i.spot);
    c.lineCap = 'round';
    const neck = p('M-2 -6 C-20 -14 -20 -30 -4 -32');
    c.strokeStyle = i.line; c.lineWidth = 23; c.stroke(neck); c.strokeStyle = i.base; c.lineWidth = 13; c.stroke(neck);
    air(c, circle(0, -32, 12), i);
    air(c, p('M9 -40 C22 -44 28 -36 26 -26 C22 -30 16 -28 10 -25Z'), i, undefined, '#ffffff');
    c.fillStyle = i.line; c.fill(p('M20 -40 C27 -38 28 -32 26 -26 C23 -29 21 -30 19 -30Z'));
    c.fillStyle = '#fff'; c.fill(circle(2, -35, 4.6)); c.fillStyle = '#1b1020'; c.fill(circle(3, -35.5, 2.6));
    shine(c, i, 'M-24 16 C-24 6 -18 -1 -12 -4');
  },
  rochen(c, i, look) {
    c.lineCap = 'round';
    c.strokeStyle = i.line; c.lineWidth = 13; c.stroke(p('M0 24 C2 34 -4 42 0 49')); c.strokeStyle = i.base; c.lineWidth = 5; c.stroke(p('M0 24 C2 34 -4 42 0 49'));
    air(c, p('M0 -38 C12 -36 20 -24 48 -6 C50 0 46 4 38 6 C24 10 14 20 6 32 L-6 32 C-14 20 -24 10 -38 6 C-46 4 -50 0 -48 -6 C-20 -24 -12 -36 0 -38Z'), i, look);
    eyes(c, 9, -20, 5);
    c.fillStyle = i.spot; c.strokeStyle = i.line; c.lineWidth = 2.5; c.lineJoin = 'round';
    const bolt = p('M4 -8 L-8 8 L-1 8 L-5 21 L8 3 L1 3Z');
    c.stroke(bolt); c.fill(bolt);
    shine(c, i, 'M-34 -5 C-28 -9 -22 -12 -17 -16', 4);
  },
};

export function drawToy(c: C, k: Kind, side: Side, look?: string): void {
  c.lineJoin = 'round';
  DRAW[k](c, INK[side], look);
}

const cache = new Map<string, HTMLCanvasElement>();
/** A finished picture, so nothing has to be drawn while playing. `px` is its edge in real pixels. */
export function sprite(k: Kind, side: Side, px: number, look?: string): HTMLCanvasElement {
  const key = `${k}${side}${Math.round(px)}${look ?? ''}`;
  let el = cache.get(key);
  if (!el) {
    el = document.createElement('canvas');
    el.width = el.height = Math.round(px);
    const c = el.getContext('2d')!;
    c.translate(px / 2, px / 2);
    c.scale(px / 112, px / 112);
    if (side === 1) c.rotate(Math.PI);
    drawToy(c, k, side, look);
    cache.set(key, el);
  }
  return el;
}
export const forget = (): void => cache.clear();

/** For cards and lists: always upright. */
export function picture(k: Kind, side: Side, size: number, look?: string): HTMLCanvasElement {
  const el = document.createElement('canvas');
  const px = Math.round(size * Math.min(3, window.devicePixelRatio || 1));
  el.width = el.height = px;
  el.style.width = el.style.height = `${size}px`;
  el.setAttribute('aria-hidden', 'true');
  const c = el.getContext('2d')!;
  c.translate(px / 2, px / 2);
  c.scale(px / 112, px / 112);
  drawToy(c, k, side, look);
  return el;
}
