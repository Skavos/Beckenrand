import { still } from './dom.ts';
import { LANES, type Event, type Find, type Side, type State } from '../core/sim.ts';
import { PREY, UNITS, type Kind } from '../core/units.ts';
import { INK, SCALE, forget, sprite } from './toys.ts';

/**
 * Draws the pool from two things only: lanes and rings. The floor is painted once, only what moves is painted
 * every frame, and only from finished pictures.
 */
export interface Box { x: number; w: number; top: number; bottom: number; lane: number }
interface Drop { x: number; y: number; vx: number; vy: number; r: number; t: number; end: number; color: string }
interface Ring { x: number; y: number; r: number; t: number; end: number; color: string; w: number }
interface Word { x: number; y: number; text: string; t: number; end: number; side: Side; size: number; /** Flies to the points it adds to. */ fly: boolean }
interface Shot { from: number; to: number; x: number; x2: number; t: number; end: number; zap: boolean }
interface Pose { x: number; hit: number; born: number; p: number; side: number }
export interface Ghost { k: Kind; lane: number; ok: boolean }

const SPREAD = [-0.26, 0.24, -0.2, 0.28];
/** How big a toy is on the water compared with its lane, so that two can lie side by side. */
const FIT = 0.8;
/** The band at either edge that has to be reached. */
const RIM = 24;
const FONT = "'Sofia Board', sans-serif";
const css = (n: string): string => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

export class Pool {
  box: Box = { x: 0, w: 300, top: 0, bottom: 600, lane: 100 };
  wear: Partial<Record<Kind, string>> = {};
  /** Smaller toys for the start page on low screens. */
  zoom = 1;
  /** Where the points stand, for what flies there. */
  goal: [number, number] = [0, 0];
  /** Opponents the chosen card would stop. */
  readonly marks = new Set<number>();
  /** Fixed places beside the middle of the lane, for the picture on the start page. */
  readonly seats = new Map<number, number>();
  private readonly c: CanvasRenderingContext2D;
  private readonly f: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private drops: Drop[] = [];
  private rings: Ring[] = [];
  private words: Word[] = [];
  private shots: Shot[] = [];
  private waves: { lane: number; side: Side; t: number }[] = [];
  private flash: { lane: number; side: Side; t: number }[] = [];
  private poses = new Map<number, Pose>();
  private time = 0;
  private line = '';
  private deep = '';
  private readonly floor: HTMLCanvasElement;
  private readonly light: HTMLCanvasElement;
  private readonly top: HTMLCanvasElement;

  constructor(floor: HTMLCanvasElement, light: HTMLCanvasElement, top: HTMLCanvasElement) {
    this.floor = floor;
    this.light = light;
    this.top = top;
    this.f = floor.getContext('2d')!;
    this.c = top.getContext('2d')!;
  }

  layout(w: number, h: number, top: number, bottom: number): void {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.w = w; this.h = h; this.dpr = dpr;
    for (const el of [this.floor, this.light, this.top]) { el.width = Math.round(w * dpr); el.height = Math.round(h * dpr); el.style.width = `${w}px`; el.style.height = `${h}px`; }
    const pw = Math.min(w - 12, 500);
    this.box = { x: (w - pw) / 2, w: pw, top, bottom: h - bottom, lane: pw / LANES };
    this.goal = [w * 0.66, w * 0.34];
    forget();
    this.paint();
  }

  /** Toys stay inside: at 0 and at 100 they touch the edge with the nose and are still whole. */
  private get inset(): number { return RIM + this.box.lane * 0.36; }
  x(lane: number): number { return this.box.x + (lane + 0.5) * this.box.lane; }
  y(p: number): number { const b = this.box, i = this.inset; return b.bottom - i - (p / 100) * (b.bottom - b.top - 2 * i); }
  /** The other way round: which place in the lane lies there. */
  placeAt(y: number): number { const b = this.box, i = this.inset; return ((b.bottom - i - y) / (b.bottom - b.top - 2 * i)) * 100; }
  laneAt(x: number, y: number): number | null {
    const b = this.box;
    if (y < b.top - 10 || y > b.bottom + 10) return null;
    return Math.max(0, Math.min(LANES - 1, Math.floor((x - b.x) / b.lane)));
  }

  /** Water, rings of light, three lines between two lanes, an edge for each side. */
  paint(): void {
    const { box: b, w, h, dpr } = this;
    const f = this.f;
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    f.fillStyle = css('--water'); f.fillRect(0, 0, w, h);
    // The rings spread from both edges and meet in the middle, a layer of their own that hardly moves.
    const g = this.light.getContext('2d')!;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = css('--lane'); g.lineWidth = 13;
    for (const [x, y, n] of [[w * 0.18, b.bottom + 30, 13], [w * 0.86, b.top - 40, 13]] as const) for (let i = 1; i < n; i++) { g.beginPath(); g.arc(x, y, i * 30, 0, 7); g.stroke(); }
    this.line = css('--line'); this.deep = css('--deep');
  }
  private ropes(c: CanvasRenderingContext2D): void {
    const b = this.box;
    if (b.x > 8) { c.fillStyle = this.deep; c.fillRect(0, 0, b.x - 6, this.h); c.fillRect(b.x + b.w + 6, 0, this.w, this.h); }
    // Above and below the water it is calm and dark, there is something to read.
    c.fillStyle = this.deep; c.fillRect(0, 0, this.w, b.top); c.fillRect(0, b.bottom, this.w, this.h - b.bottom);
    c.fillStyle = this.line;
    for (let l = 1; l < LANES; l++) for (const d of [-6, 0, 6]) c.fillRect(b.x + l * b.lane + d - 1, b.top, 2, b.bottom - b.top);
  }
  /** What has to be reached: indigo up there, yellow down here, each lane with its number. */
  private edge(side: Side, lane: number, on: number): void {
    const { c, box: b } = this, ink = INK[side], y = side === 0 ? b.bottom - RIM : b.top;
    c.fillStyle = on > 0 ? '#ffffff' : ink.base;
    c.fillRect(b.x + lane * b.lane - (lane ? 0 : 6), y, b.lane + (lane && lane < LANES - 1 ? 0 : 6), RIM);
    c.fillStyle = side === 0 ? ink.dark : on > 0 ? ink.base : '#ffffff';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 18px ${FONT}`;
    c.fillText(String(lane + 1), this.x(lane), y + RIM / 2 + 1);
  }

  clear(): void {
    this.drops = []; this.rings = []; this.words = []; this.shots = []; this.waves = []; this.flash = [];
    this.poses.clear();
  }

  private pose(id: number, lane: number, p: number): Pose {
    let q = this.poses.get(id);
    if (!q) this.poses.set(id, q = { x: this.x(lane), hit: 0, born: this.time, p, side: 0 });
    return q;
  }

  /** A short word right where it happened. */
  word(x: number, y: number, text: string, side: Side, size = 20, seconds = 1.2, fly = false): void {
    const { c, box: b } = this;
    c.font = `800 ${size}px ${FONT}`;
    const half = c.measureText(text).width / 2 + 12;
    // Several at one place climb instead of covering each other.
    if (!fly) while (this.words.some((o) => Math.abs(o.x - x) < half + 20 && Math.abs(o.y - y) < size * 1.3)) y -= size * 1.5;
    this.words.push({ x: Math.max(b.x + half, Math.min(b.x + b.w - half, x)), y, text, t: this.time, end: this.time + seconds, side, size, fly });
  }
  at(id: number): { x: number; y: number } | null { const q = this.poses.get(id); return q ? { x: q.x, y: this.y(q.p) } : null; }

  /** Points at a toy without a word: three rings, as everything in the water. */
  ripple(x: number, y: number, r = 0.4, color = '#ffffff', seconds = 0.8, w = 5): void { for (const d of [0, 0.09, 0.18]) this.rings.push({ x, y, r: r * this.box.lane, t: this.time + d, end: this.time + d + seconds, color, w }); }

  /** Turns what happened into something to see. */
  react(ev: Event): void {
    const t = this.time, L = this.box.lane;
    if (ev.e === 'hit') {
      const a = this.poses.get(ev.from.id), b = this.poses.get(ev.to.id);
      if (b) b.hit = t;
      // One hit was enough: it bursts or is swallowed, and that has to be seen.
      if (b && PREY[ev.from.k]?.includes(ev.to.k)) { this.ripple(b.x, this.y(b.p), 0.5, INK[ev.to.s].second, 0.5, 9); this.spray(b.x, this.y(b.p), 14, INK[ev.to.s].second, 210); }
      if (UNITS[ev.from.k].range > 10 && a && b) this.shots.push({ from: a.p, to: b.p, x: a.x, x2: b.x, t, end: t + 0.22, zap: ev.from.k === 'rochen' });
      if (b) this.spray(b.x, this.y(b.p), ev.from.k === 'hai' ? 6 : 2, '#ffffff', ev.from.k === 'hai' ? 120 : 70);
    } else if (ev.e === 'pop') {
      const q = this.poses.get(ev.toy.id);
      if (!q) return;
      this.ripple(q.x, this.y(q.p), 0.36 * SCALE[ev.toy.k], '#ffffff', 0.34, 4);
      this.spray(q.x, this.y(q.p), ev.toy.k === 'enten' ? 3 : 8, INK[ev.toy.s].base, 150);
    } else if (ev.e === 'goal') {
      const s = ev.toy.s, x = this.poses.get(ev.toy.id)?.x ?? this.x(ev.toy.l), y = this.y(s === 0 ? 100 : 0);
      this.word(x, y + (s === 0 ? 30 : -30), `+${ev.pts}`, s, 30, 0.95, true);
      this.ripple(x, y, 0.3, INK[s].base, 0.5, 8);
      this.flash.push({ lane: ev.toy.l, side: s === 0 ? 1 : 0, t });
    } else if (ev.e === 'play') this.ripple(this.x(ev.l), this.y(ev.s === 0 ? 2 : 98), 0.24, '#ffffff', 0.45, 4);
    else if (ev.e === 'wave') this.waves.push({ lane: ev.l, side: ev.s, t });
    else if (ev.e === 'heal') { const q = this.poses.get(ev.to.id); if (q) this.rings.push({ x: q.x, y: this.y(q.p), r: 0.42 * L, t, end: t + 0.4, color: css('--puste'), w: 4 }); }
    else if (ev.e === 'jump') { const q = this.poses.get(ev.toy.id); if (q) this.ripple(q.x, this.y(q.p), 0.26, '#ffffff', 0.4, 4); }
    else if (ev.e === 'find') { this.word(this.x(ev.find.l), this.y(ev.find.p), ev.find.k === 'pumpe' ? '+3 Puste' : '+1', ev.s, ev.find.k === 'pumpe' ? 20 : 30, 1.1, ev.find.k !== 'pumpe'); this.ripple(this.x(ev.find.l), this.y(ev.find.p), 0.3, INK[ev.s].base, 0.6, 6); }
  }

  private spray(x: number, y: number, n: number, color: string, v: number): void {
    if (still.matches) return;
    for (let i = 0; i < n && this.drops.length < 120; i++) {
      const a = Math.random() * 6.3, q = v * (0.4 + Math.random() * 0.6);
      this.drops.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, r: 2.4 + Math.random() * 3, t: this.time, end: this.time + 0.3 + Math.random() * 0.25, color });
    }
  }

  private size(k: Kind): number { return this.box.lane * SCALE[k] * FIT * this.zoom; }

  /** Whoever meets lies side by side, mine on the left, theirs on the right. Nobody covers anybody more than he must. */
  private arrange(s: State, dt: number): void {
    const L = this.box.lane;
    for (const o of s.toys) {
      const q = this.poses.get(o.id);
      if (!q) continue;
      const own = this.size(o.k), room = Math.max(0, L / 2 - own * 0.48);
      let want = 0;
      const seat = this.seats.get(o.id);
      if (o.k === 'enten' || seat !== undefined) want = (seat ?? 0) + (o.k === 'enten' ? SPREAD[o.n % 4]! * L * this.zoom : 0);
      else for (const z of s.toys) {
        if (z.id === o.id || z.l !== o.l || z.k === 'luftmatratze' || o.k === 'luftmatratze') continue;
        const near = (own + this.size(z.k)) * 0.42, gap = Math.abs(this.y(o.p) - this.y(z.p));
        if (gap > near) continue;
        want = z.s !== o.s ? (o.s === 0 ? -1 : 1) * room : (o.id > z.id ? 1 : -1) * room * 0.8;
        if (z.s !== o.s) break;
      }
      if (!q.side) { q.side = 1; q.x = this.x(o.l) + (o.k === 'enten' || seat !== undefined ? want : 0); }
      q.x += (this.x(o.l) + want - q.x) * Math.min(1, dt * 7);
    }
  }

  /** `mix` = how far between the last two steps, `before` = places at the step before. */
  draw(s: State | null, dt: number, mix = 1, before?: Map<number, number>, ghost?: Ghost | null, lit?: number | null): void {
    const { c, box: b, dpr } = this;
    this.time += dt;
    const t = this.time;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    this.ropes(c);
    if (lit !== null && lit !== undefined) {
      c.fillStyle = ghost && !ghost.ok ? 'rgba(10,44,73,.3)' : 'rgba(255,255,255,.18)';
      c.fillRect(b.x + lit * b.lane + 7, b.top, b.lane - 14, b.bottom - b.top);
    }
    for (const w of this.waves) {
      const q = (t - w.t) / 0.75;
      if (q > 1) continue;
      const y = this.y(w.side === 0 ? q * 100 : 100 - q * 100);
      c.lineCap = 'round'; c.lineWidth = 9;
      for (const [i, d] of [0, 17, 34].entries()) {
        c.strokeStyle = i === 1 ? INK[w.side].second : INK[w.side].base; c.globalAlpha = 1 - q * q;
        c.beginPath();
        for (let j = 0; j <= 16; j++) { const x = b.x + w.lane * b.lane + 14 + (j / 16) * (b.lane - 28), yy = y + (w.side === 0 ? d : -d) + Math.sin(j * 0.78 + t * 6) * 6; if (j) c.lineTo(x, yy); else c.moveTo(x, yy); }
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    this.waves = this.waves.filter((w) => t - w.t < 0.75);
    if (s) for (const f of s.finds) this.find(f, s.t);

    if (s) {
      for (const o of s.toys) { const from = before?.get(o.id) ?? o.p; this.pose(o.id, o.l, 0).p = from + (o.p - from) * mix; }
      this.arrange(s, still.matches ? 1 : dt);
      const live = new Set<number>();
      const list = [...s.toys].sort((a, z) => Number(a.k !== 'luftmatratze') - Number(z.k !== 'luftmatratze') || z.p - a.p);
      for (const o of list) {
        live.add(o.id);
        const q = this.poses.get(o.id)!, u = UNITS[o.k];
        const full = Math.max(0, Math.min(1, o.hp / u.hp));
        const size = this.size(o.k);
        const rise = Math.min(1, (t - q.born) / 0.22);
        const hit = Math.max(0, 1 - (t - q.hit) / 0.16);
        const air = o.air > 0 ? Math.sin((o.air / 0.62) * Math.PI) : 0;
        const g = size * (0.35 + 0.65 * rise + 0.12 * Math.sin(rise * Math.PI)) * (1 + air * 0.3);
        const x = q.x + (o.stun > 0 ? Math.sin(t * 60) * 1.6 : 0), y = this.y(q.p) - air * 14;
        // Three arcs behind whoever swims, so the way he goes is seen without looking at him.
        if (u.speed && s.t > 0 && !still.matches && o.k !== 'enten') {
          c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineCap = 'butt';
          const back = o.s === 0 ? Math.PI / 2 : -Math.PI / 2, run = (t * 1.1 + o.id * 0.37) % 1;
          for (let i = 0; i < 3; i++) { c.globalAlpha = 0.34 * (1 - (i + run) / 3) * rise; c.beginPath(); c.arc(q.x, this.y(q.p), g * 0.44 + (i + run) * 7, back - 0.5, back + 0.5); c.stroke(); }
          c.globalAlpha = 1;
        }
        const px = this.size(o.k) * dpr * 1.06, look = o.s === 0 ? this.wear[o.k] : undefined;
        const img = sprite(o.k, o.s, px, look), W = img.width;
        c.save();
        c.translate(x, y);
        c.rotate(o.k === 'luftmatratze' ? Math.sin(t * 1.3 + o.id) * 0.02 : Math.sin(t * 3.1 + o.id * 1.7) * 0.06);
        c.scale(1 + hit * 0.14, 1 - hit * 0.14);
        // The air goes out from the nose down: what is left stays in full colour.
        if (full < 0.995) {
          const cut = 1 - full, sy = o.s === 0 ? cut * W : 0, sh = full * W;
          c.globalAlpha = 0.34; c.drawImage(img, -g / 2, -g / 2, g, g); c.globalAlpha = 1;
          if (sh > 1) c.drawImage(img, 0, sy, W, sh, -g / 2, -g / 2 + (sy / W) * g, g, (sh / W) * g);
        } else c.drawImage(img, -g / 2, -g / 2, g, g);
        if (hit > 0) { c.globalAlpha = hit * 0.6; c.drawImage(sprite(o.k, o.s, px, undefined, '#ffffff'), -g / 2, -g / 2, g, g); c.globalAlpha = 1; }
        c.restore();
        if (this.marks.has(o.id)) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.lineCap = 'butt'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, y, g * 0.5 + i * 4.5, 0, 7); c.stroke(); } }
        if (o.slow > 0) { c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.lineCap = 'butt'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, y, g * 0.5, t * 2 + i * 2.09, t * 2 + i * 2.09 + 1); c.stroke(); } }
      }
      for (const [id, q] of this.poses) if (!live.has(id) && t - q.born > 0.3) this.poses.delete(id);
    }
    // The edges lie on top, whoever gets there dives under.
    for (let l = 0; l < LANES; l++) for (const side of [0, 1] as const) {
      const got = this.flash.some((f) => f.lane === l && f.side === side && t - f.t < 0.3);
      // An opponent close to home with nobody in the way: the block that needs a tap lights up.
      const open = side === 0 && s && !s.over && s.t > 0 && s.toys.some((o) => o.s === 1 && o.l === l && o.p < 46) && !s.toys.some((o) => o.s === 0 && o.l === l && o.p < 46);
      this.edge(side, l, got || (open && (still.matches || Math.sin(t * 11) > 0)) ? 1 : 0);
    }
    this.flash = this.flash.filter((f) => t - f.t < 0.3);
    for (const q of this.shots) {
      const m = Math.min(1, (t - q.t) / (q.end - q.t)), y1 = this.y(q.from), y2 = this.y(q.to);
      c.strokeStyle = c.fillStyle = '#ffffff';
      if (q.zap) {
        c.lineWidth = 3.5; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(q.x, y1);
        for (let i = 1; i < 5; i++) c.lineTo(q.x + ((q.x2 - q.x) * i) / 5 + (i % 2 ? 9 : -9), y1 + ((y2 - y1) * i) / 5);
        c.lineTo(q.x2, y2); c.stroke();
      } else for (const d of [0, 0.14, 0.28]) { const k = Math.max(0, m - d); c.beginPath(); c.arc(q.x + (q.x2 - q.x) * k, y1 + (y2 - y1) * k, 5 - d * 9, 0, 7); c.fill(); }
    }
    this.shots = this.shots.filter((q) => t < q.end);
    for (const r of this.rings) { const q = (t - r.t) / (r.end - r.t); if (q > 1 || q < 0) continue; c.globalAlpha = 1 - q; c.strokeStyle = r.color; c.lineWidth = r.w * (1 - q) + 1; c.beginPath(); c.arc(r.x, r.y, r.r * (0.6 + q * 1.1), 0, 7); c.stroke(); }
    c.globalAlpha = 1;
    this.rings = this.rings.filter((r) => t < r.end);
    for (const o of this.drops) { const q = (t - o.t) / (o.end - o.t); if (q > 1) continue; c.fillStyle = o.color; c.beginPath(); c.arc(o.x + o.vx * (t - o.t), o.y + o.vy * (t - o.t), o.r * (1 - q), 0, 7); c.fill(); }
    this.drops = this.drops.filter((o) => t < o.end);
    if (ghost && lit !== null && lit !== undefined) {
      const g = this.size(ghost.k);
      c.globalAlpha = ghost.ok ? 0.85 : 0.4;
      c.drawImage(sprite(ghost.k, 0, g * dpr * 1.06, this.wear[ghost.k]), this.x(lit) - g / 2, this.y(ghost.k === 'luftmatratze' ? 24 : 4) - g / 2, g, g);
      c.globalAlpha = 1;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const o of this.words) {
      const q = (t - o.t) / (o.end - o.t);
      if (q > 1) continue;
      const go = o.fly && !still.matches ? Math.max(0, (q - 0.45) / 0.55) ** 2 : 0;
      const x = o.x + (this.goal[o.side] - o.x) * go, y = o.y + (b.top - 26 - o.y) * go - (o.fly ? 0 : q * 14), size = o.size * (q < 0.1 ? 0.6 + q * 4 : 1);
      c.globalAlpha = o.fly ? 1 : q > 0.75 ? (1 - q) / 0.25 : 1;
      c.font = `800 ${size}px ${FONT}`;
      const wide = c.measureText(o.text).width + size * 0.9;
      c.fillStyle = o.side === 0 ? INK[0].base : INK[1].base; c.beginPath(); c.roundRect(x - wide / 2, y - size * 0.72, wide, size * 1.44, size); c.fill();
      c.fillStyle = o.side === 0 ? INK[0].dark : '#ffffff'; c.fillText(o.text, x, y + 1);
    }
    c.globalAlpha = 1;
    this.words = this.words.filter((o) => t < o.end);
  }

  private find(f: Find, at: number): void {
    if (at < f.t || at > f.end) return;
    const { c, box: b } = this;
    const come = Math.min(1, (at - f.t) / (f.ready - f.t)), x = this.x(f.l), y = this.y(f.p);
    const leave = f.end - at < 2 ? 0.45 + 0.4 * Math.sin(at * 12) : 1;
    c.save();
    if (f.k === 'strudel') {
      c.beginPath(); c.rect(b.x + f.l * b.lane + 8, b.top, b.lane - 16, b.bottom - b.top); c.clip();
      c.globalAlpha = 0.6 * come * leave; c.strokeStyle = '#ffffff'; c.lineWidth = 4; c.lineCap = 'round';
      for (const yy of [this.y(22), y, this.y(78)]) for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(x, yy, 9 + i * 10, this.time * 2.4 + i * 1.8, this.time * 2.4 + i * 1.8 + 3.8); c.stroke(); }
    } else {
      // Before it can be taken it is pale, with a ring that closes.
      c.globalAlpha = (come < 1 ? 0.6 : 1) * leave;
      c.translate(x, y + Math.sin(this.time * 2.6) * 3);
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 25, 0, 7); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 31, -1.57, -1.57 + come * 6.28); c.stroke();
      c.scale(0.4, 0.4);
      drawFind(c, f.k);
    }
    c.restore();
  }
}

/** Lies on a white disc, so it belongs to nobody yet. */
export function drawFind(c: CanvasRenderingContext2D, k: Find['k']): void {
  c.lineCap = 'round';
  if (k === 'pumpe') {
    c.strokeStyle = '#0a2c49'; c.lineWidth = 7; c.stroke(new Path2D('M0 -22 V-40 M-18 -42 H18 M-22 42 H22'));
    c.fillStyle = '#127fba'; c.beginPath(); c.roundRect(-14, -22, 28, 58, 6); c.fill();
    c.strokeStyle = '#c8f4f2'; c.lineWidth = 4; c.stroke(new Path2D('M-7 -10 H7 M-7 2 H7 M-7 14 H7'));
  } else {
    const d = sprite('enten', 0, 220);
    c.drawImage(d, -50, -50, 100, 100);
  }
}
