import { Pilot, type Move } from '../core/brain.ts';
import type { Rival } from '../core/director.ts';
import { Notebook, type Lesson } from '../core/lesson.ts';
import { boostOf, mindOf } from '../core/rating.ts';
import { rng, shuffle } from '../core/rng.ts';
import { ShadowPilot, Watcher } from '../core/shadow.ts';
import { ENDSPURT, FINDS, HAND, LENGTH, MAX_PUSTE, TICK, canPlay, clone, play, start, step, type Event, type FindKind, type State } from '../core/sim.ts';
import { UNITS, type Kind } from '../core/units.ts';
import { ICON, face } from './art.ts';
import { go } from './bits.ts';
import { h, svg } from './dom.ts';
import { setMood } from './music.ts';
import type { Pool } from './pool.ts';
import { buzz, sound, wake } from './sound.ts';
import { picture } from './toys.ts';

export interface DuelEnd { state: State; watcher: Watcher; book: Notebook; quit: boolean }
interface Opts {
  rival: Rival; team: Kind[]; wear: Partial<Record<Kind, string>>;
  /** Practice from one moment on: the other side sends nothing new. */
  practice?: Lesson;
  coach: boolean;
  /** Pairs already explained, counted up here. */
  taught: Record<string, number>;
  done: (end: DuelEnd) => void;
}

/** One duel on screen: clock, input, computer player, everything around the pool. */
export class Duel {
  readonly el: HTMLElement;
  private readonly s: State;
  private readonly pilot: Pilot | ShadowPilot | null;
  private readonly watcher = new Watcher(0);
  private readonly book = new Notebook();
  private readonly before = new Map<number, number>();
  private readonly pool: Pool;
  private readonly o: Opts;
  private cards: { el: HTMLButtonElement; k: Kind | null; air: number; full: boolean }[] = [];
  private raf = 0;
  private last = 0;
  private acc = 0;
  private paused = false;
  private hold = 0.7;
  private over = 0;
  private slot: number | null = null;
  private hover: number | null = null;
  private drag: { id: number; slot: number; x: number; y: number; moved: boolean; el: HTMLElement; had: boolean } | null = null;
  /** Wanted a moment too early: goes in as soon as the puste is there. */
  private wish: { slot: number; k: Kind; lane: number } | null = null;
  private seen = new Set<FindKind>();
  private told = -9;
  private coach: number;
  private signTimer = 0;
  private readonly scoreMe = h('b', { class: 'me' }, '0');
  private readonly scoreFoe = h('b', { class: 'foe' }, '0');
  private readonly clock = h('span', { class: 'clock' });
  private readonly bubbles: HTMLElement[] = [];
  private readonly count = h('b', { class: 'count' });
  private readonly next = h('span', { class: 'next' });
  private readonly sign = h('div', { class: 'note sign', role: 'status' });
  private readonly hand = h('div', { class: 'hand' });
  private readonly pauseBox = h('div', { class: 'veil', hidden: true });

  constructor(pool: Pool, o: Opts) {
    this.pool = pool;
    this.o = o;
    const r = rng(o.rival.seed);
    this.s = o.practice ? clone(o.practice.s) : start(shuffle(r, o.team), o.rival.team, boostOf(o.rival.level), o.rival.finds);
    if (o.practice) this.s.finds = [];
    this.pilot = o.practice ? null : o.rival.snap ? new ShadowPilot(1, o.rival.snap.w, r) : new Pilot(1, mindOf(o.rival.level, o.rival.style), r, o.coach ? 5 : 1.4);
    this.coach = o.coach ? 0 : 9;
    pool.clear();
    pool.wear = o.wear;
    for (let i = 0; i < MAX_PUSTE; i++) this.bubbles.push(h('i'));
    this.el = h('div', { class: 'duel' },
      h('header', { class: 'board' },
        svg(face(o.rival.face), 'face'),
        h('div', { class: 'score', 'aria-label': 'Punkte' }, this.scoreFoe, this.clock, this.scoreMe),
        h('button', { class: 'round', 'aria-label': 'Pause', onclick: () => this.pause(true) }, svg(ICON.pause))),
      this.sign,
      h('div', { class: 'panel' },
        h('div', { class: 'puste' }, this.count, h('span', { class: 'bubbles', 'aria-hidden': 'true' }, this.bubbles), this.next),
        this.hand),
      this.pauseBox);
    for (let i = 0; i < HAND; i++) {
      const el = h('button', { class: 'towel', onpointerdown: (e: Event_) => this.down(e as PointerEvent, i), onclick: (e: MouseEvent) => { if (e.detail === 0) this.choose(i); } });
      this.cards.push({ el, k: null, air: -1, full: false });
      this.hand.append(el);
    }
    this.el.addEventListener('pointermove', (e) => this.move(e));
    this.el.addEventListener('pointerup', (e) => this.up(e));
    this.el.addEventListener('pointercancel', () => { this.drag = null; this.hover = null; });
    this.el.addEventListener('pointerdown', (e) => this.tapPool(e));
    if (o.practice) { this.hold = 1; this.say(`Ab hier nochmal: ${UNITS[o.practice.k].name} auf Bahn ${o.practice.lane + 1}.`, 4); }
  }

  begin(): void {
    addEventListener('keydown', this.key);
    document.addEventListener('visibilitychange', this.hide);
    this.last = performance.now();
    this.render(0);
    if (!this.o.practice) sound('whistle');
    this.raf = requestAnimationFrame(this.frame);
  }
  private stop(): void {
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this.key);
    document.removeEventListener('visibilitychange', this.hide);
  }
  private readonly hide = (): void => { if (document.hidden) this.pause(true); };
  private readonly key = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || e.key === 'p') return this.pause(!this.paused);
    const slot = '1234'.indexOf(e.key), lane = 'asd'.indexOf(e.key.toLowerCase());
    if (slot >= 0) this.choose(slot);
    if (lane >= 0 && this.slot !== null) this.send(this.slot, lane);
  };

  pause(on: boolean): void {
    if (this.over || on === this.paused) return;
    this.paused = on;
    this.pauseBox.hidden = !on;
    if (!on) { this.hold = 0.8; this.last = performance.now(); return; }
    this.pauseBox.replaceChildren(h('div', { class: 'sign' },
      h('h2', {}, 'Pause'),
      go('Weiterspielen', () => this.pause(false)),
      h('button', { class: 'link', onclick: () => { this.stop(); this.o.done({ state: this.s, watcher: this.watcher, book: this.book, quit: true }); } }, 'Ohne Wertung aufhören')));
  }
  get running(): boolean { return !this.paused && !this.over; }

  private readonly frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    if (this.paused) return;
    if (this.signTimer > 0 && (this.signTimer -= dt) <= 0) this.sign.classList.remove('on');
    const wait = this.coach < 2;
    if (this.hold > 0) this.hold -= dt;
    else if (!wait && !this.s.over) {
      this.acc += dt;
      while (this.acc >= TICK) { this.acc -= TICK; this.advance(); }
      this.think();
    }
    if (this.s.over && !this.over) { this.over = 1.3; }
    if (this.over && (this.over -= dt) <= 0) {
      this.over = 1e9;
      this.stop();
      return this.o.done({ state: this.s, watcher: this.watcher, book: this.book, quit: false });
    }
    this.render(dt);
  };

  private advance(): void {
    const { s, before } = this;
    before.clear();
    for (const o of s.toys) before.set(o.id, o.p);
    const ev: Event[] = [];
    step(s, TICK, ev);
    if (this.wish) {
      const w = this.wish;
      if (s.cards[0][w.slot] !== w.k) this.wish = null;
      else if (canPlay(s, 0, w.slot)) { this.wish = null; this.put({ slot: w.slot, lane: w.lane }, ev); }
    }
    this.see(ev);
    if (this.o.practice && !s.over) {
      const p = s.plays.find((x) => x.id === this.o.practice!.play);
      if (!p || p.live <= 0 || p.got > 0) s.over = true;
    }
  }

  /** Looking ahead gets a fixed slice of every frame, so it never makes one late. */
  private think(): void {
    if (!this.pilot || this.s.over) return;
    const t0 = performance.now();
    this.watcher.tick(this.s, 1);
    for (let i = 0; i < 12; i++) {
      const m = this.pilot.tick(this.s, 1);
      if (m) {
        const ev: Event[] = [];
        const p = play(this.s, 1, m.slot, m.lane, ev);
        if (p) { this.book.note(this.s, p); sound(p.k === 'welle' ? 'wave' : 'foe'); }
        this.see(ev);
        if (this.coach === 3) this.teach(4);
      }
      if (performance.now() - t0 > 2.2) break;
      this.watcher.tick(this.s, 1);
    }
  }

  private put(m: Move, ev: Event[]): void {
    this.watcher.played(m);
    const p = play(this.s, 0, m.slot, m.lane, ev);
    if (!p) return;
    this.slot = null;
    sound(p.k === 'welle' ? 'wave' : 'play');
    buzz(12);
    this.explain(p.k, m.lane);
    if (this.coach < 2) this.teach(2);
  }

  /** Why this was a good or a bad idea, at once. Each pair once, and never one right after the other. */
  private explain(k: Kind, lane: number): void {
    const near = this.s.toys.filter((o) => o.s === 1 && o.l === lane && o.p < 88 && UNITS[o.k].pts > 0).sort((a, b) => a.p - b.p)[0];
    if (!near || this.s.t - this.told < 6) return;
    const holds = UNITS[k].holds.includes(near.k), fails = UNITS[k].holds.length > 2 && UNITS[k].fails.includes(near.k);
    const key = `${k}-${near.k}`;
    if ((!holds && !fails) || this.o.taught[key]) return;
    this.o.taught[key] = 1;
    this.told = this.s.t;
    this.pool.word(this.pool.x(lane), this.pool.y(20), `${holds ? 'stark' : 'schwach'} gegen ${UNITS[near.k].name}`, 0, 17, 1.6);
  }

  private send(slot: number, lane: number): void {
    const k = this.s.cards[0][slot];
    if (!k || this.s.over) return;
    this.wish = null;
    if (canPlay(this.s, 0, slot)) {
      const ev: Event[] = [];
      this.put({ slot, lane }, ev);
      this.see(ev);
    } else if (UNITS[k].cost - this.s.puste[0] <= 1.2) { this.wish = { slot, k, lane }; this.slot = null; sound('tap'); }
    else this.refuse(slot);
  }
  private refuse(slot: number): void {
    sound('no');
    buzz([8, 40, 8]);
    const el = this.cards[slot]!.el;
    el.classList.remove('no');
    void el.offsetWidth;
    el.classList.add('no');
  }
  private choose(i: number): void {
    if (this.s.over || this.paused) return;
    this.slot = this.slot === i ? null : i;
    sound('tap');
    if (this.coach === 0 && this.slot !== null) this.teach(1);
  }

  private down(e: PointerEvent, slot: number): void {
    wake();
    e.preventDefault();
    e.stopPropagation();
    const had = this.slot === slot;
    if (!had) this.choose(slot);
    this.drag = { id: e.pointerId, slot, x: e.clientX, y: e.clientY, moved: false, el: e.currentTarget as HTMLElement, had };
    this.el.setPointerCapture(e.pointerId);
  }
  private move(e: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14) return;
    d.moved = true;
    // The finger hides what is under it, so the toy goes a little above.
    this.hover = this.pool.laneAt(e.clientX, Math.min(e.clientY - 24, this.pool.box.bottom + 20));
    if (e.clientY > this.pool.box.bottom + 50) this.hover = null;
  }
  private up(e: PointerEvent): void {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    this.drag = null;
    if (d.moved) { if (this.hover !== null) this.send(d.slot, this.hover); else this.slot = null; } else if (d.had) this.choose(d.slot);
    this.hover = null;
  }
  private tapPool(e: PointerEvent): void {
    wake();
    if (this.slot === null || (e.target as HTMLElement).closest('button,.panel,.veil')) return;
    const lane = this.pool.laneAt(e.clientX, e.clientY);
    if (lane !== null) { e.preventDefault(); this.send(this.slot, lane); }
  }

  private say(text: string, seconds: number, place: 'sign' | 'mid' | 'down' = 'sign'): void {
    this.sign.textContent = text;
    this.sign.className = `note on ${place}`;
    this.signTimer = seconds;
  }
  /** First duel ever: one short sentence at the moment it matters. */
  private teach(n: number): void {
    this.coach = n;
    if (n === 0) this.say('Tippe unten auf ein Tier.', 1e9, 'down');
    if (n === 1) this.say('Jetzt tippe auf eine der drei Bahnen.', 1e9, 'mid');
    if (n === 2) { this.say('Jedes Tier kostet Puste. Sie kommt von selbst nach.', 5, 'down'); this.coach = 3; }
    // The water stands still while there is something to read.
    if (n === 4) { this.hold = 3.4; this.say('Da kommt ein Tier vom Gegner. Stell ihm auf seiner Bahn etwas in den Weg.', 6, 'mid'); this.coach = 5; }
    if (n === 6) { this.hold = 3.4; this.say('Punkte gibt es am anderen Beckenrand. Wer nach 90 Sekunden mehr hat, gewinnt.', 4.4, 'mid'); this.coach = 9; }
  }

  private see(ev: Event[]): void {
    for (const e of ev) {
      this.pool.react(e);
      if (e.e === 'hit') sound(e.from.k === 'hai' ? 'bite' : e.from.k === 'rochen' ? 'zap' : 'hit');
      else if (e.e === 'pop') {
        sound('pop');
        // Said only when really nothing of it came through.
        const p = e.toy.s === 1 && UNITS[e.toy.k].pts > 0 ? this.s.plays.find((x) => x.id === e.toy.play) : null;
        const at = p && p.live <= 0 && p.got === 0 ? this.pool.at(e.toy.id) : null;
        if (at) { this.pool.word(at.x, at.y, 'Aufgehalten', 0, 17, 0.9); sound('held'); }
      }
      else if (e.e === 'goal') { sound(e.toy.s === 0 ? 'goal' : 'conceded'); buzz(e.toy.s === 0 ? 20 : [30, 40, 30]); if (this.coach === 5 || this.coach === 3) this.teach(6); }
      else if (e.e === 'find') sound('find');
      else if (e.e === 'phase') {
        if (e.name === 'endspurt') { this.say('Endspurt: Puste kommt doppelt so schnell.', 2.6); setMood('spurt'); sound('whistle'); }
        if (e.name === 'verlaengerung') { this.say('Verlängerung: Der nächste Punkt gewinnt.', 3); sound('whistle'); }
        if (e.name === 'ende' && !this.o.practice) { sound('whistle'); buzz(60); }
      }
    }
    for (const f of this.s.finds) if (this.s.t >= f.t && this.s.t < f.ready && !this.seen.has(f.k) && this.coach === 9) { this.seen.add(f.k); this.say(`${FINDS[f.k].name}: ${FINDS[f.k].note}`, 3.6); }
  }

  private render(dt: number): void {
    const { s } = this;
    if (this.coach === 0 && !this.sign.classList.contains('on')) this.teach(0);
    const lane = this.hover ?? this.wish?.lane ?? null;
    const slot = this.drag?.moved ? this.drag.slot : this.wish?.slot ?? null;
    const k = slot === null ? null : s.cards[0][slot] ?? null;
    this.pool.draw(s, dt, Math.min(1, this.acc / TICK), this.before, k && lane !== null ? { k, lane, ok: canPlay(s, 0, slot!) } : null, lane);
    this.el.classList.toggle('aim', this.slot !== null);
    // The board nods when a number on it changes.
    for (const [el, n] of [[this.scoreMe, s.score[0]], [this.scoreFoe, s.score[1]]] as const) if (put(el, String(n)) && n) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    const left = s.t >= LENGTH ? 0 : Math.ceil(LENGTH - s.t);
    put(this.clock, this.o.practice ? '' : s.t >= LENGTH && !s.over ? '+' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
    this.clock.classList.toggle('late', s.t >= ENDSPURT);
    const p = s.puste[0];
    put(this.count, String(Math.floor(p + 1e-6)));
    this.bubbles.forEach((b, i) => {
      const v = Math.max(0, Math.min(1, p - i)).toFixed(i === Math.floor(p) ? 2 : 0);
      if (b.dataset.v !== v) { b.dataset.v = v; b.style.setProperty('--v', v); b.classList.toggle('full', v === '1'); }
    });
    this.cards.forEach((c, i) => {
      const kind = s.cards[0][i] ?? null;
      if (kind !== c.k) {
        c.k = kind;
        c.air = -1;
        c.el.replaceChildren();
        c.el.hidden = !kind;
        if (kind) {
          c.el.append(picture(kind, 0, 70, this.o.wear[kind]), h('span', { class: 'price' }, String(UNITS[kind].cost)), h('span', { class: 'name' }, UNITS[kind].name));
          c.el.setAttribute('aria-label', `${UNITS[kind].name}, ${UNITS[kind].cost} Puste`);
          c.el.classList.remove('deal'); void c.el.offsetWidth; c.el.classList.add('deal');
        }
      }
      if (!kind) return;
      const air = Math.min(1, p / UNITS[kind].cost);
      if (Math.abs(air - c.air) > 0.03 || (air === 1) !== c.full) { c.air = air; c.full = air === 1; c.el.style.setProperty('--air', air.toFixed(2)); c.el.classList.toggle('full', c.full); }
      c.el.classList.toggle('picked', this.slot === i || this.wish?.slot === i);
    });
    const n = s.cards[0][HAND] ?? '';
    if (this.next.dataset.k !== n) { this.next.dataset.k = n; this.next.replaceChildren(...(n ? ['dann', picture(n, 0, 30, this.o.wear[n])] : [])); }
  }
}
type Event_ = globalThis.Event;
function put(el: HTMLElement, text: string): boolean { if (el.textContent === text) return false; el.textContent = text; return true; }
