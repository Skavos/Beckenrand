import type { Compared, Verdict } from '../core/review.ts';
import { UNITS, type Kind } from '../core/units.ts';

/** German needs the article, so every toy brings its own. */
const ARTICLE: Record<Kind, 'der' | 'die' | 'pl'> = {
  enten: 'pl', kugelfisch: 'der', hai: 'der', schwertfisch: 'der', krake: 'die', schildkroete: 'die',
  luftmatratze: 'die', delfin: 'der', welle: 'die', qualle: 'die', flamingo: 'der', rochen: 'der',
  robbe: 'die', frosch: 'der', pelikan: 'der', wal: 'der',
};
export const the = (k: Kind): string => `${ARTICLE[k] === 'der' ? 'Der' : 'Die'} ${UNITS[k].name}`;
export const a = (k: Kind): string => `${ARTICLE[k] === 'der' ? 'Ein ' : ARTICLE[k] === 'die' ? 'Eine ' : ''}${UNITS[k].name}`;
/** Whom somebody sent. */
export const whom = (k: Kind): string => `${ARTICLE[k] === 'der' ? 'den' : 'die'} ${UNITS[k].name}`;
export const points = (n: number): string => (n === 1 ? '1 Punkt' : `${n} Punkte`);

/** What was weighed up at that moment. Every number in it was played out, see `review.ts`. */
export function tell(v: Verdict): string {
  const more = points(Math.max(1, Math.round(v.gain)));
  const on = (k: Kind | null, lane: number): string => (k ? `${a(k)} auf Bahn ${lane + 1}` : 'Kurz zu warten');
  if (v.kind === 'better') {
    const did = v.didKind ? `Du hast ${whom(v.didKind)} auf Bahn ${v.did.lane + 1} geschickt${v.puste[1] - v.puste[0] >= 3 ? ` und hattest danach ${v.puste[0] || 'keine'} Puste, der Gegner ${v.puste[1]}` : ''}.` : 'Du hast gewartet.';
    const plural = v.otherKind && ARTICLE[v.otherKind] === 'pl';
    return `${did} ${on(v.otherKind, v.other.lane)} ${plural ? 'hätten' : 'hätte'} dir im Schnitt ${more} mehr Vorteil gebracht.`;
  }
  const other = v.otherKind ? `${a(v.otherKind)} auf Bahn ${v.other.lane + 1}` : 'kurz zu warten';
  if (v.let) {
    const it = whom(v.let.k);
    return `${it[0]!.toUpperCase()}${it.slice(1)} auf Bahn ${v.let.lane + 1} hast du kommen lassen und ${v.didKind ? `dafür ${whom(v.didKind)} auf Bahn ${v.did.lane + 1} geschickt` : 'Puste gespart'}. Das hat im Schnitt ${more} mehr Vorteil gebracht als ${other}.`;
  }
  const good = v.didKind ? `${the(v.didKind)} auf Bahn ${v.did.lane + 1}` : 'Dein Warten';
  return `${good} ${v.didKind && ARTICLE[v.didKind] === 'pl' ? 'haben' : 'hat'} im Schnitt ${more} mehr Vorteil gebracht als ${other}.`;
}
/** After practising a moment: whether it went better, and where it went if it did not last. */
export function compared(c: Compared): string {
  const end = Math.round(c.end), best = Math.round(c.best), long = c.now.length - 1;
  if (end >= 1) return `Nach ${long} Sekunden stehst du ${points(end)} besser da als im Duell.${best - end >= 2 ? ` Zwischendurch waren es ${best}.` : ''}`;
  if (best >= 2) return `Nach ${c.at} Sekunden standest du ${points(best)} besser da als im Duell. Danach ging das wieder verloren.`;
  return end <= -1 ? `Diesmal stehst du ${points(-end)} schlechter da als im Duell. Der Rat stimmt im Schnitt, nicht jedes Mal.` : 'Diesmal stehst du am Ende etwa so gut da wie im Duell.';
}
export const VORTEIL = 'Vorteil: Punkte, dazu was Tiere im Becken und Puste noch wert sind.';
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const dateText = (d: string): string => { const [, m, day] = d.split('-').map(Number); return `${day}. ${MONTHS[m! - 1]}`; };
export const list = (k: Kind[]): string => { const n = k.map((x) => UNITS[x].name); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`; };
