import { boostOf } from '../core/rating.ts';
import { examRival, finish, nextRival, pastSelf, rematch, shadowRival, teamWith, type Exam, type Rival } from '../core/director.ts';
import { lesson } from '../core/lesson.ts';
import { rng, type Rng } from '../core/rng.ts';
import { KEY, dayOf, fresh, read, type Ease, type Save } from '../core/save.ts';
import { result as verdict, start, type State } from '../core/sim.ts';
import { waves } from '../core/skills.ts';
import { UNITS, type Kind } from '../core/units.ts';
import { ICON, face } from './art.ts';
import { go, letters } from './bits.ts';
import { cloudButton } from './cloud.ts';
import { h, svg } from './dom.ts';
import { Duel, type DuelEnd } from './duel.ts';
import { badges, progress, settings, studies, team } from './pages.ts';
import { setMood } from './music.ts';
import { Pool } from './pool.ts';
import { result, type Told } from './result.ts';
import { list } from './words.ts';
import { setSound, sleep, wake } from './sound.ts';

type Name = 'start' | 'team' | 'abzeichen' | 'fortschritt' | 'einstellungen' | 'studien' | 'duell' | 'ergebnis';

/** Holds the saved game, the next opponent and whatever is on screen. */
export class App {
  save: Save;
  private rival: Rival | null = null;
  private readonly r: Rng = rng(Math.floor(Math.random() * 2 ** 31));
  private readonly pool: Pool;
  private readonly host = h('div');
  private duel: Duel | null = null;
  private now: Name = 'start';
  private raf = 0;
  /** Set when a new version waits. Taken on the start page only, never while playing. */
  update: (() => void) | null = null;
  private broken = false;
  private touched = false;

  constructor(root: HTMLElement) {
    let text: string | null = null;
    try { text = localStorage.getItem(KEY); } catch { this.broken = true; }
    this.save = read(text) ?? fresh();
    setSound(this.save.sound, this.save.buzz, this.save.music);
    const floor = h('canvas'), water = h('div', { class: 'water' }), ropes = h('canvas'), top = h('canvas', { class: 'top' });
    this.pool = new Pool(floor, water, ropes, top);
    root.append(h('div', { class: 'pool', 'aria-hidden': 'true' }, floor, water, ropes, top), this.host);
    addEventListener('resize', () => this.fit());
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => this.fit());
    addEventListener('popstate', () => this.back());
    document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(); else if (this.touched) wake(); });
    addEventListener('pointerdown', () => { this.touched = true; wake(); }, { capture: true });
  }

  store(next: Save): void {
    this.save = next;
    try { localStorage.setItem(KEY, JSON.stringify(next)); this.broken = false; } catch { this.broken = true; }
    setSound(next.sound, next.buzz, next.music);
  }
  get full(): boolean { return this.broken; }

  /** The address stays, only the back gesture gets something to go back from. */
  private show(name: Name, el: HTMLElement): void {
    cancelAnimationFrame(this.raf);
    const deeper = this.now === 'start' && name !== 'start';
    const home = this.now !== 'start' && name === 'start';
    // Deeper comes in from the right, back from the left, the same page again just changes.
    el.classList.add(...(name === this.now ? [] : home || (this.now === 'studien' && name === 'einstellungen') ? ['back'] : name === 'duell' ? [] : ['deeper']));
    this.now = name;
    document.body.dataset.page = name === 'start' || name === 'duell' ? 'pool' : 'page';
    this.host.replaceChildren(el);
    setMood(name === 'duell' ? 'duel' : 'start');
    scrollTo(0, 0);
    if (deeper) history.pushState({ deep: true }, '');
    else if (home && (history.state as { deep?: boolean } | null)?.deep) history.back();
  }
  private back(): void {
    if (this.now === 'start') return;
    if (this.duel) {
      // The back gesture pauses. A second one leaves.
      history.pushState({ deep: true }, '');
      if (this.duel.running) this.duel.pause(true);
      return;
    }
    // One step back, not all the way.
    if (this.now === 'studien') { history.pushState({ deep: true }, ''); this.settings(); return; }
    this.home();
  }

  private fit(): void {
    if (this.now !== 'start' && this.now !== 'duell') return;
    const top = this.host.querySelector('.duel .board, .ease'), bottom = this.host.querySelector('.duel .panel, .home nav');
    if (!top || !bottom) return;
    const H = innerHeight;
    this.pool.layout(innerWidth, H, top.getBoundingClientRect().bottom + 6, H - bottom.getBoundingClientRect().top + 4);
  }

  // ---------- Start ----------
  home(): void {
    if (this.update) { this.update(); this.update = null; }
    const s = this.save;
    const v = this.rival ??= nextRival(s, this.r);
    const { team: mine, out } = teamWith(s, v.fresh);
    const boost = Math.round((boostOf(v.level) - 1) * 100);
    const tip = h('div', { class: 'board tip', hidden: true, role: 'status' });
    const sign = h('div', { class: 'board rival' },
      svg(face(v.face), 'face'),
      letters('h1', v.name),
      h('p', {}, v.plays, h('br'), h('span', { class: 'soft' }, `Stärke ${Math.round(v.rating / 5) * 5}, du ${s.rating.sd > 100 ? 'etwa ' : ''}${Math.round(s.rating.r / 5) * 5}`)),
      boost ? h('p', { class: 'new' }, `Hat ${Math.abs(boost)} % ${boost > 0 ? 'mehr' : 'weniger'} Puste als du.`) : null,
      v.fresh ? h('p', { class: 'new' }, `Neu${out ? ` statt ${UNITS[out].name}` : ''}: ${UNITS[v.fresh].name}. ${UNITS[v.fresh].note}`) : null);
    const ease = h('div', { class: 'ease', role: 'radiogroup', 'aria-label': 'Wie schwer' }, (['locker', 'normal', 'fordernd'] as Ease[]).map((e) => h('button', {
      role: 'radio', 'aria-checked': String(s.ease === e),
      onclick: () => { if (s.ease === e) return; this.store({ ...s, ease: e }); this.rival = nextRival(this.save, this.r, v.fresh ? undefined : v.face); this.home(); },
    }, e[0]!.toUpperCase() + e.slice(1))));
    const link = (name: string, icon: string, to: () => void): HTMLElement => h('button', { class: 'picto', onclick: to }, svg(icon), name);
    const el = h('main', { class: 'home' },
      h('div', { class: 'head' }, letters('h1', 'Beckenrand', 'logo', 3), cloudButton(() => this.settings()), h('button', { class: 'round', 'aria-label': 'Einstellungen', onclick: () => this.settings() }, svg(ICON.gear))),
      // How hard it is belongs to the opponent and is rarely changed, so it sits up there. What is tapped all the time lies under the thumb.
      sign, ease, h('div', { class: 'gap' }),
      h('div', { class: 'float' }, go('Duell starten', () => this.play(v, mine), 'bob')),
      h('nav', {}, link('Team', ICON.menu, () => this.team()), link('Abzeichen', ICON.patch, () => this.badges()), link('Fortschritt', ICON.level, () => this.progress())),
      tip);
    this.show('start', el);
    this.fit();
    this.scene(el, v, mine, tip);
  }

  /** Both teams float in their half. A tap tells what a toy can do. */
  private scene(el: HTMLElement, v: Rival, mine: Kind[], tip: HTMLElement): void {
    const { pool } = this;
    const b = pool.box;
    const free = b.bottom - b.top - 104;
    const row = free / 4;
    pool.clear();
    pool.wear = this.save.wear;
    pool.zoom = Math.min(1, (row * 1.02) / (b.lane * 0.92));
    const s: State = start([], []);
    const spots: { k: Kind; x: number; y: number; mine: boolean }[] = [];
    ([v.team, mine] as const).forEach((list, who) => {
      const rows = Math.ceil(list.length / 3);
      list.forEach((k, i) => {
        const r = Math.floor(i / 3), lane = list.length === 4 && i === 3 ? 1 : i % 3;
        const y = b.top + 12 + row * ((who ? 2 : 0) + r + (rows === 1 ? 1 : 0.5));
        const p = ((b.bottom - y) / (b.bottom - b.top)) * 100;
        spots.push({ k, x: pool.x(lane), y, mine: who === 1 });
        const n = k === 'enten' ? 4 : 1;
        for (let j = 0; j < n; j++) s.toys.push({ id: s.next++, k, s: who === 1 ? 0 : 1, l: lane, p: p + (n > 1 ? (1.5 - j) * 3.1 * pool.zoom : 0), hp: UNITS[k].hp || 1, cd: 0, slow: 0, stun: 0, push: 0, jump: 0, air: 0, life: 9, play: 0, n: j });
      });
    });
    el.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const hit = spots.map((q) => ({ q, d: Math.hypot(e.clientX - q.x, e.clientY - q.y) })).sort((a, z) => a.d - z.d)[0];
      if (!tip.hidden || !hit || hit.d > b.lane * 0.6) { tip.hidden = true; return; }
      const u = UNITS[hit.q.k];
      const anti = this.save.team.filter((k) => UNITS[k].holds.includes(hit.q.k));
      tip.replaceChildren(letters('h2', u.name), h('p', {}, u.note), hit.q.mine || !anti.length ? '' : h('p', { class: 'new' }, `In deinem Team stark dagegen: ${list(anti)}.`));
      tip.hidden = false;
    });
    let last = 0;
    // Ripples around the new toy: the slip says its name, they say which one it is.
    const fresh = v.fresh ? spots.filter((q) => q.k === v.fresh) : [];
    let calls = 0, first = 0;
    const loop = (t: number): void => {
      this.raf = requestAnimationFrame(loop);
      first ||= t;
      if (calls < 3 && t - first > 500 + calls * 1100) { calls++; for (const q of fresh) pool.ripple(q.x, q.y); }
      // Thirty pictures a second are plenty for something that only bobs.
      if (t - last < 30 || document.hidden) return;
      pool.draw(s, last ? Math.min(0.1, (t - last) / 1000) : 0.4);
      last = t;
    };
    this.raf = requestAnimationFrame(loop);
  }

  // ---------- Duel ----------
  play(rival: Rival, mine: Kind[], again?: Told): void {
    this.pool.zoom = 1;
    const taught = { ...this.save.taught };
    const d = this.duel = new Duel(this.pool, {
      rival, taught, team: mine, wear: this.save.wear, coach: !this.save.seenHelp && rival.mode === 'duell' && !again,
      ...(again?.lesson ? { practice: again.lesson } : {}),
      done: (end) => { this.duel = null; if (again) this.replayed(end, again); else this.finish(rival, end, taught); },
    });
    this.show('duell', d.el);
    this.fit();
    d.begin();
  }
  private finish(rival: Rival, end: DuelEnd, taught: Save['taught']): void {
    if (end.quit) return rival.mode === 'pruefung' ? this.badges() : rival.mode === 'schatten' ? this.progress() : this.home();
    const s = end.state;
    const w = waves(s);
    const { save, change } = finish({ ...this.save, seenHelp: true, taught }, rival, { res: verdict(s), score: s.score, waves: w, samples: end.watcher.samples }, new Date(), this.r);
    this.store(save);
    if (rival.mode === 'duell') this.rival = nextRival(save, this.r, rival.face);
    this.told({ rival, change, score: s.score, res: verdict(s), waves: w, lesson: lesson(end.book.list, s), tried: null });
  }
  private replayed(end: DuelEnd, t: Told): void {
    if (!end.quit && t.lesson) {
      const p = end.state.plays.find((x) => x.id === t.lesson!.play);
      t.tried = p && p.got === 0 ? 'held' : 'through';
    }
    this.told(t);
  }
  private told(t: Told): void { this.show('ergebnis', result(this, t)); }
  revenge(v: Rival): void { this.play(rematch(v, this.r), this.save.team); }
  leaveResult(t: Told): void { if (t.rival.mode === 'pruefung') this.badges(); else if (t.rival.mode === 'schatten') this.progress(); else this.home(); }

  // ---------- Pages ----------
  team(): void { this.show('team', team(this)); }
  badges(): void { this.show('abzeichen', badges(this)); }
  progress(): void { this.show('fortschritt', progress(this)); }
  settings(): void { this.show('einstellungen', settings(this)); }
  studies(): void { this.show('studien', studies(this)); }
  exam(e: Exam): void { this.play(examRival(e, this.r), this.save.team); }
  shadow(): void { const p = pastSelf(this.save, dayOf(new Date())); if (p) this.play(shadowRival(p, this.r), this.save.team); }
  /** After changing the team or loading another game the opponent is drawn anew. */
  redraw(): void { this.rival = null; }
}
