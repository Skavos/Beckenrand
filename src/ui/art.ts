import type { Face } from '../core/director.ts';

/** The people at the pool and the badges, as plain drawings with one line width. */
const L = 'stroke="#0b2b38" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"';
const eye = (x: number, y = 47): string => `<circle cx="${x}" cy="${y}" r="3" fill="#0b2b38"/>`;
const head = (skin: string, body: string): string => `<path d="M14 102 C16 80 34 74 50 74 C66 74 84 80 86 102Z" fill="${body}" ${L}/><rect x="42" y="66" width="16" height="16" fill="${skin}" ${L}/><path d="M26 44 C26 22 74 22 74 44 C74 62 64 74 50 74 C36 74 26 62 26 44Z" fill="${skin}" ${L}/>`;
const FACES: Record<Face, string> = {
  bademeister: `${head('#f0b98d', '#e23b3b')}<path d="M24 38 C24 14 76 14 76 38 L82 42 L18 42Z" fill="#fff" ${L}/><path d="M32 60 C38 52 46 54 50 58 C54 54 62 52 68 60 C62 66 54 64 50 61 C46 64 38 66 32 60Z" fill="#6b3a1e" ${L}/>${eye(40)}${eye(60)}<path d="M40 82 L50 94 L60 82" fill="none" ${L}/><circle cx="50" cy="95" r="5" fill="#ffd23f" ${L}/>`,
  fruehschwimmerin: `${head('#f6cfae', '#2e6fd0')}<path d="M23 42 C21 12 79 12 77 42 C68 36 32 36 23 42Z" fill="#ff8fb0" ${L}/>${[[34, 26], [50, 20], [66, 26], [42, 34], [59, 34]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.5" fill="#fff" ${L}/><circle cx="${x}" cy="${y}" r="1.6" fill="#ffc41f"/>`).join('')}<circle cx="39" cy="50" r="8" fill="none" ${L}/><circle cx="61" cy="50" r="8" fill="none" ${L}/>${eye(39, 50)}${eye(61, 50)}<path d="M44 64 C48 67 53 67 57 64" fill="none" ${L}/>`,
  springer: `${head('#a8693f', '#ffb000')}<path d="M25 40 C20 18 34 10 40 16 C44 6 58 6 60 15 C70 10 80 22 75 40 C64 30 38 30 25 40Z" fill="#2a1a12" ${L}/><path d="M25 34 L75 34" ${L}/><rect x="31" y="27" width="16" height="11" rx="5" fill="#7fe3f2" ${L}/><rect x="53" y="27" width="16" height="11" rx="5" fill="#7fe3f2" ${L}/>${eye(40, 50)}${eye(60, 50)}<path d="M40 60 C46 68 56 68 61 59Z" fill="#fff" ${L}/>`,
  kioskfrau: `${head('#e9ab7e', '#fff')}${[[26, 40, 9], [28, 26, 9], [40, 17, 9], [56, 16, 9], [69, 24, 9], [74, 38, 9], [24, 54, 7], [76, 53, 7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#d2542b" ${L}/>`).join('')}${eye(41)}${eye(60)}<path d="M41 58 C46 66 56 66 60 58" fill="none" ${L}/><path d="M76 84 L82 100 L88 84Z" fill="#e9b56b" ${L}/><circle cx="82" cy="78" r="9" fill="#ff8fb0" ${L}/>`,
  taucher: `${head('#f0c39a', '#14323f')}<path d="M26 40 C28 18 72 18 74 40Z" fill="#14323f" ${L}/><rect x="28" y="36" width="44" height="22" rx="10" fill="#7fe3f2" ${L}/>${eye(41)}${eye(59)}<path d="M80 18 L80 58 C80 68 66 70 58 65" fill="none" stroke="#0b2b38" stroke-width="11" stroke-linecap="round"/><path d="M80 18 L80 58 C80 68 66 70 58 65" fill="none" stroke="#ffc41f" stroke-width="5" stroke-linecap="round"/>`,
  bomber: `<path d="M4 102 C6 78 28 72 50 72 C72 72 94 78 96 102Z" fill="#f3bd94" ${L}/><path d="M20 46 C20 18 80 18 80 46 C80 68 68 78 50 78 C32 78 20 68 20 46Z" fill="#f3bd94" ${L}/><path d="M36 24 C38 12 62 12 64 24 C56 20 44 20 36 24Z" fill="#8a5a2b" ${L}/>${eye(38)}${eye(62)}<path d="M34 58 C40 72 60 72 66 58Z" fill="#fff" ${L}/><path d="M26 56 C28 53 31 53 32 55 M68 55 C70 53 73 53 74 56" fill="none" ${L}/>`,
  trainerin: `${head('#8d5534', '#12a08a')}<path d="M72 26 C88 22 92 44 82 58 C80 46 78 38 72 36Z" fill="#20130d" ${L}/><path d="M26 40 C26 16 74 16 74 40 C62 34 38 34 26 40Z" fill="#20130d" ${L}/><path d="M22 40 C34 30 66 30 78 40 C66 38 34 38 22 40Z" fill="#fff" ${L}/>${eye(41, 49)}${eye(60, 49)}<path d="M42 62 L58 60" fill="none" ${L}/><circle cx="50" cy="92" r="7" fill="#fff" ${L}/><path d="M50 88 L50 92 L53 93" fill="none" ${L}/>`,
  lehrer: `${head('#f2c6a2', '#0f5fa8')}<path d="M27 42 C22 22 38 14 50 15 C62 14 78 22 73 42 C70 32 30 32 27 42Z" fill="#c9d2d4" ${L}/><path d="M29 54 C34 82 66 82 71 54 C64 60 58 57 50 58 C42 57 36 60 29 54Z" fill="#c9d2d4" ${L}/>${eye(41, 46)}${eye(60, 46)}<path d="M44 65 C48 67 53 67 56 65" fill="none" ${L}/>`,
  schatten: `<path d="M14 102 C16 80 34 74 50 74 C66 74 84 80 86 102Z M26 44 C26 22 74 22 74 44 C74 62 64 76 50 76 C36 76 26 62 26 44Z" fill="#17323e" ${L}/><circle cx="41" cy="47" r="3.6" fill="#fff"/><circle cx="60" cy="47" r="3.6" fill="#fff"/>`,
};
export const face = (f: Face): string => `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#bfe9ea"/><clipPath id="c-${f}"><circle cx="50" cy="50" r="50"/></clipPath><g clip-path="url(#c-${f})">${FACES[f]}</g></svg>`;

const wave = (y: number, c: string): string => `<path d="M18 ${y} q8 -9 16 0 t16 0 t16 0 t16 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`;
const HORSE = 'M58 26 C52 18 40 20 38 30 L28 35 L30 40 L40 40 C44 44 43 49 40 54 C35 63 38 73 47 76 C55 79 62 73 59 66 C57 61 50 62 51 67 C45 64 48 57 52 52 C58 45 62 36 58 26Z';
export function badge(id: string, won: boolean): string {
  const metal = id.endsWith('gold') ? '#ffc41f' : id.endsWith('silber') ? '#dfe8ea' : id.endsWith('bronze') ? '#e08a4a' : '#ffc41f';
  const cloth = id.startsWith('retter') ? '#c92f45' : '#125a86';
  const [c, m] = won ? [cloth, metal] : ['var(--patch-off)', 'var(--patch-line)'];
  const inside = id === 'seepferdchen' ? `<path d="${HORSE}" fill="${m}"/><circle cx="47" cy="30" r="2.4" fill="${c}"/><path d="M31 83 q6.5 -7 13 0 t13 0 t13 0" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/>`
    : id === 'seeraeuber' ? `<path d="M31 43 C31 21 69 21 69 43 C69 51 65 55 60 57 V65 H40 V57 C35 55 31 51 31 43Z" fill="${m}"/><circle cx="42" cy="43" r="5" fill="${c}"/><path d="M29 33 L72 43" stroke="${c}" stroke-width="3.4"/><path d="M51 38 L67 42 C67 52 53 52 51 38Z" fill="${c}"/><path d="M46.7 58 V65 M53.3 58 V65" stroke="${c}" stroke-width="2.6"/><path d="M31 80 q6.5 -7 13 0 t13 0 t13 0" fill="none" stroke="${m}" stroke-width="5" stroke-linecap="round"/>`
    : id.startsWith('retter') ? `<circle cx="50" cy="50" r="21" fill="none" stroke="${m}" stroke-width="13"/><circle cx="50" cy="50" r="21" fill="none" stroke="${c}" stroke-width="7" stroke-dasharray="13 20" stroke-dashoffset="6"/>`
      : [34, 50, 66].map((y) => wave(y, m)).join('');
  // Whip-stitched rim: short slanted threads all around.
  const rim = Array.from({ length: 48 }, (_, i) => `<path d="M50 3 L53 10" stroke="${m}" stroke-width="3.6" stroke-linecap="round" transform="rotate(${i * 7.5} 50 50)"/>`).join('');
  return `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="47" fill="${c}"/>${rim}<circle cx="50" cy="50" r="38" fill="none" stroke="${m}" stroke-width="1.6" stroke-dasharray="4 3.4" opacity=".7"/>${inside}</svg>`;
}

const I = 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
// The cloud signs are the ones the other apps use.
const THIN = I.replace('2.6', '2');
export const ICON = {
  gear: `<svg viewBox="0 0 32 32"><path ${I} d="M5 10 H15 M23 10 H27 M5 22 H9 M17 22 H27"/><circle cx="19" cy="10" r="3.6" ${I}/><circle cx="13" cy="22" r="3.6" ${I}/></svg>`,
  back: `<svg viewBox="0 0 32 32"><path ${I} d="M19 6 L9 16 L19 26"/></svg>`,
  pause: `<svg viewBox="0 0 32 32"><path ${I} stroke-width="4" d="M11 8 V24 M21 8 V24"/></svg>`,
  level: `<svg viewBox="0 0 32 32"><path ${I} d="M4 22 q3 -4 6 0 t6 0 t6 0 t6 0 M5 15 L13 10 L19 13 L27 5"/></svg>`,
  menu: `<svg viewBox="0 0 32 32"><rect x="5" y="5" width="22" height="22" rx="2" ${I}/><path ${I} d="M10 12 H17 M22 12 H22.1 M10 17 H18 M22 17 H22.1 M10 22 H15 M22 22 H22.1"/></svg>`,
  book: `<svg viewBox="0 0 32 32"><path ${I} d="M16 9 C12 6 8 6 4 7 V25 C8 24 12 24 16 27 C20 24 24 24 28 25 V7 C24 6 20 6 16 9 V27"/></svg>`,
  sync: `<svg viewBox="0 0 24 24"><path ${THIN} d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5"/></svg>`,
  ok: `<svg viewBox="0 0 24 24"><path ${THIN} d="m17 15-5.5 5.5L9 18M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327"/></svg>`,
  off: `<svg viewBox="0 0 24 24"><path ${THIN} d="M10.94 5.274A7 7 0 0 1 15.71 10h1.79a4.5 4.5 0 0 1 4.222 6.057M18.796 18.81A4.5 4.5 0 0 1 17.5 19H9A7 7 0 0 1 5.79 5.78M2 2l20 20"/></svg>`,
  patch: `<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="11.5" ${I}/><path ${I} d="M9.5 14 q3.2 -4 6.5 0 t6.5 0 M9.5 20 q3.2 -4 6.5 0 t6.5 0"/></svg>`,
};
