import { UNITS, type Kind } from '../core/units.ts';
import { ICON } from './art.ts';
import { h, svg } from './dom.ts';
import { picture } from './toys.ts';

/** Plugged by hand, so no letter sits quite straight. Always the same for the same word. */
export function letters(tag: 'h1' | 'h2' | 'span', text: string, cls = 'letters', tilt = 1): HTMLElement {
  const el = h(tag, { class: cls, 'aria-label': text });
  [...text].forEach((c, i) => {
    const q = (c.charCodeAt(0) * 31 + i * 57) % 11;
    el.append(h('i', { 'aria-hidden': 'true', style: `--i:${i};--y:${((q % 5) - 2) * 0.35 * tilt}px;--r:${((q % 7) - 3) * 0.42 * tilt}deg` }, c));
  });
  return el;
}

export const go = (text: string, onclick: () => void, extra = ''): HTMLButtonElement => h('button', { class: `go ${extra}`, onclick }, h('span', {}, text));
export const plate = (text: string, onclick: () => void): HTMLButtonElement => h('button', { class: 'plate', onclick }, text);

export function page(title: string, back: () => void, ...kids: (Node | null)[]): HTMLElement {
  return h('main', { class: 'page' },
    h('header', {}, h('button', { class: 'round', 'aria-label': 'Zurück', onclick: back }, svg(ICON.back)), h('h1', {}, title)),
    ...kids);
}

export function towel(k: Kind, look: string | undefined, onclick: () => void, state = ''): HTMLButtonElement {
  return h('button', { class: `towel full ${state}`, onclick, 'aria-label': `${UNITS[k].name}, ${UNITS[k].cost} Puste`, 'aria-pressed': state.includes('picked') ? 'true' : 'false' },
    picture(k, 0, 74, look), h('span', { class: 'price' }, String(UNITS[k].cost)), h('span', { class: 'name' }, UNITS[k].name));
}
