import { EXAMS, KNOWN, LOOKS, pastSelf } from '../core/director.ts';
import { ratingOf } from '../core/rating.ts';
import { dayOf, daysBetween, read, type Save } from '../core/save.ts';
import { defend } from '../core/skills.ts';
import { ORDER, PREY, UNITS, type Kind } from '../core/units.ts';
import type { App } from './app.ts';
import { ICON, badge } from './art.ts';
import { cloudLine } from './cloud.ts';
import { card, go, head, page, plate } from './bits.ts';
import { h, svg } from './dom.ts';
import { STUDIES } from './studies.ts';
import { picture } from './toys.ts';
import { dateText, list, points } from './words.ts';

// ---------- Team ----------
export function team(app: App): HTMLElement {
  let on: Kind = app.save.team[0]!;
  let swap = false;
  const about = h('div', { class: `about ${Object.keys(app.save.finds).length ? 'looks' : ''}` });
  const mine = h('div', { class: 'rack' }), bench = h('div', { class: 'rack' });
  const benchTitle = head('Nicht im Team');
  const el = page('Team', () => app.home(), h('section', { class: 'stay' }, about), mine, benchTitle, bench);

  const pick = (k: Kind): void => {
    const s = app.save;
    if (swap && s.team.includes(k)) {
      app.store({ ...s, team: s.team.map((x) => (x === k ? on : x)) });
      app.redraw();
      swap = false;
    } else { on = k; swap = false; }
    draw();
  };
  const draw = (): void => {
    const s = app.save, u = UNITS[on];
    const inTeam = s.team.includes(on);
    const worn = s.wear[on];
    const chip = (look: string | undefined, name: string): HTMLElement => h('button', {
      role: 'radio', 'aria-checked': String(worn === look), 'aria-label': name,
      onclick: () => { const wear = { ...s.wear }; if (look) wear[on] = look; else delete wear[on]; app.store({ ...s, wear }); draw(); },
    }, picture(on, 0, 42, look));
    const looks = s.finds[on] ?? [];
    about.replaceChildren(
      h('div', { class: 'top' }, h('h2', {}, u.name), inTeam || swap ? null : plate('Ins Team', () => { swap = true; draw(); })),
      ...(swap ? [h('p', { class: 'new', role: 'status' }, 'Wer macht Platz? Tippe auf ein Tier aus dem Team.')] : [
        h('p', {}, u.note),
        u.holds.length ? h('div', { class: 'holds', role: 'img', 'aria-label': `Stark gegen ${list(u.holds)}${PREY[on] ? `. Ein Treffer genügt bei ${list(PREY[on]!)}` : ''}` }, h('span', {}, 'Stark gegen'),
          // Those for which one hit is enough come first and carry the rings.
          h('div', {}, [...u.holds].sort((a, b) => Number(!!PREY[on]?.includes(b)) - Number(!!PREY[on]?.includes(a))).map((k) => h('i', { class: PREY[on]?.includes(k) ? 'prey' : '' }, picture(k, 1, 34))))) : h('p', { class: 'soft' }, 'Allein gegen niemanden stark.'),
        looks.length ? h('div', { class: 'chips', role: 'radiogroup', 'aria-label': 'Muster' }, chip(undefined, 'Ohne Muster'), ...looks.map((l) => chip(l, LOOKS.find((x) => x.id === l)!.name))) : '',
      ]));
    mine.replaceChildren(...s.team.map((k) => card(k, s.wear[k], () => pick(k), swap ? 'free' : k === on ? 'picked' : '')));
    const rest = ORDER.slice(0, s.unlocked).filter((k) => !s.team.includes(k));
    // What is still to come is there as an outline, without a name or a date.
    bench.replaceChildren(...rest.map((k) => card(k, s.wear[k], () => pick(k), k === on ? 'picked' : '')),
      ...ORDER.slice(s.unlocked).map((k) => h('div', { class: 'empty', role: 'img', 'aria-label': 'Kommt noch' }, picture(k, 0, 74))));
    benchTitle.firstElementChild!.textContent = rest.length ? 'Nicht im Team' : 'Kommt noch';
    benchTitle.hidden = !rest.length && s.unlocked >= ORDER.length;
  };
  draw();
  return el;
}

// ---------- Badges ----------
export function badges(app: App): HTMLElement {
  const s = app.save;
  const next = EXAMS.find((e) => !s.exams[e.id]?.won) ?? EXAMS.at(-1)!;
  let on = next;
  const rows = h('ul', { class: 'badges', role: 'radiogroup', 'aria-label': 'Abzeichen' });
  const end = h('div', { class: 'end' });
  const draw = (): void => {
    rows.replaceChildren(...EXAMS.map((e) => {
      const x = s.exams[e.id];
      // What he does is said for the chosen one only, the others are a name and whether it is done.
      const tried = x && !x.won ? `${x.tries === 1 ? 'Ein Versuch' : `${x.tries} Versuche`}, bestes Ergebnis: ${x.best < 0 ? `${points(-x.best)} zu wenig` : 'unentschieden'}` : null;
      const says = [x?.won ? 'Geschafft' : null, e === on ? e.task : null, tried].filter((t): t is string => t !== null);
      return h('li', { role: 'none' }, h('button', { role: 'radio', 'aria-checked': String(e === on), onclick: () => { on = e; draw(); } }, svg(badge(e.id, !!x?.won)), h('div', {}, h('h2', {}, e.name), ...says.map((t) => h('p', {}, t)))));
    }));
    end.replaceChildren(go(`${on.name} versuchen`, () => app.exam(on)));
  };
  draw();
  return page('Abzeichen', () => app.home(), h('p', { class: 'lead' }, 'Besiege den Schwimmlehrer. Er passt sich nie an, und es treibt nichts ins Becken.'), rows, end);
}

// ---------- Progress ----------
export function progress(app: App): HTMLElement {
  const s = app.save;
  const today = dayOf(new Date());
  const past = pastSelf(s, today);
  const goal = EXAMS.find((e) => !s.exams[e.id]?.won) ?? EXAMS.at(-1)!;
  const won = s.shadowDuels.filter((d) => d.res === 1).length;
  return page('Fortschritt', () => app.home(),
    h('section', { class: 'pegel' }, head('Deine Stärke'), gauge(s, today)),
    h('section', {}, head('Was du aufhältst'), fend(s, goal.name, ratingOf(goal.level), today)),
    h('section', {}, head('Dein Schatten'),
      h('p', {}, past
        ? `Er hat gelernt, wie du bis zum ${dateText(past.d)} gespielt hast.${s.shadowDuels.length ? ` Du hast ${won} von ${s.shadowDuels.length} Duellen gegen ihn gewonnen.` : ''}`
        : `Er schaut dir zu und lernt, wie du spielst. ${s.shadow.n < KNOWN ? `Nach ${KNOWN} Duellen kennt er dich.` : 'Ab morgen kannst du gegen dein Ich von heute antreten.'}`),
      past ? h('p', { style: 'margin-top:12px' }, plate('Duell gegen den Schatten', () => app.shadow())) : null));
}

/** Strength as a water level: one line over real days, the badges are the marks on the wall. */
function gauge(s: Save, today: string): DocumentFragment {
  const box = document.createDocumentFragment();
  const days = s.days;
  if (!s.rounds || !days.length) { box.append(h('p', {}, 'Steht hier nach deinem ersten Duell.')); return box; }
  const W = 340, H = 212, L = 4, R = 72, T = 26, B = 24;
  const first = days[0]!.d, span = Math.max(1, daysBetween(first, today));
  const values = days.map((d) => d.r);
  const marks = EXAMS.map((e) => ({ name: e.name, r: e.rating }));
  const above = marks.find((m) => m.r > Math.max(...values));
  const lo = Math.max(0, Math.min(...values) - 70), hi = Math.max(Math.max(...values) + 70, (above?.r ?? 0) + 25);
  const x = (d: string): number => L + (daysBetween(first, d) / span) * (W - L - R);
  const y = (r: number): number => T + (1 - (r - lo) / (hi - lo)) * (H - T - B);
  const pts = days.map((d) => [x(d.d), y(d.r)] as const);
  const line = pts.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
  const last = pts.at(-1)!;
  const text = 'font-family="Sofia Board, sans-serif" font-size="15" font-weight="700"';
  const seen: number[] = [];
  const grid = marks.filter((m) => m.r > lo && m.r < hi).map((m) => {
    const yy = y(m.r);
    const clash = seen.some((q) => Math.abs(q - yy) < 17);
    if (!clash) seen.push(yy);
    return `<path d="M${L} ${yy} H${W}" stroke="var(--line)" stroke-opacity=".5" stroke-width="1" stroke-dasharray="3 5"/>${clash ? '' : `<text x="${W}" y="${yy - 5}" ${text} fill="var(--soft)" text-anchor="end">${m.name}</text>`}`;
  }).join('');
  // The number stands right of the last day, where no line can be. If the name of a badge is there, it moves to the side the line does not come from.
  const taken = pts.length > 1 && seen.some((q) => Math.abs(q - 11 - last[1]) < 19), rising = pts.length > 1 && pts.at(-2)![1] >= last[1];
  const place = taken ? `x="${last[0] - 9}" y="${last[1] + (rising ? -11 : 27)}" text-anchor="end"` : `x="${last[0] + 13}" y="${last[1] + 9}"`;
  const pic = svg(`<svg viewBox="0 0 ${W} ${H}" role="img">${pts.length > 1 ? `<path d="${line}L${last[0]} ${H - B}L${pts[0]![0]} ${H - B}Z" fill="var(--field)"/>` : ''}${grid}<path d="M${L} ${H - B} H${W}" stroke="var(--line)" stroke-width="1.5"/>${pts.length > 1 ? `<path class="draw" pathLength="1" d="${line}" fill="none" stroke="var(--me)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` : ''}<circle cx="${last[0]}" cy="${last[1]}" r="6" fill="var(--me)" stroke="#0a2c49" stroke-width="2.5"/><text ${place} paint-order="stroke" stroke="${taken && !rising ? 'var(--field)' : 'var(--deep)'}" stroke-width="5" font-family="Sofia Board, sans-serif" font-weight="900" font-size="25" fill="var(--me)">${days.at(-1)!.r}</text><g class="cross"></g><text x="${L}" y="${H - 6}" ${text} fill="var(--soft)">${dateText(first)}</text>${days.length > 1 ? `<text x="${W - R}" y="${H - 6}" ${text} fill="var(--soft)" text-anchor="end">${dateText(days.at(-1)!.d)}</text>` : ''}</svg>`);
  pic.removeAttribute('aria-hidden');
  pic.style.display = 'block';
  pic.firstElementChild!.setAttribute('aria-label', `Deine Stärke von ${days[0]!.r} auf ${days.at(-1)!.r}`);
  const readout = h('p', { class: 'read soft', role: 'status' }, days.length > 1 ? `Am Anfang ${days[0]!.r}, höchster Stand ${Math.max(...values)}.` : 'Ab morgen siehst du hier den Verlauf.');
  const cross = pic.querySelector('.cross')!;
  const at = (e: PointerEvent): void => {
    if (pts.length < 2) return;
    const r = pic.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let i = 0;
    pts.forEach((q, j) => { if (Math.abs(q[0] - px) < Math.abs(pts[i]![0] - px)) i = j; });
    const q = pts[i]!;
    cross.innerHTML = `<path d="M${q[0]} ${T} V${H - B}" stroke="#ffffff" stroke-width="1.5"/><circle cx="${q[0]}" cy="${q[1]}" r="5.5" fill="#ffffff" stroke="#0a2c49" stroke-width="2.5"/>`;
    readout.textContent = `${dateText(days[i]!.d)}: ${days[i]!.r}`;
  };
  pic.addEventListener('pointerdown', at);
  pic.addEventListener('pointermove', at);
  box.append(pic, readout);
  if (days.length > 1) box.append(h('details', {}, h('summary', {}, 'Alle Tage'), h('table', {}, h('tbody', {}, [...days].reverse().map((d) => h('tr', {}, h('td', {}, dateText(d.d)), h('td', {}, String(d.r))))))));
  return box;
}

/** How often each toy is fended off, always measured at the next badge, with a mark for where it was before. */
function fend(s: Save, name: string, rating: number, today: string): DocumentFragment {
  const box = document.createDocumentFragment();
  const kinds = ORDER.slice(0, s.unlocked).filter((k) => k !== 'welle' && k !== 'luftmatratze' && s.skills.n[ORDER.indexOf(k)]! >= 3);
  if (!kinds.length) { box.append(h('p', {}, 'Dafür muss jedes Tier ein paar Mal auf dich zugekommen sein.')); return box; }
  const off = (m: { d: string }): number => Math.abs(daysBetween(m.d, today) - 30);
  const old = s.marks.filter((m) => daysBetween(m.d, today) >= 7).sort((a, b) => off(a) - off(b))[0];
  const then: Save['skills'] | null = old ? { ...s.skills, w: old.w } : null;
  box.append(
    h('p', { class: 'soft', style: 'margin-bottom:12px' }, `Geschätzt für den Gegner beim Abzeichen ${name}.${then ? ` Der Strich ist der Stand vom ${dateText(old!.d)}.` : ''}`),
    h('div', { class: 'fend' }, kinds.map((k) => {
      const p = defend(s.skills, k, rating).p, tenth = Math.min(p < 0.98 ? 9 : 10, Math.round(p * 10)); // "10 von 10" would mean always.
      const q = then ? defend(then, k, rating).p : null;
      return h('div', {}, picture(k, 1, 40), h('div', {}, h('span', { class: 'name' }, UNITS[k].name), h('div', { class: 'bar' }, h('b', { style: `width:${(p * 100).toFixed(1)}%;--from:${((q ?? 0) * 100).toFixed(1)}%` }), q === null ? null : h('i', { style: `left:calc(${(q * 100).toFixed(1)}% - 1.5px)` }))), h('span', { class: 'val' }, `${tenth} von 10`));
    })));
  return box;
}

// ---------- Settings ----------
export function settings(app: App): HTMLElement {
  const toggle = (name: string, key: 'sound' | 'music' | 'buzz'): HTMLElement => {
    const el = h('button', { class: 'switch', role: 'switch', 'aria-checked': String(app.save[key]), onclick: () => { app.store({ ...app.save, [key]: !app.save[key] }); el.setAttribute('aria-checked', String(app.save[key])); } }, name, h('i'));
    return el;
  };
  const say = h('p', { role: 'status', style: 'min-height:1.5em;font-weight:600' });
  const field = h('textarea', { 'aria-label': 'Spielstand', spellcheck: 'false', autocapitalize: 'off' });
  const load = (text: string): void => {
    const got = read(text.trim());
    if (!got) { say.textContent = 'Das ist kein Spielstand von Beckenrand.'; return; }
    const old = app.save;
    app.store(got);
    app.redraw();
    paste.hidden = true;
    say.replaceChildren(`Geladen: ${got.rounds} ${got.rounds === 1 ? 'Duell' : 'Duelle'}. `, h('button', { class: 'link', onclick: () => { app.store(old); app.redraw(); say.textContent = 'Wieder wie vorher.'; } }, 'Rückgängig'));
  };
  // The way back from Nextcloud: fetch the file there, choose it here.
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: () => { void file.files?.[0]?.text().then(load, () => { say.textContent = 'Die Datei lässt sich nicht lesen.'; }); file.value = ''; } });
  const paste = h('div', { hidden: true }, field, h('div', { class: 'pair' }, plate('Abbrechen', () => { paste.hidden = true; say.textContent = ''; }), plate('Laden', () => load(field.value))),
    h('div', { style: 'text-align:center' }, h('button', { class: 'link', onclick: () => file.click() }, 'Datei wählen'), file));
  return page('Einstellungen', () => app.home(),
    h('section', {}, toggle('Musik', 'music'), toggle('Geräusche', 'sound'), toggle('Vibration', 'buzz')),
    h('section', {}, head('Spielstand'),
      app.full ? h('p', {}, 'Dieser Browser speichert hier nichts. Kopiere den Spielstand, bevor du gehst.') : cloudLine(),
      h('div', { class: 'pair' },
        plate('Kopieren', () => { void copy(JSON.stringify(app.save)).then((ok) => { if (ok) say.textContent = 'Kopiert.'; else { paste.hidden = false; field.value = JSON.stringify(app.save); field.select(); say.textContent = 'Bitte von Hand kopieren.'; } }); }),
        plate('Einfügen', () => { paste.hidden = false; field.value = ''; say.textContent = 'Ersetzt den Spielstand auf diesem Gerät.'; })),
      paste, say),
    h('section', { class: 'topics' }, h('details', { class: 'topic' }, h('summary', {}, 'So wird gespielt'),
      h('ul', { class: 'facts' },
        h('li', {}, 'Tier antippen, dann die Bahn. Oder das Tier auf die Bahn ziehen.'),
        h('li', {}, 'Fehlt nur wenig Puste, geht das Tier von selbst los, sobald sie reicht.'),
        h('li', {}, '„Stark gegen“ heißt: Hält dieses Tier allein auf. Enten für 3 Puste sind stark gegen einen Hai für 5.'),
        h('li', {}, 'Größere Tiere kosten mehr und halten kleinere auf. Nur wenige Kleine schaffen Große. Dann steht es beim Tier.'),
        h('li', {}, 'Weiße Ringe um einen Gegner heißen: Das gewählte Tier hält ihn auf. Kennst du die Paarung, bleiben sie weg.'),
        h('li', {}, 'Tippe auf der Startseite auf ein Tier im Becken, dann siehst du, was es kann.'),
        h('li', {}, 'Ein Duell dauert 90 Sekunden. Bei Gleichstand gewinnt der nächste Punkt, höchstens 30 Sekunden lang.'),
        h('li', {}, 'Nach 60 Sekunden beginnt der Endspurt: Puste kommt doppelt so schnell.'),
        h('li', {}, 'Der Gegner sieht, was du siehst: das Becken, deine Puste und welche Tiere du schon geschickt hast. Deine Karten kennt er nicht.')))),
    h('section', {}, h('button', { class: 'way wide', onclick: () => app.studies() }, svg(ICON.book), 'Studien zum Spiel')),
    h('p', { class: 'small', style: 'margin-top:auto' }, `Version ${__APP_VERSION__}`));
}

// ---------- Studies ----------
export function studies(app: App): HTMLElement {
  return page('Studien', () => app.settings(),
    h('p', { class: 'lead' }, 'Warum das Spiel so gebaut ist, und was die Studien nicht zeigen.'),
    h('div', { class: 'topics' }, STUDIES.map((t) => h('details', { class: 'topic' }, h('summary', {}, t.topic),
      t.list.map((x) => h('div', { class: 'study' }, h('p', {}, h('b', {}, x.so)), h('p', {}, x.found), x.but ? h('p', { class: 'soft' }, x.but) : null,
        h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer' }, x.by)))))));
}
async function copy(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
