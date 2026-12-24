import { UNITS, type Kind } from '../core/units.ts';
import { ICON } from './art.ts';
import { h, svg } from './dom.ts';
import { letterSvg } from './lettering.ts';
import { onCard, picture } from './toys.ts';

/** A big word in the game's own three-line letters. `reach` lets the tall strokes run up to the edge of the screen. */
export function title(text: string, height: number, reach = 0): HTMLElement {
  const el = h('h1', { class: 'big', 'aria-label': text });
  el.innerHTML = letterSvg(text.toLowerCase(), height, { reach });
  return el;
}
/** A number in the same letters. Only as a picture, whoever needs it read gets it from the label around it. */
export function digits(n: number | string, height: number): HTMLElement {
  const el = h('span', { class: 'digits' });
  el.innerHTML = letterSvg(String(n), height);
  return el;
}
/** Every part of a page starts the same way: its name, then three lines to the edge. */
export const head = (text: string): HTMLElement => h('h2', { class: 'lanes' }, h('span', {}, text));

export const go = (text: string, onclick: () => void): HTMLButtonElement => h('button', { class: 'go', onclick }, text);
export const plate = (text: string, onclick: () => void): HTMLButtonElement => h('button', { class: 'plate', onclick }, text);

export function page(name: string, back: () => void, ...kids: (Node | null)[]): HTMLElement {
  return h('main', { class: 'page' },
    h('header', {}, h('button', { class: 'round', 'aria-label': 'Zurück', onclick: back }, svg(ICON.back)), title(name, 40)),
    ...kids);
}

export function card(k: Kind, look: string | undefined, onclick: () => void, state = ''): HTMLButtonElement {
  return h('button', { class: `card full ${state}`, onclick, 'aria-label': `${UNITS[k].name}, ${UNITS[k].cost} Puste`, 'aria-pressed': state.includes('picked') ? 'true' : 'false' },
    picture(k, 0, onCard(UNITS[k].cost) + 4, look), h('span', { class: 'price' }, String(UNITS[k].cost)), h('span', { class: 'name' }, UNITS[k].name));
}
