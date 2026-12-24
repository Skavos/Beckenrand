import { GUESS, SURE } from '../core/rating.ts';
import { EXAMS, LOOKS, within, type Change, type Rival } from '../core/director.ts';
import { scoreAt, type Compared, type Diary, type Review, type Verdict } from '../core/review.ts';
import { ENDSPURT, LANES, LENGTH } from '../core/sim.ts';
import type { Wave } from '../core/skills.ts';
import { UNITS, type Kind } from '../core/units.ts';
import type { App } from './app.ts';
import { badge } from './art.ts';
import { digits, go, head, plate, title } from './bits.ts';
import { h, run, svg } from './dom.ts';
import { buzz, sound } from './sound.ts';
import { SCALE, picture, sprite } from './toys.ts';
import { compared, tell, VORTEIL } from './words.ts';

export interface Told {
  rival: Rival; change: Change; score: [number, number]; res: number; waves: Wave[];
  /** Went into the extra time. */
  late: boolean;
  course: Diary['course'];
  stood: Diary['stood'];
  /** The look back at the whole duel, still being worked out for a moment. */
  back: Review | Promise<Review>;
  /** How practising that moment went: points of both, this time and in the duel. */
  tried: { now: [number, number]; then: [number, number]; of: Verdict; how: Compared | null } | null;
}

export function result(app: App, t: Told): HTMLElement {
  const { change: c, rival } = t;
  const word = t.res === 1 ? 'Gewonnen' : t.res === 0 ? 'Verloren' : 'Unentschieden';
  const now = Math.round(c.after), was = Math.round(c.before);
  const ready = rival.mode === 'duell' ? within(app.save) : null;
  const passed = c.passed ? EXAMS.find((e) => e.id === c.passed) : null;
  if (!t.tried) { if (t.res === 1) sound('won'); if (passed) buzz([30, 60, 30, 60, 80]); }
  const why = !t.late ? null : t.res === 0.5 ? 'Auch in der Verlängerung fiel kein Punkt.' : 'Entschieden durch den nächsten Punkt nach 90 Sekunden.';
  const back = h('section', { class: 'back' });
  const draw = (r: Review): void => { back.replaceChildren(...lookBack(app, t, r)); };
  if (t.back instanceof Promise) {
    back.append(head('Rückblick'), h('p', { class: 'soft busy', role: 'status' }, 'Das Duell wird durchgespielt.'));
    void t.back.then((r) => { t.back = r; if (back.isConnected) draw(r); });
  } else draw(t.back);

  return h('main', { class: `page result ${t.res === 1 ? 'me' : t.res === 0 ? 'foe' : 'tie'}` },
    h('header', {}, title(word, word.length > 10 ? 46 : 66, t.res === 1 ? 30 : 100),
      h('div', { class: 'tally', role: 'img', 'aria-label': `${t.score[1]} zu ${t.score[0]} Punkte, du hast ${t.score[0]}` },
        // On the same sides as during the duel.
        h('span', {}, digits(t.score[1], 92), h('small', {}, rival.name.replace(/^(Der|Die|Dein) /, ''))),
        h('span', {}, digits(t.score[0], 92), h('small', {}, 'Du'))),
      why ? h('p', {}, why) : null, even(t)),
    rival.mode === 'schatten' ? null : h('section', { class: 'power' },
      h('p', {}, app.save.rating.sd > GUESS ? 'Deine Stärke zeigt sich in den nächsten Duellen.' : app.save.rating.sd > SURE ? ['Deine Stärke ', h('b', {}, `etwa ${Math.round(now / 10) * 10}`)] : ['Deine Stärke ', t.tried ? h('b', { class: 'num' }, String(now)) : run(was, now), now === was ? '' : h('span', { class: 'soft' }, ` ${Math.abs(now - was)} ${now > was ? 'mehr' : 'weniger'}`)]),
      ready ? h('p', { class: 'new' }, `Das Abzeichen ${ready.name} ist jetzt machbar.`) : null),
    passed ? h('section', { class: 'found earned' }, svg(badge(passed.id, true)), h('div', {}, h('h2', {}, `${passed.name} geschafft`), h('p', {}, 'Das Abzeichen gehört dir.'))) : null,
    c.find ? found(app, c.find) : null,
    back,
    h('div', { class: 'end' },
      rival.mode === 'duell' && t.res < 1 ? plate('Revanche', () => app.revenge(rival)) : null,
      go(rival.mode === 'duell' ? 'Nächster Gegner' : rival.mode === 'pruefung' ? 'Zu den Abzeichen' : 'Zum Fortschritt', () => app.leaveResult(t))));
}

/** A tie is not always even: whoever has more left was closer to winning. */
function even(t: Told): HTMLElement | null {
  const x = t.stood.at(-1);
  if (t.res !== 0.5 || !x || t.tried) return null;
  const d = x.pool + x.puste, two = (v: readonly [number, number]): string => `du ${Math.round(v[0])}, der Gegner ${Math.round(v[1])}`;
  return h('p', {}, `${d >= 1 ? 'Du hattest am Ende den Vorteil' : d <= -1 ? 'Der Gegner hatte am Ende den Vorteil' : 'Auch sonst war es ausgeglichen'}. Tiere im Becken: ${two(x.swim)}. Puste: ${two(x.breath)}.`);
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

/** How the lead went, and the one or two decisions that weighed most. */
function lookBack(app: App, t: Told, r: Review): Node[] {
  const out: Node[] = [head('Rückblick'), course(t, r)];
  const at = (v: Verdict): string => { const [me, foe] = scoreAt(t.course, v.s.t); const d = Math.abs(me - foe); return `Sekunde ${Math.round(v.s.t)}, ${d ? `du ${d === 1 ? 'einen Punkt' : `${d} Punkte`} ${me > foe ? 'vorn' : 'zurück'}` : 'gleich viele Punkte'}`; };
  const part = (v: Verdict, name: string): HTMLElement => h('article', { class: v.kind },
    h('h3', {}, h('i', { 'aria-hidden': 'true' }), h('span', {}, name, h('small', {}, at(v)))),
    v.kind === 'better' ? tried(t, v) : null,
    h('div', { class: 'scene' }, snapshot(v, app.save.wear), h('div', {}, h('p', {}, tell(v)), v.kind === 'better' ? plate('Ab hier nochmal', () => app.play(t.rival, app.save.team, t, v)) : null)));
  // What to do better comes first, that is what helps. What went well stands beside it.
  if (r.better) out.push(part(r.better, 'Hier war mehr drin'));
  if (r.good) out.push(part(r.good, 'Gut entschieden'));
  if (r.better || r.good) out.push(h('p', { class: 'soft' }, VORTEIL));
  if (!r.better && !r.good) out.push(h('p', {}, 'Kein einzelner anderer Zug hätte viel geändert.'));
  return out;
}
function tried(t: Told, v: Verdict): HTMLElement | null {
  if (!t.tried) return null;
  const { now, then, how } = t.tried;
  if (!how) return h('p', { role: 'status', class: 'new' }, `Punkte in ${Math.round(v.span)} Sekunden: Diesmal du ${now[0]}, der Gegner ${now[1]}. Im Duell du ${then[0]}, der Gegner ${then[1]}.`);
  const a = how.now.at(-1)!, b = how.then.at(-1)!, two = (x: readonly [number, number]): string => `${Math.round(x[0])} zu ${Math.round(x[1])}`;
  const row = (name: string, x: string, y: string): HTMLElement => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, x), h('td', {}, y));
  return h('div', { class: 'again' }, h('p', { role: 'status', class: 'new' }, compared(how)), lines(how),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Du zu Gegner'), h('th', { scope: 'col' }, 'Diesmal'), h('th', { scope: 'col' }, 'Im Duell'))), h('tbody', {}, row('Punkte seitdem', two(now), two(then)), row('Tiere im Becken', two(a.swim), two(b.swim)), row('Puste', two(a.breath), two(b.breath)))),
    h('p', { class: 'soft' }, 'Tiere zählen mit ihrem Preis. Haben sie halb so viel Leben, zählen sie halb.'));
}
/** How one stood both times, second by second. Where the lines part, the other decision made the difference. */
function lines(c: Compared): HTMLElement {
  const W = 340, H = 96, n = c.now.length - 1, all = [...c.now, ...c.then].map((x) => x.all), top = Math.max(...all, c.now[0]!.all + 1), low = Math.min(...all, c.now[0]!.all - 1);
  const x = (i: number): number => (i / n) * (W - 74), y = (v: number): number => 8 + ((top - v) / (top - low)) * (H - 16), path = (l: Compared['now']): string => l.map((q, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(q.all).toFixed(1)}`).join('');
  const p = y(c.now.at(-1)!.all), q = y(c.then.at(-1)!.all), apart = Math.max(0, 17 - Math.abs(p - q)) / 2 * (p <= q ? -1 : 1), keep = (v: number): number => Math.max(12, Math.min(H - 2, v + 5));
  const text = 'font-family="Sofia Board, sans-serif" font-size="16" font-weight="700"';
  const el = svg(`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Vorteil in ${n} Sekunden. ${compared(c)}"><path d="${path(c.then)}" fill="none" stroke="var(--soft)" stroke-width="3" stroke-linejoin="round"/><path d="${path(c.now)}" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><text x="${W - 66}" y="${keep(p + apart)}" ${text} fill="#fff">Diesmal</text><text x="${W - 66}" y="${keep(q - apart)}" ${text} fill="var(--soft)">Im Duell</text></svg>`, 'lines');
  el.removeAttribute('aria-hidden');
  return el;
}

/** The lead over the ninety seconds: above the line I was ahead, below it the opponent. */
function course(t: Told, r: Review): HTMLElement {
  const W = 340, tall = 74, end = Math.max(LENGTH, t.course.at(-1)!.t);
  const leads = t.course.map((p) => p.score[0] - p.score[1]);
  // Both sides share one scale, the line lies where the duel needs it.
  const up = Math.max(1, ...leads), down = Math.max(1, ...leads.map((v) => -v)), unit = Math.min(12, tall / (up + down));
  const M = 6 + up * unit, H = M + down * unit + 22;
  const x = (s: number): number => (s / end) * W, y = (v: number): number => M - v * unit;
  const side = (sign: 1 | -1): string => { let d = `M0 ${M}`; t.course.forEach((p, i) => { const v = Math.max(0, leads[i]! * sign) * sign; d += `H${x(p.t).toFixed(1)}V${y(v).toFixed(1)}`; }); return `${d}H${W}V${M}Z`; };
  const mark = (v: Verdict | null): string => (v ? `<circle cx="${Math.max(7, Math.min(W - 7, x(v.s.t))).toFixed(1)}" cy="${M}" r="6.5" fill="${v.kind === 'good' ? '#fff' : 'var(--deep)'}" stroke="#fff" stroke-width="3"/>` : '');
  const text = 'font-family="Sofia Board, sans-serif" font-size="15" font-weight="700" fill="var(--soft)"';
  const last = leads.at(-1)!;
  const el = svg(`<svg viewBox="0 0 ${W} ${H + 4}" role="img" aria-label="Verlauf: am Ende ${Math.abs(last)} ${last < 0 ? 'zurück' : 'vorn'}, höchster Vorsprung ${Math.max(0, ...leads)}, größter Rückstand ${Math.max(0, ...leads.map((v) => -v))}"><path d="${side(1)}" fill="var(--me)"/><path d="${side(-1)}" fill="var(--foe-two)"/><path d="M0 ${M}H${W}" stroke="var(--line)" stroke-width="2"/>${mark(r.better)}${mark(r.good)}<text x="0" y="${H}" ${text}>Start</text><text x="${x(ENDSPURT)}" y="${H}" ${text} text-anchor="middle">Endspurt</text><text x="${W}" y="${H}" ${text} text-anchor="end">Ende</text></svg>`, 'course');
  el.removeAttribute('aria-hidden');
  return el;
}

/** The pool at the moment that mattered, small, with the better card where it would have gone. */
function snapshot(v: Verdict, wear: App['save']['wear']): HTMLCanvasElement {
  const W = 116, H = 176, dpr = Math.min(3, devicePixelRatio || 1), lane = W / LANES;
  const el = h('canvas', { width: W * dpr, height: H * dpr, style: `width:${W}px;height:${H}px`, 'aria-hidden': 'true' });
  const c = el.getContext('2d')!, css = getComputedStyle(document.documentElement);
  c.scale(dpr, dpr);
  c.fillStyle = css.getPropertyValue('--water'); c.fillRect(0, 0, W, H);
  c.fillStyle = css.getPropertyValue('--line');
  for (let i = 1; i < LANES; i++) for (const d of [-2.5, 0, 2.5]) c.fillRect(i * lane + d - 0.5, 0, 1, H);
  c.fillStyle = css.getPropertyValue('--foe'); c.fillRect(0, 0, W, 6);
  c.fillStyle = css.getPropertyValue('--me'); c.fillRect(0, H - 6, W, 6);
  const y = (p: number): number => H - 22 - (p / 100) * (H - 44);
  const put = (k: Kind, s: 0 | 1, ln: number, p: number, dx = 0): void => {
    const g = lane * SCALE[k] * 0.92;
    c.drawImage(sprite(k, s, g * dpr * 1.1, s === 0 ? wear[k] : undefined), (ln + 0.5) * lane + dx - g / 2, y(p) - g / 2, g, g);
  };
  for (const o of v.s.toys) put(o.k, o.s, o.l, o.p, o.k === 'enten' ? [-9, 9, -7, 9][o.n % 4] : 0);
  const k = v.kind === 'better' ? v.otherKind : v.didKind, m = v.kind === 'better' ? v.other : v.did;
  if (k) {
    c.lineWidth = 1.8; c.strokeStyle = '#fff';
    const x = (m.lane + 0.5) * lane, yy = y(6);
    if (k !== 'welle') put(k, 0, m.lane, 6);
    for (const q of [0.42, 0.52, 0.62]) { c.beginPath(); c.arc(x, yy, lane * q, 0, 7); c.stroke(); }
    if (k === 'welle') put(k, 0, m.lane, 6);
  }
  return el;
}
