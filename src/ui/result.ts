import { EXAMS, LOOKS, within, type Change, type Rival } from '../core/director.ts';
import type { Lesson } from '../core/lesson.ts';
import type { Wave } from '../core/skills.ts';
import { LANES } from '../core/sim.ts';
import { UNITS } from '../core/units.ts';
import type { App } from './app.ts';
import { badge } from './art.ts';
import { go, letters, plate } from './bits.ts';
import { h, run, svg } from './dom.ts';
import { buzz, sound } from './sound.ts';
import { SCALE, picture, sprite } from './toys.ts';
import { tell } from './words.ts';

export interface Told {
  rival: Rival; change: Change; score: [number, number]; res: number; waves: Wave[];
  lesson: Lesson | null;
  /** How the second try at that moment went. */
  tried: 'held' | 'through' | null;
}

export function result(app: App, t: Told): HTMLElement {
  const { change: c, rival } = t;
  const head = t.res === 1 ? 'Gewonnen' : t.res === 0 ? 'Verloren' : 'Unentschieden';
  const held = t.waves.filter((w) => w.y >= 0.99).length;
  const now = Math.round(c.after), was = Math.round(c.before);
  const gap = t.score[1] - t.score[0];
  const ready = rival.mode === 'duell' ? within(app.save) : null;
  const change = now === was ? 'wie vorher' : `${Math.abs(now - was)} ${now > was ? 'mehr' : 'weniger'} als vorher`;
  const passed = c.passed ? EXAMS.find((e) => e.id === c.passed) : null;
  if (t.tried === null) { if (t.res === 1) sound('won'); if (passed) buzz([30, 60, 30, 60, 80]); }

  return h('main', { class: 'page' },
    h('section', {}, h('div', { class: 'board tally' },
      letters('h1', head),
      h('div', { class: 'big' },
        // On the same sides as during the duel.
        h('span', { class: 'foe' }, String(t.score[1]), h('small', {}, rival.name.replace(/^(Der|Die|Dein) /, ''))), h('i', { 'aria-hidden': 'true' }),
        h('span', { class: 'me' }, String(t.score[0]), h('small', {}, 'Du'))),
      rival.mode === 'schatten' ? null : h('p', {}, app.save.rating.sd > 100 ? `Deine Stärke: etwa ${Math.round(now / 10) * 10}. Nach ein paar Duellen ist sie genauer.` : ['Deine Stärke: ', t.tried ? h('b', { class: 'num' }, String(now)) : run(was, now), `, ${change}`]),
      t.waves.length ? h('p', { class: 'soft' }, `${held} von ${t.waves.length} Angriffen ganz aufgehalten`) : null,
      ready ? h('p', { class: 'new' }, `Das Abzeichen ${ready.name} ist jetzt machbar.`) : gap === 1 ? h('p', { class: 'new' }, 'Nur ein Punkt Unterschied.') : null)),
    passed ? h('section', { class: 'found earned' }, svg(badge(passed.id, true)), h('div', {}, h('h2', {}, `${passed.name} geschafft`), h('p', {}, 'Das Abzeichen gehört dir.'))) : null,
    c.find ? found(app, c.find) : null,
    t.lesson ? scene(app, t, t.lesson) : null,
    h('div', { class: 'end' },
      rival.mode === 'duell' && t.res < 1 ? plate('Revanche', () => app.revenge(rival)) : null,
      go(rival.mode === 'duell' ? 'Nächster Gegner' : rival.mode === 'pruefung' ? 'Zu den Abzeichen' : 'Zum Fortschritt', () => app.leaveResult(t))));
}

function found(app: App, f: NonNullable<Change['find']>): HTMLElement {
  const look = LOOKS.find((l) => l.id === f.look)!.name;
  const box = h('div', {});
  const draw = (): void => {
    const on = app.save.wear[f.k] === f.look;
    box.replaceChildren(h('h2', {}, 'Lag am Beckenrand'), h('p', {}, `Muster ${look} für: ${UNITS[f.k].name}`),
      on ? h('p', {}, 'Wird jetzt benutzt.') : plate('Benutzen', () => { app.store({ ...app.save, wear: { ...app.save.wear, [f.k]: f.look } }); draw(); }));
  };
  draw();
  return h('section', { class: 'found drifted' }, picture(f.k, 0, 96, f.look), box);
}

function scene(app: App, t: Told, l: Lesson): HTMLElement {
  const again = l.best !== null;
  const say = t.tried === 'held' ? 'Diesmal hast du alles aufgehalten.' : t.tried === 'through' ? 'Auch diesmal kam etwas durch.' : null;
  return h('section', {}, h('div', { class: 'scene' },
    snapshot(l, app.save.wear),
    h('div', {}, h('p', {}, tell(l)), say ? h('p', { role: 'status' }, say) : null,
      again ? plate('Ab hier nochmal', () => app.play(t.rival, app.save.team, t)) : null)));
}

/** The pool at the moment that mattered, small. */
function snapshot(l: Lesson, wear: App['save']['wear']): HTMLCanvasElement {
  const W = 110, H = 172, dpr = Math.min(3, devicePixelRatio || 1), lane = W / LANES;
  const el = h('canvas', { width: W * dpr, height: H * dpr, style: `width:${W}px;height:${H}px`, 'aria-hidden': 'true' });
  const c = el.getContext('2d')!;
  c.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  c.fillStyle = css.getPropertyValue('--water'); c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(l.lane * lane, 0, lane, H);
  c.fillStyle = css.getPropertyValue('--float-a');
  for (let i = 1; i < LANES; i++) for (let y = 3; y < H; y += 8) { c.beginPath(); c.roundRect(i * lane - 2, y, 4, 5, 2); c.fill(); }
  const y = (p: number): number => H - 12 - (p / 100) * (H - 24);
  const put = (k: Lesson['k'], s: 0 | 1, ln: number, p: number, dx = 0, alpha = 1): void => {
    const g = lane * SCALE[k] * 1.12;
    c.globalAlpha = alpha;
    c.drawImage(sprite(k, s, g * dpr * 1.1, s === 0 ? wear[k] : undefined), (ln + 0.5) * lane + dx - g / 2, y(p) - g / 2, g, g);
    c.globalAlpha = 1;
  };
  for (const o of l.s.toys) put(o.k, o.s, o.l, o.p, o.k === 'enten' ? [-8, 8, -6, 8][o.n % 4] : 0);
  if (l.best) {
    c.setLineDash([4, 4]); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc((l.lane + 0.5) * lane, y(8), lane * 0.46, 0, 7); c.stroke(); c.setLineDash([]);
    put(l.best.k, 0, l.lane, 8);
  }
  return el;
}
