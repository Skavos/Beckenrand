import { still } from './dom.ts';
import { rng } from '../core/rng.ts';
import { LANES, type Event, type Find, type Side, type State } from '../core/sim.ts';
import { UNITS, type Kind } from '../core/units.ts';
import { INK, SCALE, forget, picture, sprite } from './toys.ts';

/**
 * Draws the pool. The floor is painted once, only what moves is painted every frame, and only from finished pictures.
 */
export interface Box { x: number; w: number; top: number; bottom: number; lane: number }
interface Bit { x: number; y: number; vx: number; vy: number; r: number; t: number; end: number; color: string }
interface Ring { x: number; y: number; r: number; t: number; end: number; color: string; w: number }
interface Word { x: number; y: number; text: string; t: number; end: number; color: string; line: string; size: number }
interface Shot { from: number; to: number; x: number; t: number; end: number; color: string; zap: boolean; lane: number }
interface Pose { x: number; hit: number; born: number; p: number }
export interface Ghost { k: Kind; lane: number; ok: boolean }

const SPREAD = [-0.21, 0.2, -0.17, 0.23];


export class Pool {
  box: Box = { x: 0, w: 300, top: 0, bottom: 600, lane: 100 };
  wear: Partial<Record<Kind, string>> = {};
  /** Smaller toys for the start page on low screens. */
  zoom = 1;
  private readonly c: CanvasRenderingContext2D;
  private readonly f: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private bits: Bit[] = [];
  private rings: Ring[] = [];
  private words: Word[] = [];
  private shots: Shot[] = [];
  private waves: { lane: number; side: Side; t: number }[] = [];
  private poses = new Map<number, Pose>();
  private time = 0;
  private shake = 0;
  private readonly floor: HTMLCanvasElement;
  private readonly ropes: HTMLCanvasElement;
  private readonly water: HTMLElement;
  private readonly top: HTMLCanvasElement;

  constructor(floor: HTMLCanvasElement, water: HTMLElement, ropes: HTMLCanvasElement, top: HTMLCanvasElement) {
    this.floor = floor;
    this.water = water;
    this.ropes = ropes;
    this.top = top;
    this.f = floor.getContext('2d')!;
    this.c = top.getContext('2d')!;
  }

  layout(w: number, h: number, top: number, bottom: number): void {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.w = w; this.h = h; this.dpr = dpr;
    for (const el of [this.floor, this.ropes, this.top]) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); el.style.width = `${w}px`; el.style.height = `${h}px`; }
    const pw = Math.min(w - 28, 460);
    this.box = { x: (w - pw) / 2, w: pw, top: top + 30, bottom: h - bottom - 30, lane: pw / LANES };
    forget();
    this.paint();
  }

  x(lane: number): number { return this.box.x + (lane + 0.5) * this.box.lane; }
  y(p: number): number { return this.box.bottom - (p / 100) * (this.box.bottom - this.box.top); }
  laneAt(x: number, y: number): number | null {
    const b = this.box;
    if (y < b.top - 30 || y > b.bottom + 34 || x < b.x - 20 || x > b.x + b.w + 20) return null;
    return Math.max(0, Math.min(LANES - 1, Math.floor((x - b.x) / b.lane)));
  }

  /** Tiles, stone rim, water, lane lines, starting blocks. */
  paint(): void {
    const { box: b, w, h, dpr } = this;
    let f = this.f;
    const css = getComputedStyle(document.documentElement);
    const v = (n: string): string => css.getPropertyValue(n).trim();
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.fillStyle = v('--tile'); f.fillRect(0, 0, w, h);
    f.strokeStyle = v('--grout'); f.lineWidth = 1.5; f.beginPath();
    const s = 26;
    for (let x = (w / 2) % s; x < w; x += s) { f.moveTo(x, 0); f.lineTo(x, h); }
    for (let y = (b.top - 30) % s; y < h; y += s) { f.moveTo(0, y); f.lineTo(w, y); }
    f.stroke();
    const rim = new Path2D(); rim.roundRect(b.x - 9, b.top - 26, b.w + 18, b.bottom - b.top + 52, 16);
    f.fillStyle = v('--rim-shade'); f.save(); f.translate(0, 4); f.fill(rim); f.restore();
    f.fillStyle = v('--rim'); f.fill(rim);
    const water = new Path2D(); water.roundRect(b.x, b.top, b.w, b.bottom - b.top, 7);
    f.save(); f.clip(water);
    f.fillStyle = v('--water'); f.fillRect(b.x, b.top, b.w, b.bottom - b.top);
    f.fillStyle = v('--shallow');
    for (const y of [b.top, b.bottom - 34]) f.fillRect(b.x, y, b.w, 34);
    f.fillStyle = v('--mark');
    for (let l = 0; l < LANES; l++) {
      const x = this.x(l);
      f.fillRect(x - 5, b.top + 52, 10, b.bottom - b.top - 104);
      f.fillRect(x - 17, b.top + 46, 34, 10); f.fillRect(x - 17, b.bottom - 56, 34, 10);
    }
    f.fillStyle = v('--deep'); f.fillRect(b.x, b.top, b.w, 5);
    f.restore();
    this.lines(v('--line-a'), v('--line-b'));
    f = this.ropes.getContext('2d')!;
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.clearRect(0, 0, w, h);
    for (let l = 1; l < LANES; l++) {
      const x = b.x + l * b.lane;
      f.fillStyle = v('--rope'); f.fillRect(x - 1, b.top, 2, b.bottom - b.top);
      let i = 0;
      for (let y = b.top + 7; y < b.bottom - 4; y += 11, i++) {
        f.fillStyle = i % 4 < 2 ? v('--float-a') : v('--float-b');
        f.beginPath(); f.roundRect(x - 4, y, 8, 8, 3); f.fill();
      }
    }
    f.textAlign = 'center'; f.textBaseline = 'middle'; f.font = `400 15px 'Bagel Fat One', sans-serif`;
    for (let l = 0; l < LANES; l++) for (const [y, ink] of [[b.bottom + 12, INK[0]], [b.top - 13, INK[1]]] as const) {
      f.fillStyle = ink.line; f.beginPath(); f.roundRect(this.x(l) - 25, y - 11, 50, 22, 7); f.fill();
      f.fillStyle = ink.base; f.beginPath(); f.roundRect(this.x(l) - 22.5, y - 9, 45, 16, 5); f.fill();
      f.fillStyle = ink.line; f.fillText(String(l + 1), this.x(l), y);
    }
  }

  /**
   * The white squiggles of a sunny pool, the way David Hockney painted them: closed, wobbly loops of uneven width.
   * Two layers drift slowly against each other, which only costs the browser a shift.
   */
  private lines(a: string, z: string): void {
    const { box: b, dpr } = this;
    const el = this.water;
    el.style.cssText = `left:${b.x}px;top:${b.top}px;width:${b.w}px;height:${b.bottom - b.top}px`;
    el.replaceChildren(...[a, z].map((color, layer) => {
      const cv = document.createElement('canvas');
      const w = b.w + 60, h = b.bottom - b.top + 60;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      cv.style.cssText = `width:${w}px;height:${h}px`;
      const c = cv.getContext('2d')!;
      c.scale(dpr, dpr);
      c.fillStyle = color;
      const r = rng(11 + layer * 5);
      const cell = layer ? 118 : 88;
      for (let row = 0; row * cell * 0.6 < h + cell; row++) for (let col = -1; col * cell < w + cell; col++) {
        if (r() < 0.16) continue;
        const x = (col + (row % 2) * 0.5 + (r() - 0.5) * 0.3) * cell, y = (row + (r() - 0.5) * 0.3) * cell * 0.6;
        const rx = cell * (0.34 + r() * 0.14), ry = cell * (0.13 + r() * 0.12), turn = r() * 6.3, bump = 2 + Math.floor(r() * 2), deep = 0.16 + r() * 0.2;
        const part = r() < 0.4 ? 0.55 + r() * 0.3 : 1, fat = layer ? 2.1 : 2.5;
        // One closed shape with two edges, so the brush gets thicker and thinner without a seam.
        const n = 64, out: [number, number][] = [], back: [number, number][] = [];
        for (let i = 0; i <= n; i++) {
          const g = turn + (i / n) * Math.PI * 2 * part;
          const q = 1 + deep * Math.sin(g * bump + turn), dq = deep * bump * Math.cos(g * bump + turn);
          const px = x + Math.cos(g) * rx * q, py = y + Math.sin(g) * ry * q;
          const tx = (-Math.sin(g) * q + Math.cos(g) * dq) * rx, ty = (Math.cos(g) * q + Math.sin(g) * dq) * ry, len = Math.hypot(tx, ty) || 1;
          const fade = part < 1 ? Math.min(1, Math.sin((i / n) * Math.PI) * 2.4) : 1;
          const b2 = (fat + 1.5 * Math.sin(g * 2 + turn * 3)) * fade;
          out.push([px - (ty / len) * b2, py + (tx / len) * b2]);
          back.push([px + (ty / len) * b2, py - (tx / len) * b2]);
        }
        c.beginPath();
        out.forEach(([a1, b1], i) => (i ? c.lineTo(a1, b1) : c.moveTo(a1, b1)));
        if (part === 1) { c.closePath(); back.forEach(([a1, b1], i) => (i ? c.lineTo(a1, b1) : c.moveTo(a1, b1))); c.closePath(); c.fill('evenodd'); }
        else { back.reverse().forEach(([a1, b1]) => c.lineTo(a1, b1)); c.closePath(); c.fill(); }
      }
      return cv;
    }));
  }

  clear(): void {
    this.bits = []; this.rings = []; this.words = []; this.shots = []; this.waves = [];
    this.poses.clear();
    this.shake = 0;
  }

  private pose(id: number, lane: number, k: Kind, n: number, p: number): Pose {
    let q = this.poses.get(id);
    if (!q) {
      const off = k === 'enten' ? SPREAD[n % 4]! * this.zoom : ((id * 37) % 11 - 5) * 0.012;
      this.poses.set(id, q = { x: this.x(lane) + off * this.box.lane, hit: 0, born: this.time, p });
    }
    return q;
  }

  /** A short word right where it happened. */
  word(x: number, y: number, text: string, side: Side, size = 21, seconds = 1.2): void {
    const { c, box: b } = this;
    c.font = `400 ${size}px 'Bagel Fat One', sans-serif`;
    const half = c.measureText(text).width / 2 + 6;
    // Several at one place climb instead of covering each other.
    while (this.words.some((o) => Math.abs(o.x - x) < half && Math.abs(o.y - y) < size)) y -= size * 1.1;
    this.words.push({ x: Math.max(b.x + half - 8, Math.min(b.x + b.w - half + 8, x)), y, text, t: this.time, end: this.time + seconds, color: INK[side].base, line: INK[side].line, size });
  }
  at(id: number): { x: number; y: number } | null { const q = this.poses.get(id); return q ? { x: q.x, y: this.y(q.p) } : null; }

  /** Points at a toy without a word. */
  ripple(x: number, y: number): void { this.rings.push({ x, y, r: 0.5 * this.box.lane, t: this.time, end: this.time + 0.9, color: '#ffffff', w: 7 }); }

  /** Turns what happened into something to see. */
  react(ev: Event): void {
    const t = this.time;
    if (ev.e === 'hit') {
      const a = this.poses.get(ev.from.id), b = this.poses.get(ev.to.id);
      if (b) b.hit = t;
      const far = UNITS[ev.from.k].range > 10;
      if (far && a && b) this.shots.push({ from: a.p, to: b.p, x: a.x, t, end: t + (ev.from.k === 'rochen' ? 0.18 : 0.22), color: ev.from.k === 'rochen' ? '#fff7a8' : '#ffffff', zap: ev.from.k === 'rochen', lane: ev.to.l });
      if (b && !still.matches) this.spray(b.x, this.y(b.p), ev.from.k === 'hai' ? 7 : 2, '#e8fbff', ev.from.k === 'hai' ? 120 : 70);
    } else if (ev.e === 'pop') {
      const q = this.poses.get(ev.toy.id);
      if (!q) return;
      const ink = INK[ev.toy.s];
      this.rings.push({ x: q.x, y: this.y(q.p), r: 0.42 * this.box.lane * SCALE[ev.toy.k], t, end: t + 0.3, color: '#ffffff', w: 5 });
      this.spray(q.x, this.y(q.p), ev.toy.k === 'enten' ? 5 : 11, ink.base, 150);
    } else if (ev.e === 'goal') {
      const q = this.poses.get(ev.toy.id);
      const x = q?.x ?? this.x(ev.toy.l), y = this.y(ev.toy.s === 0 ? 100 : 0);
      const ink = INK[ev.toy.s];
      this.words.push({ x, y: y + (ev.toy.s === 0 ? 34 : -30), text: `+${ev.pts}`, t, end: t + 1.1, color: ink.base, line: ink.line, size: 30 });
      this.rings.push({ x, y, r: 20, t, end: t + 0.5, color: ink.base, w: 9 });
      this.spray(x, y, 14, '#ffffff', 190);
      if (ev.toy.s === 1 && !still.matches) this.shake = 1;
    } else if (ev.e === 'play') {
      this.rings.push({ x: this.x(ev.l), y: this.y(ev.s === 0 ? 3 : 97), r: 14, t, end: t + 0.45, color: '#ffffff', w: 6 });
      this.spray(this.x(ev.l), this.y(ev.s === 0 ? 3 : 97), 8, '#e8fbff', 130);
    } else if (ev.e === 'wave') this.waves.push({ lane: ev.l, side: ev.s, t });
    else if (ev.e === 'heal') { const q = this.poses.get(ev.to.id); if (q) this.spray(q.x, this.y(q.p), 3, '#c9fff0', 60); }
    else if (ev.e === 'jump') { const q = this.poses.get(ev.toy.id); if (q) this.spray(q.x, this.y(q.p), 6, '#ffffff', 110); }
    else if (ev.e === 'find') {
      const ink = INK[ev.s];
      this.words.push({ x: this.x(ev.find.l), y: this.y(ev.find.p), text: ev.find.k === 'pumpe' ? '+3 Puste' : '+1', t, end: t + 1.3, color: ink.base, line: ink.line, size: ev.find.k === 'pumpe' ? 22 : 30 });
      this.spray(this.x(ev.find.l), this.y(ev.find.p), 12, '#fff3b0', 150);
    }
  }

  private spray(x: number, y: number, n: number, color: string, v: number): void {
    if (still.matches) return;
    for (let i = 0; i < n && this.bits.length < 160; i++) {
      const a = Math.random() * 6.3, q = v * (0.4 + Math.random() * 0.6);
      this.bits.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: 2 + Math.random() * 3.4, t: this.time, end: this.time + 0.3 + Math.random() * 0.3, color });
    }
  }

  /** `mix` = how far between the last two steps, `before` = places at the step before. */
  draw(s: State | null, dt: number, mix = 1, before?: Map<number, number>, ghost?: Ghost | null, lit?: number | null): void {
    const { c, box: b, dpr } = this;
    this.time += dt;
    const t = this.time;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 4); c.translate(Math.sin(t * 70) * 3 * this.shake, Math.cos(t * 55) * 3 * this.shake); }
    if (lit !== null && lit !== undefined) {
      c.fillStyle = ghost && !ghost.ok ? 'rgba(20,30,60,.22)' : 'rgba(255,255,255,.2)';
      c.fillRect(b.x + lit * b.lane + 5, b.top, b.lane - 10, b.bottom - b.top);
    }
    for (const w of this.waves) {
      const q = (t - w.t) / 0.75;
      if (q > 1) continue;
      const y = this.y(w.side === 0 ? q * 100 : 100 - q * 100);
      c.save();
      c.beginPath(); c.rect(b.x + w.lane * b.lane + 5, b.top, b.lane - 10, b.bottom - b.top); c.clip();
      c.globalAlpha = 1 - q * q;
      for (const [d, a, col] of [[0, 1, '#ffffff'], [16, 0.65, '#d8f7ff'], [34, 0.35, '#ffffff']] as const) {
        c.strokeStyle = col; c.globalAlpha = a * (1 - q * q); c.lineWidth = 13;
        c.beginPath();
        for (let i = -1; i <= 7; i++) { const x = b.x + w.lane * b.lane + (i / 6) * b.lane; const yy = y + (w.side === 0 ? d : -d) + Math.sin(i * 1.4 + t * 9) * 5; if (i < 0) c.moveTo(x, yy); else c.lineTo(x, yy); }
        c.stroke();
      }
      c.restore();
    }
    this.waves = this.waves.filter((w) => t - w.t < 0.75);
    if (s) for (const f of s.finds) this.find(f, s.t);
    // An opponent close to home with nobody in the way: the block that needs a tap lights up.
    if (s && !s.over && s.t > 0) for (let l = 0; l < LANES; l++) {
      if (!s.toys.some((o) => o.s === 1 && o.l === l && o.p < 46) || s.toys.some((o) => o.s === 0 && o.l === l && o.p < 46)) continue;
      const on = still.matches ? 1 : 0.55 + 0.45 * Math.sin(t * 11);
      const x = this.x(l), y = b.bottom + 12;
      c.globalAlpha = on; c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(x - 29, y - 15, 58, 30, 10); c.fill();
      c.globalAlpha = 1; c.fillStyle = INK[1].base; c.beginPath(); c.roundRect(x - 24, y - 10, 48, 20, 6); c.fill();
      c.fillStyle = INK[1].line; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "400 15px 'Bagel Fat One', sans-serif"; c.fillText(String(l + 1), x, y + 1);
    }

    if (s) {
      const live = new Set<number>();
      const list = [...s.toys].sort((a, z) => Number(a.k !== 'luftmatratze') - Number(z.k !== 'luftmatratze') || z.p - a.p);
      for (const o of list) {
        live.add(o.id);
        const from = before?.get(o.id) ?? o.p;
        const p = from + (o.p - from) * mix;
        const q = this.pose(o.id, o.l, o.k, o.n, p);
        q.p = p;
        const u = UNITS[o.k];
        const full = o.hp / u.hp;
        const size = b.lane * SCALE[o.k] * (0.84 + 0.16 * full) * this.zoom;
        const rise = Math.min(1, (t - q.born) / 0.22);
        const hit = Math.max(0, 1 - (t - q.hit) / 0.16);
        const air = o.air > 0 ? Math.sin((o.air / 0.62) * Math.PI) : 0;
        const g = size * (0.35 + 0.65 * rise + 0.12 * Math.sin(rise * Math.PI)) * (1 + air * 0.35);
        const x = q.x + (o.stun > 0 ? Math.sin(t * 60) * 1.6 : 0), y = this.y(p) - air * 14;
        const img = sprite(o.k, o.s, b.lane * SCALE[o.k] * dpr * 1.1, o.s === 0 ? this.wear[o.k] : undefined);
        // Ripple instead of a shadow: it floats.
        if (o.k !== 'luftmatratze') { c.globalAlpha = 0.22; c.fillStyle = '#063a4c'; c.beginPath(); c.ellipse(q.x + 3, this.y(p) + 5 + air * 16, g * 0.4, g * 0.42, 0, 0, 7); c.fill(); c.globalAlpha = 1; }
        c.save();
        c.translate(x, y);
        c.rotate(o.k === 'luftmatratze' ? Math.sin(t * 1.3 + o.id) * 0.02 : Math.sin(t * 3.1 + o.id * 1.7) * 0.07);
        c.scale(1 + hit * 0.14, 1 - hit * 0.14);
        c.drawImage(img, -g / 2, -g / 2, g, g);
        if (hit > 0) { c.globalAlpha = hit * 0.5; c.globalCompositeOperation = 'lighter'; c.drawImage(img, -g / 2, -g / 2, g, g); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
        c.restore();
        if (o.slow > 0) { c.strokeStyle = 'rgba(214,190,255,.95)'; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.arc(x, y, g * 0.46, t * 2, t * 2 + 6.28); c.stroke(); c.setLineDash([]); }
        if (full < 0.99 && o.k !== 'enten') {
          const w = Math.min(46, g * 0.62), yy = y + (o.s === 0 ? g * 0.5 : -g * 0.5 - 7);
          c.fillStyle = INK[o.s].line; c.beginPath(); c.roundRect(x - w / 2 - 2, yy - 2, w + 4, 9, 4.5); c.fill();
          c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - w / 2, yy, Math.max(4, w * full), 5, 2.5); c.fill();
        }
      }
      for (const id of this.poses.keys()) if (!live.has(id) && t - this.poses.get(id)!.born > 0.3) this.poses.delete(id);
    }
    for (const q of this.shots) {
      const m = Math.min(1, (t - q.t) / (q.end - q.t));
      const y1 = this.y(q.from), y2 = this.y(q.to);
      if (q.zap) {
        c.strokeStyle = q.color; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(q.x, y1);
        for (let i = 1; i < 5; i++) c.lineTo(q.x + (i % 2 ? 9 : -9), y1 + ((y2 - y1) * i) / 5);
        c.lineTo(q.x, y2); c.stroke();
      } else { c.fillStyle = q.color; for (const d of [0, 0.12, 0.22]) { const k = Math.max(0, m - d); c.globalAlpha = 1 - d * 3; c.beginPath(); c.arc(q.x, y1 + (y2 - y1) * k, 5 - d * 10, 0, 7); c.fill(); } c.globalAlpha = 1; }
    }
    this.shots = this.shots.filter((q) => t < q.end);
    for (const r of this.rings) { const q = (t - r.t) / (r.end - r.t); if (q > 1) continue; c.globalAlpha = 1 - q; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - q) + 1; c.beginPath(); c.arc(r.x, r.y, r.r * (0.6 + q * 1.1), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    this.rings = this.rings.filter((r) => t < r.end);
    for (const o of this.bits) { const q = (t - o.t) / (o.end - o.t); if (q > 1) continue; c.fillStyle = o.color; c.beginPath(); c.arc(o.x + o.vx * (t - o.t), o.y + o.vy * (t - o.t), o.r * (1 - q), 0, 7); c.fill(); }
    this.bits = this.bits.filter((o) => t < o.end);
    if (ghost && lit !== null && lit !== undefined) {
      const g = b.lane * SCALE[ghost.k];
      c.globalAlpha = ghost.ok ? 0.8 : 0.4;
      c.drawImage(sprite(ghost.k, 0, g * dpr * 1.1, this.wear[ghost.k]), this.x(lit) - g / 2, this.y(ghost.k === 'luftmatratze' ? 24 : 4) - g / 2, g, g);
      c.globalAlpha = 1;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const o of this.words) {
      const q = (t - o.t) / (o.end - o.t);
      if (q > 1) continue;
      c.globalAlpha = q > 0.7 ? (1 - q) / 0.3 : 1;
      c.font = `400 ${o.size * (q < 0.12 ? 0.6 + q * 4 : 1.08)}px 'Bagel Fat One', sans-serif`;
      c.lineWidth = 7; c.strokeStyle = o.line; c.strokeText(o.text, o.x, o.y - q * 22);
      c.fillStyle = o.color; c.fillText(o.text, o.x, o.y - q * 22);
    }
    c.globalAlpha = 1;
    this.words = this.words.filter((o) => t < o.end);
  }

  private find(f: Find, at: number): void {
    if (at < f.t || at > f.end) return;
    const { c, box: b } = this;
    const come = Math.min(1, (at - f.t) / (f.ready - f.t));
    const x = this.x(f.l), y = this.y(f.p);
    const leave = f.end - at < 2 ? 0.45 + 0.4 * Math.sin(at * 12) : 1;
    c.save();
    if (f.k === 'strudel') {
      c.beginPath(); c.rect(b.x + f.l * b.lane + 5, b.top, b.lane - 10, b.bottom - b.top); c.clip();
      c.globalAlpha = 0.5 * come * leave; c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineCap = 'round';
      for (const yy of [this.y(24), y, this.y(76)]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, yy, 9 + i * 11, this.time * 2.4 + i * 1.8, this.time * 2.4 + i * 1.8 + 3.6); c.stroke(); }
    } else {
      // Before it can be taken it is pale, with a ring that closes.
      c.globalAlpha = (come < 1 ? 0.6 : 1) * leave;
      c.translate(x, y + Math.sin(this.time * 2.6) * 3);
      if (come < 1) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 25, -1.57, -1.57 + come * 6.28); c.stroke(); }
      else { c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(0, 0, 27 + Math.sin(this.time * 5) * 2, 0, 7); c.fill(); }
      c.scale(0.42, 0.42);
      drawFind(c, f.k);
    }
    c.restore();
  }
}

export function drawFind(c: CanvasRenderingContext2D, k: Find['k']): void {
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (k === 'pumpe') {
    const body = new Path2D(); body.roundRect(-15, -20, 30, 58, 6);
    c.strokeStyle = '#0b2b38'; c.lineWidth = 12; c.stroke(new Path2D('M0 -20 L0 -44 M-24 -46 L24 -46 M-26 44 L26 44 M15 26 C40 26 44 8 38 -8'));
    c.strokeStyle = '#e9f4f2'; c.lineWidth = 5; c.stroke(new Path2D('M0 -20 L0 -44 M-24 -46 L24 -46 M-26 44 L26 44 M15 26 C40 26 44 8 38 -8'));
    c.lineWidth = 9; c.strokeStyle = '#0b2b38'; c.stroke(body); c.fillStyle = '#3fd08a'; c.fill(body);
    c.fillStyle = '#d6ffe8'; c.fillRect(-9, -13, 5, 40);
  } else {
    c.drawImage(goldDuck(), -56, -56, 112, 112);
  }
}
let gold: HTMLCanvasElement | null = null;
function goldDuck(): HTMLCanvasElement {
  if (!gold) {
    gold = picture('enten', 0, 112);
    const c = gold.getContext('2d')!;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(0, 0, gold.width, gold.height);
  }
  return gold;
}
