import type { Face } from '../core/director.ts';

/** The people at the pool, the badges and the signs: flat shapes from circles and lanes, no outlines, with the same eyes as the toys. */
const CORAL = '#ff5476', INDIGO = '#27186f', PALE = '#e3d9ff', DARK = '#12093f', WHITE = '#fff';
const eye = (x: number, y = 49, r = 5.6): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${WHITE}"/><circle cx="${x}" cy="${y - 1}" r="${r * 0.56}" fill="${DARK}"/>`;
const eyes = (y = 49, d = 9, r = 5.6): string => eye(50 - d, y, r) + eye(50 + d, y, r);
/** Shoulders, a gap, a head that is a short lane. */
const body = (skin: string, shirt: string): string => `<circle cx="50" cy="116" r="38" fill="${shirt}"/><rect x="28" y="22" width="44" height="58" rx="22" fill="${CORAL}" stroke="${CORAL}" stroke-width="7"/><rect x="28" y="22" width="44" height="58" rx="22" fill="${skin}"/>`;
const mouth = (d: string, c = DARK): string => `<path d="${d}" fill="none" stroke="${c}" stroke-width="3.6" stroke-linecap="round"/>`;
const three = (d: (i: number) => string, c: string, w = 3.4): string => [0, 1, 2].map((i) => `<path d="${d(i)}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
const FACES: Record<Face, string> = {
  // Peaked cap, moustache, whistle.
  bademeister: `${body('#f2bd92', INDIGO)}<path d="M28 40 A22 22 0 0 1 72 40Z" fill="${WHITE}"/><rect x="21" y="38" width="58" height="7" rx="3.5" fill="${INDIGO}"/>${eyes(53)}<path d="M50 63 C44 58 36 60 33 68 C41 71 47 69 50 66 C53 69 59 71 67 68 C64 60 56 58 50 63Z" fill="${INDIGO}"/><circle cx="50" cy="89" r="5.5" fill="${WHITE}"/>`,
  // Bathing cap with three lines.
  fruehschwimmerin: `${body('#f8d3b4', INDIGO)}<path d="M26 45 V43 A24 24 0 0 1 74 43 V45Z" fill="${PALE}"/>${three((i) => `M${33 + i * 5} 41 A${17 - i * 5} ${17 - i * 5} 0 0 1 ${67 - i * 5} 41`, INDIGO, 2.8)}${eyes(54)}${mouth('M44 69 Q50 73 56 69')}`,
  // Hair on end from the jump.
  springer: `${body('#a96a40', PALE)}${three((i) => `M${38 + i * 12} 30 V${i === 1 ? 9 : 14}`, DARK, 9.5)}<path d="M28 41 A22 22 0 0 1 72 41Z" fill="${DARK}"/>${eyes(52)}<path d="M40 65 H60 A10 10 0 0 1 40 65Z" fill="${WHITE}"/>`,
  // Curls, and an ice cream.
  kioskfrau: `${[[27, 36], [33, 22], [50, 15], [67, 22], [73, 36], [25, 51], [75, 51]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${INDIGO}"/>`).join('')}${body('#eab185', WHITE).replace(`stroke="${CORAL}" stroke-width="7"`, '').replace(`fill="${CORAL}"`, 'fill="none"')}<path d="M29 40 A22 22 0 0 1 71 40 Q50 28 29 40Z" fill="${INDIGO}"/>${eyes(51)}${mouth('M41 64 Q50 72 59 64')}<path d="M71 80 L78 99 L85 80Z" fill="#f2bd92"/><circle cx="78" cy="75" r="8.5" fill="${PALE}"/>`,
  // Mask and snorkel.
  taucher: `${body('#f2c7a0', DARK)}<path d="M27 40 A23 23 0 0 1 73 40Z" fill="${DARK}"/><rect x="25" y="39" width="50" height="24" rx="12" fill="${PALE}"/>${eyes(51)}<path d="M84 17 V58 A13 13 0 0 1 71 71 H58" fill="none" stroke="${INDIGO}" stroke-width="7.5" stroke-linecap="round"/>`,
  // Wide, with a grin and three hairs.
  bomber: `<circle cx="50" cy="118" r="46" fill="#eeb387"/><rect x="18" y="22" width="64" height="60" rx="30" fill="${CORAL}" stroke="${CORAL}" stroke-width="7"/><rect x="18" y="22" width="64" height="60" rx="30" fill="#f6c39c"/>${three((i) => `M${43 + i * 7} 23 V13`, INDIGO, 3.6)}${eyes(47, 13, 6.2)}<path d="M33 60 H67 A17 15 0 0 1 33 60Z" fill="${INDIGO}"/><path d="M37 60 H63 V65 H37Z" fill="${WHITE}"/>`,
  // Visor, ponytail, stopwatch.
  trainerin: `<path d="M68 26 C92 18 96 46 82 66 C82 50 78 42 68 40Z" fill="${DARK}"/>${body('#8f5736', PALE)}<path d="M28 42 A22 22 0 0 1 72 42Z" fill="${DARK}"/><rect x="24" y="35" width="52" height="8" rx="4" fill="${WHITE}"/>${eyes(52)}${mouth('M43 67 H57')}<circle cx="50" cy="91" r="7.5" fill="${INDIGO}"/><path d="M50 87 V91 H53" fill="none" stroke="${WHITE}" stroke-width="2.2"/>`,
  // Grey beard in three lines.
  lehrer: `${body('#f4cda8', INDIGO)}<path d="M28 58 V60 A22 22 0 0 0 72 60 V58 Q50 66 28 58Z" fill="${WHITE}"/>${three((i) => `M${37 + i * 13} 68 V${i === 1 ? 75 : 72}`, PALE, 3)}<path d="M28 41 A22 22 0 0 1 72 41 Q50 31 28 41Z" fill="${WHITE}"/>${eyes(50)}`,
  // Me, some time ago: yellow, and dark like a shadow.
  schatten: `<rect width="100" height="100" fill="#ffd21f"/><circle cx="50" cy="116" r="38" fill="#10233f"/><rect x="28" y="22" width="44" height="58" rx="22" fill="#10233f" stroke="#ffd21f" stroke-width="7" paint-order="stroke"/>${eyes(48)}`,
};
export const face = (f: Face): string => `<svg viewBox="0 0 100 100"><clipPath id="c-${f}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#c-${f})"><rect width="100" height="100" fill="${CORAL}"/>${FACES[f]}</g></svg>`;

const HORSE = 'M58 26 C52 18 40 20 38 30 L28 35 L30 40 L40 40 C44 44 43 49 40 54 C35 63 38 73 47 76 C55 79 62 73 59 66 C57 61 50 62 51 67 C45 64 48 57 52 52 C58 45 62 36 58 26Z';
/** Three rings around a sign. Won it is filled, still open it is only lines. */
export function badge(id: string, won: boolean): string {
  const metal = id.endsWith('gold') ? '#ffd21f' : id.endsWith('silber') ? '#e8f0f4' : id.endsWith('bronze') ? '#f09a55' : '#ffd21f';
  const cloth = id.startsWith('retter') ? '#c2264a' : '#0f6fa6';
  const m = won ? metal : 'var(--line)', c = won ? cloth : 'var(--deep)';
  const wave = (y: number): string => `<path d="M27 ${y} q5.75 -8 11.5 0 t11.5 0 t11.5 0 t11.5 0" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/>`;
  const waves = id.endsWith('gold') ? [36, 50, 64] : id.endsWith('silber') ? [43, 57] : [50];
  const inside = id === 'seepferdchen' ? `<path transform="translate(9 8) scale(.84)" d="${HORSE}" fill="${m}"/><circle cx="48.5" cy="33" r="2.2" fill="${c}"/>`
    : id === 'seeraeuber' ? `<path d="M33 45 C33 26 67 26 67 45 C67 52 63 56 58.5 57.5 V66 H41.5 V57.5 C37 56 33 52 33 45Z" fill="${m}"/><circle cx="43" cy="45" r="4.6" fill="${c}"/><circle cx="58" cy="45" r="6" fill="${c}"/><path d="M31 37 L69 42" stroke="${c}" stroke-width="3"/><path d="M47 59 V66 M53 59 V66" stroke="${c}" stroke-width="2.6"/>`
    : id.startsWith('retter') ? `<circle cx="50" cy="50" r="19" fill="none" stroke="${m}" stroke-width="11"/>${Array.from({ length: 4 }, (_, i) => `<path d="M50 24 V38" stroke="${c}" stroke-width="5" transform="rotate(${45 + i * 90} 50 50)"/>`).join('')}${[0, 1, 2].slice(0, waves.length).map((i) => `<circle cx="${50 + (i - (waves.length - 1) / 2) * 7}" cy="50" r="2.6" fill="${m}"/>`).join('')}`
      : waves.map(wave).join('');
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="${c}"/>${[47.5, 41.5, 35.5].map((q) => `<circle cx="50" cy="50" r="${q}" fill="none" stroke="${m}" stroke-width="${won ? 2.6 : 2}"/>`).join('')}${inside}</svg>`;
}

const I = 'fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';
// The cloud signs are the ones the other apps use.
const THIN = I.replace('"3"', '"2"');
export const ICON = {
  gear: `<svg viewBox="0 0 32 32"><path ${I} d="M5 10 H15 M23 10 H27 M5 22 H9 M17 22 H27"/><circle cx="19" cy="10" r="3.6" ${I}/><circle cx="13" cy="22" r="3.6" ${I}/></svg>`,
  back: `<svg viewBox="0 0 32 32"><path ${I} d="M19 6 L9 16 L19 26"/></svg>`,
  pause: `<svg viewBox="0 0 32 32"><path ${I} stroke-width="4" d="M11 8 V24 M21 8 V24"/></svg>`,
  level: `<svg viewBox="0 0 32 32"><path ${I} d="M5 25 V20 M12.3 25 V15 M19.6 25 V17 M27 25 V7"/></svg>`,
  menu: `<svg viewBox="0 0 32 32"><circle cx="16" cy="9" r="4.5" ${I}/><circle cx="8" cy="22.5" r="4.5" ${I}/><circle cx="24" cy="22.5" r="4.5" ${I}/></svg>`,
  book: `<svg viewBox="0 0 32 32"><path ${I} d="M16 9 C12 6 8 6 4 7 V25 C8 24 12 24 16 27 C20 24 24 24 28 25 V7 C24 6 20 6 16 9 V27"/></svg>`,
  sync: `<svg viewBox="0 0 24 24"><path ${THIN} d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/></svg>`,
  ok: `<svg viewBox="0 0 24 24"><path ${THIN} d="m17 15-5.5 5.5L9 18M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327"/></svg>`,
  off: `<svg viewBox="0 0 24 24"><path ${THIN} d="M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78M2 2l20 20"/></svg>`,
  patch: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12" ${I}/><circle cx="16" cy="16" r="6" ${I}/></svg>`,
};
