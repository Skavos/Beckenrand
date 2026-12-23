// Draws the app icons from the same code as the game. Needs a running dev server and Playwright:
// npx vite --port 5199 --strictPort --host 127.0.0.1 &  then  node tools/icons.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://127.0.0.1:5199/beckenrand/';
const b = await chromium.launch();
const p = await b.newPage();
await p.goto(base);
const draw = (size, pad) => p.evaluate(async ([size, pad]) => {
  const { drawToy } = await import(new URL('src/ui/toys.ts', location.href).href);
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d');
  c.scale(size / 100, size / 100);
  c.fillStyle = '#19aabd';
  c.fillRect(0, 0, 100, 100);
  // Two strokes of water, thick enough to survive the size of a thumbnail.
  c.strokeStyle = '#a9ecf3'; c.lineWidth = 4.5; c.lineCap = 'round';
  for (const d of ['M-4 22 C14 6 26 34 44 16 C60 2 74 24 104 10', 'M-4 88 C12 74 28 98 46 84 C64 72 78 96 104 80', 'M-6 58 C2 48 8 62 14 54', 'M88 52 C94 44 100 58 106 48']) c.stroke(new Path2D(d));
  c.translate(50, 51 + pad * 0.02);
  const s = (100 - pad * 2) / 100;
  c.scale(s, s);
  c.rotate(-0.14);
  drawToy(c, 'enten', 0);
  return el.toDataURL('image/png').split(',')[1];
}, [size, pad]);
for (const [name, size, pad] of [['icon-192', 192, 6], ['icon-512', 512, 6], ['icon-maskable-512', 512, 17], ['apple-touch-icon', 180, 8]]) writeFileSync(new URL(`../public/${name}.png`, import.meta.url), Buffer.from(await draw(size, pad), 'base64'));
await b.close();
