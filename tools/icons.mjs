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
  const { sprite } = await import(new URL('src/ui/toys.ts', location.href).href);
  const el = document.createElement('canvas');
  el.width = el.height = size;
  const c = el.getContext('2d');
  c.scale(size / 100, size / 100);
  c.fillStyle = '#0a2c49';
  c.fillRect(0, 0, 100, 100);
  c.translate(50, 50);
  const s = (100 - pad * 2) / 100;
  c.scale(s, s);
  // The three rings of the game, and one duck in them. Thick enough to survive the size of a thumbnail.
  c.strokeStyle = '#7cc4ea'; c.lineWidth = 2.6;
  for (const r of [38, 43, 48]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  c.fillStyle = '#127fba'; c.beginPath(); c.arc(0, 0, 33.5, 0, 7); c.fill();
  // Painted on its own first: the gaps between its parts are cut out, the water shows through.
  c.drawImage(sprite('enten', 0, size), -34, -34, 68, 68);
  return el.toDataURL('image/png').split(',')[1];
}, [size, pad]);
for (const [name, size, pad] of [['icon-192', 192, 2], ['icon-512', 512, 2], ['icon-maskable-512', 512, 13], ['apple-touch-icon', 180, 5]]) writeFileSync(new URL(`../public/${name}.png`, import.meta.url), Buffer.from(await draw(size, pad), 'base64'));
await b.close();
