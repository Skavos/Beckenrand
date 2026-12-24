import { Pilot, type Move } from '../core/brain.ts';
import type { Rival } from '../core/director.ts';
import { boostOf, mindOf } from '../core/rating.ts';
import { Diary, FOLLOW, type Verdict } from '../core/review.ts';
import { rng, shuffle } from '../core/rng.ts';
import { ShadowPilot, Watcher } from '../core/shadow.ts';
import { ENDSPURT, FINDS, HAND, LENGTH, MAX_PUSTE, OVERTIME, TICK, canPlay, clone, play, start, step, type Event, type FindKind, type State } from '../core/sim.ts';
import { PREY, UNITS, type Kind } from '../core/units.ts';
import { ICON, face } from './art.ts';
import { digits, go, title } from './bits.ts';
import { h, still, svg } from './dom.ts';
import { setMood } from './music.ts';
import type { Pool } from './pool.ts';
import { buzz, sound, wake } from './sound.ts';
import { onCard, picture } from './toys.ts';

export interface DuelEnd { state: State; watcher: Watcher; diary: Diary; quit: boolean }
interface Opts {
  rival: Rival; team: Kind[]; wear: Partial<Record<Kind, string>>;
  /** Practice: from this moment on, against the same opponent, for as long as the look back followed it. */
  practice?: Verdict;
  coach: boolean;
  /** How often each strong pair was used. After a few times the hint for it stays away. */
  taught: Record<string, number>;
  done: (end: DuelEnd) => void;
}
/** After so many times a pair counts as known. */
const KNOWN = 3;

/** One duel on screen: clock, input, computer player, everything around the pool. */
export class Duel {
  readonly el: HTMLElement;
  private readonly s: State;
  private readonly pilot: Pilot | ShadowPilot;
  private readonly watcher = new Watcher(0);
  private readonly diary = new Diary();
  private readonly before = new Map<number, number>();
  private readonly pool: Pool;
  private readonly o: Opts;
  private readonly from: number;
  private readonly until: number;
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
  private coach: number;
  private signTimer = 0;
  private beat = 0;
  private readonly score: [HTMLElement, HTMLElement];
  private readonly clock = h('b', {});
  private readonly ring: SVGCircleElement;
  private readonly foePuste = h('div', { class: 'puste foe', role: 'img' });
  private readonly bubbles: HTMLElement[] = [];
  private readonly count = h('b', { class: 'count' });
  private readonly next = h('span', { class: 'next' });
  private readonly sign = h('div', { class: 'note sign', role: 'status' });
  private readonly big = h('div', { class: 'late', 'aria-hidden': 'true' });
  private readonly hand = h('div', { class: 'hand' });
  private readonly pauseBox = h('div', { class: 'veil', hidden: true });

  constructor(pool: Pool, o: Opts) {
    this.pool = pool;
    this.o = o;
    const r = rng(o.rival.seed);
    this.s = o.practice ? clone(o.practice.s) : start(shuffle(r, o.team), o.rival.team, boostOf(o.rival.level), o.rival.finds);
    this.from = this.s.t;
    this.until = o.practice ? Math.min(LENGTH, this.from + FOLLOW) : LENGTH;
    const pilot = o.rival.snap ? new ShadowPilot(1, o.rival.snap.w, r) : new Pilot(1, mindOf(o.rival.level, o.rival.style), r, o.practice ? 0.4 : o.coach ? 5 : 1.4);
    pilot.sleep(this.from);
    this.pilot = pilot;
    this.coach = o.coach ? 0 : 9;
    pool.clear();
    pool.wear = o.wear;
    const dial = svg('<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="28" fill="none" stroke="var(--field)" stroke-width="4"/><circle class="run" cx="32" cy="32" r="28" fill="none" stroke="var(--line)" stroke-width="4" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 32 32)"/></svg>');
    this.ring = dial.querySelector('.run')!;
    this.score = [h('b', { class: 'me' }, '0'), h('b', { class: 'foe' }, '0')];
    for (let i = 0; i < MAX_PUSTE; i++) { this.bubbles.push(h('i')); this.foePuste.append(h('i')); }
    this.el = h('div', { class: 'duel' },
      h('header', {},
        svg(face(o.rival.face), 'face'),
        h('div', { class: 'score' }, this.score[1], h('span', { class: 'clock' }, dial, this.clock), this.score[0]),
        h('button', { class: 'round', 'aria-label': 'Pause', onclick: () => this.pause(true) }, svg(ICON.pause)),
        this.foePuste, this.sign),
      this.big,
      h('div', { class: 'panel' },
        h('div', { class: 'puste' }, this.count, h('span', { class: 'bubbles', 'aria-hidden': 'true' }, this.bubbles), this.next),
        this.hand),
      this.pauseBox);
    for (let i = 0; i < HAND; i++) {
      const el = h('button', { class: 'card', onpointerdown: (e: Event_) => this.down(e as PointerEvent, i), onclick: (e: MouseEvent) => { if (e.detail === 0) this.choose(i); } });
      this.cards.push({ el, k: null, air: -1, full: false });
      this.hand.append(el);
    }
    this.el.addEventListener('pointermove', (e) => this.move(e));
    this.el.addEventListener('pointerup', (e) => this.up(e));
    this.el.addEventListener('pointercancel', () => { this.drag = null; this.hover = null; });
    this.el.addEventListener('pointerdown', (e) => this.tapPool(e));
    if (o.practice) { this.hold = 1.6; this.say(`Ab hier nochmal, ${Math.round(this.until - this.from)} Sekunden lang.`, 4); }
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
  private end(quit: boolean): void {
    if (this.over >= 1e8) return;
    this.over = 1e9;
    this.stop();
    this.pool.marks.clear();
    this.o.done({ state: this.s, watcher: this.watcher, diary: this.diary, quit });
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
    this.pauseBox.replaceChildren(h('div', {}, title('Pause', 56),
      go('Weiterspielen', () => this.pause(false)),
      h('button', { class: 'link', onclick: () => this.end(true) }, 'Ohne Wertung aufhören')));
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
      while (this.acc >= TICK && !this.s.over) { this.acc -= TICK; this.advance(); }
      this.think();
    }
    if (this.s.over && !this.over) this.close();
    if (this.over && (this.over -= dt) <= 0) return this.end(false);
    this.render(dt);
  };

  /** Says that it is over and why, before anything else happens. A ring in the colour of the winner opens the next page. */
  private close(): void {
    const { s } = this, me = s.score[0], foe = s.score[1];
    if (this.o.practice) { this.over = 0.9; return; }
    this.over = 2.1;
    const late = s.t > LENGTH + 0.2;
    const box = h('div', { class: `finish ${me > foe ? 'me' : foe > me ? 'foe' : 'tie'}`, role: 'status', onpointerdown: () => this.end(false) },
      h('i'), h('div', {}, title(late && me !== foe ? 'Punkt' : 'Zeit um', 74), h('p', {}, late && me !== foe ? 'Der nächste Punkt hat entschieden.' : 'Die 90 Sekunden sind um.')));
    if (late && me === foe) box.querySelector('p')!.textContent = 'Auch danach steht es gleich.';
    this.el.append(box);
  }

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
    this.diary.tick(s);
    this.see(ev);
    if (this.o.practice && s.t >= this.until) s.over = true;
  }

  /** Looking ahead gets a fixed slice of every frame, so it never makes one late. */
  private think(): void {
    if (this.s.over) return;
    const t0 = performance.now();
    this.watcher.tick(this.s, 1);
    for (let i = 0; i < 12; i++) {
      const m = this.pilot.tick(this.s, 1);
      if (m) {
        const ev: Event[] = [];
        const p = play(this.s, 1, m.slot, m.lane, ev);
        if (p) { this.diary.came(this.s); sound(p.k === 'welle' ? 'wave' : 'foe'); }
        this.see(ev);
        if (this.coach === 3) this.teach(4);
      }
      if (performance.now() - t0 > 2.2) break;
      this.watcher.tick(this.s, 1);
    }
  }

  private put(m: Move, ev: Event[]): void {
    this.watcher.played(m);
    this.diary.played(this.s, m);
    const k = this.s.cards[0][m.slot]!;
    for (const o of new Set(this.s.toys.filter((x) => x.s === 1 && x.l === m.lane && UNITS[k].holds.includes(x.k)).map((x) => x.k))) this.o.taught[`${k}-${o}`] = (this.o.taught[`${k}-${o}`] ?? 0) + 1;
    const p = play(this.s, 0, m.slot, m.lane, ev);
    if (!p) return;
    this.slot = null;
    sound(p.k === 'welle' ? 'wave' : 'play');
    buzz(12);
    if (this.coach < 2) this.teach(2);
  }

  /** With a card in hand, rings show whom it stops alone. Only until that pair was used a few times. */
  private hint(): void {
    const { marks } = this.pool, k = this.slot === null ? null : this.s.cards[0][this.slot];
    marks.clear();
    if (k) for (const o of this.s.toys) if (o.s === 1 && UNITS[k].holds.includes(o.k) && (this.o.taught[`${k}-${o.k}`] ?? 0) < KNOWN) marks.add(o.id);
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
    this.hover = this.pool.laneAt(e.clientX, Math.min(e.clientY - 24, this.pool.box.bottom));
    if (e.clientY > this.pool.box.bottom + 30) this.hover = null;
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
    if (this.slot === null || (e.target as HTMLElement).closest('button,.panel,.veil,.finish')) return;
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
      if (e.e === 'hit') sound(PREY[e.from.k]?.includes(e.to.k) ? 'burst' : e.from.k === 'hai' ? 'bite' : e.from.k === 'rochen' ? 'zap' : 'hit');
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
        if (e.name === 'verlaengerung' && !this.o.practice) { this.say('Gleichstand. Der nächste Punkt gewinnt.', 3); sound('whistle'); }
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
    this.hint();
    this.pool.draw(s, dt, Math.min(1, this.acc / TICK), this.before, k && lane !== null ? { k, lane, ok: canPlay(s, 0, slot!) } : null, lane);
    this.el.classList.toggle('aim', this.slot !== null);
    // The number nods when it changes.
    this.score.forEach((el, i) => { if (put(el, String(s.score[i as 0 | 1])) && s.score[i as 0 | 1]) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); } });
    const late = s.t >= LENGTH && (!s.over || s.t > LENGTH + 0.2), end = late ? LENGTH + OVERTIME : this.until, left = Math.max(0, Math.ceil(end - s.t - 1e-6)), whole = late ? OVERTIME : this.until - (this.o.practice ? this.from : 0);
    put(this.clock, String(left));
    this.ring.setAttribute('stroke-dasharray', `${Math.max(0, ((end - s.t) / whole) * 100).toFixed(1)} 100`);
    this.ring.setAttribute('stroke', s.t >= ENDSPURT ? 'var(--puste)' : 'var(--line)');
    // The last ten seconds stand in the water, so the end surprises nobody.
    if (left !== this.beat) {
      this.beat = left;
      if (left > 0 && left <= 10 && !s.over && this.hold <= 0) { this.big.replaceChildren(digits(left, 210)); if (left <= 5) sound('tick'); } else this.big.replaceChildren();
    }
    if (s.over) this.big.replaceChildren();
    const p = s.puste[0];
    put(this.count, String(Math.floor(p + 1e-6)));
    fill(this.bubbles, p);
    fill([...this.foePuste.children] as HTMLElement[], s.puste[1]);
    this.foePuste.setAttribute('aria-label', `Puste vom Gegner: ${Math.floor(s.puste[1])}`);
    this.cards.forEach((c, i) => {
      const kind = s.cards[0][i] ?? null;
      if (kind !== c.k) {
        c.k = kind;
        c.air = -1;
        c.el.replaceChildren();
        c.el.hidden = !kind;
        if (kind) {
          c.el.append(picture(kind, 0, onCard(UNITS[kind].cost), this.o.wear[kind]), h('span', { class: 'price' }, String(UNITS[kind].cost)), h('span', { class: 'name' }, UNITS[kind].name));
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
    if (this.next.dataset.k !== n) { this.next.dataset.k = n; this.next.replaceChildren(...(n ? ['dann', picture(n, 0, 32, this.o.wear[n])] : [])); }
  }
}
type Event_ = globalThis.Event;
function put(el: HTMLElement, text: string): boolean { if (el.textContent === text) return false; el.textContent = text; return true; }
/** Puste looks the same for both sides: discs that fill up. */
function fill(list: HTMLElement[], p: number): void {
  list.forEach((b, i) => {
    const v = Math.max(0, Math.min(1, p - i)).toFixed(i === Math.floor(p) && !still.matches ? 2 : 0);
    if (b.dataset.v !== v) { b.dataset.v = v; b.style.setProperty('--v', v); }
  });
}
