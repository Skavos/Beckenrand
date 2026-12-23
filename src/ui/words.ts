import type { Lesson } from '../core/lesson.ts';
import { UNITS, type Kind } from '../core/units.ts';

/** German needs the article, so every toy brings its own. */
const ARTICLE: Record<Kind, 'der' | 'die' | 'pl'> = {
  enten: 'pl', kugelfisch: 'der', hai: 'der', schwertfisch: 'der', krake: 'die', schildkroete: 'die',
  luftmatratze: 'die', delfin: 'der', welle: 'die', qualle: 'die', flamingo: 'der', rochen: 'der',
};
export const the = (k: Kind): string => `${ARTICLE[k] === 'der' ? 'Der' : 'Die'} ${UNITS[k].name}`;
export const a = (k: Kind): string => `${ARTICLE[k] === 'der' ? 'Ein ' : ARTICLE[k] === 'die' ? 'Eine ' : ''}${UNITS[k].name}`;
export const points = (n: number): string => (n === 1 ? '1 Punkt' : `${n} Punkte`);

export function tell(l: Lesson): string {
  const many = ARTICLE[l.k] === 'pl';
  const first = `${the(l.k)} auf Bahn ${l.lane + 1} ${many ? 'haben' : 'hat'} ${points(l.lost)} geholt.`;
  if (!l.best) return `${first} Du hattest ${l.puste ? `nur ${l.puste}` : 'keine'} Puste. Heb dir etwas auf, solange es ruhig ist.`;
  const who = ARTICLE[l.k] === 'der' ? 'ihn' : 'sie';
  const would = ARTICLE[l.best.k] === 'pl' ? 'hätten' : 'hätte';
  const later = l.best.wait ? ', sobald die Puste gereicht hätte' : '';
  return l.best.all ? `${first} ${a(l.best.k)} dagegen ${would} ${who} aufgehalten${later}.` : `${first} ${a(l.best.k)} dagegen ${would} ${points(l.best.saved)} verhindert${later}.`;
}
const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const dateText = (d: string): string => { const [, m, day] = d.split('-').map(Number); return `${day}. ${MONTHS[m! - 1]}`; };
export const list = (k: Kind[]): string => { const n = k.map((x) => UNITS[x].name); return n.length < 2 ? n.join('') : `${n.slice(0, -1).join(', ')} und ${n.at(-1)}`; };
