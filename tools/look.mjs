// Measures the look in a real browser: words, sizes, edges and gaps per page, and what stands out during a duel.
// Needs a running dev server and Playwright: npx vite --port 5199 --strictPort --host 127.0.0.1 &  then
// node tools/look.mjs [saved game as a file] [width] [height] [light|dark] [folder for pictures]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [file, w = '412', h = '892', scheme = 'light', out] = process.argv.slice(2);
const b = await chromium.launch();
const c = await b.newContext({ viewport: { width: +w, height: +h }, hasTouch: true, isMobile: true, colorScheme: scheme, reducedMotion: 'reduce' });
if (file) await c.addInitScript((t) => { if (!localStorage.getItem('beckenrand')) localStorage.setItem('beckenrand', t); }, readFileSync(file, 'utf8'));
const p = await c.newPage();
p.setDefaultTimeout(6000);
p.on('pageerror', (e) => console.log('ERROR', e.message));
await p.clock.install();
await p.goto(process.env.URL ?? 'http://127.0.0.1:5199/beckenrand/');
await p.clock.runFor(1500);
await p.waitForSelector('.go');

const scan = (name) => p.evaluate((name) => {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.closest('[hidden]') && !(e.closest('details:not([open])') && !e.closest('summary')); };
  const main = document.querySelector('main');
  const words = [];
  for (const e of main.querySelectorAll('*')) {
    if (!seen(e) || e.closest('i')) continue;
    if (e.matches('.letters,.logo')) words.push(e.getAttribute('aria-label'));
    for (const n of e.childNodes) if (n.nodeType === 3) words.push(n.data);
  }
  const count = words.join(' ').split(/\s+/).filter((x) => /[a-zäöüß]/i.test(x)).length;
  const small = [...main.querySelectorAll('button,a,summary,textarea')].filter(seen).map((e) => [e.getAttribute('aria-label') || e.textContent.trim(), e.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`);
  const wide = [...main.querySelectorAll('*')].filter((e) => seen(e) && !e.closest('svg') && (e.getBoundingClientRect().right > innerWidth + 1 || e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && e.clientWidth > 0 && !e.matches('.towel') && /^(BUTTON|P|H1|H2|SPAN)$/.test(e.tagName))).map((e) => `${e.className || e.tagName}: ${e.textContent.slice(0, 24)}`);
  // Alignment: blocks start at one edge. Proximity: gaps between groups against gaps inside them.
  const blocks = [...main.children].filter((e) => seen(e) && !e.matches('.tip,.gap'));
  const edges = [...new Set(blocks.map((e) => Math.round((e.firstElementChild && e.matches('section') ? e.firstElementChild : e).getBoundingClientRect().left)))];
  const gaps = (list) => list.slice(1).map((e, i) => Math.round(e.getBoundingClientRect().top - list[i].getBoundingClientRect().bottom)).filter((x) => x >= 0);
  const sections = [...main.querySelectorAll(':scope > section')].filter(seen);
  const inside = sections.flatMap((s) => gaps([...(s.querySelector('.board') ?? s).children].filter(seen)));
  return { name, words: count, seconds: +(count / 3.3).toFixed(0), high: document.documentElement.scrollHeight, small, wide, edges, between: gaps(sections), inside: inside.length ? Math.max(...inside) : 0 };
}, name);
const shot = async (n) => { if (out) await p.screenshot({ path: `${out}/${w}-${scheme}-${n}.png`, fullPage: n !== 'duell' }); };
const say = (r) => console.log(`${r.name.padEnd(14)} ${String(r.words).padStart(3)} words, ${String(r.seconds).padStart(2)} s to read, ${r.high} px high, edges ${r.edges.join(' ')}, gaps between ${r.between.join(' ') || '-'} inside up to ${r.inside}${r.small.length ? `, TOO SMALL ${r.small.join(' | ')}` : ''}${r.wide.length ? `, TOO WIDE ${r.wide.join(' | ')}` : ''}`);
say(await scan('Start')); await shot('start');
for (const n of ['Team', 'Abzeichen', 'Fortschritt', 'Einstellungen']) {
  await p.getByRole('button', { name: n }).dispatchEvent('click'); await p.clock.runFor(200);
  say(await scan(n)); await shot(n.toLowerCase());
  if (n === 'Einstellungen') {
    await p.getByRole('button', { name: 'Studien zum Spiel' }).dispatchEvent('click'); await p.clock.runFor(200);
    say(await scan('Studien')); await p.locator('summary').first().click(); await shot('studien');
    await p.getByRole('button', { name: 'Zurück' }).dispatchEvent('click'); await p.clock.runFor(200);
  }
  await p.getByRole('button', { name: 'Zurück' }).dispatchEvent('click'); await p.clock.runFor(200);
}

// ---------- What stands out in a duel ----------
await p.evaluate(() => { const s = window.app.save; window.app.store({ ...s, seenHelp: true }); });
await p.locator('.go').dispatchEvent('click');
const total = {};
let n = 0;
for (let i = 0; i < 110 && n < 6; i++) {
  await p.clock.runFor(600);
  if (await p.locator('.tally').count()) break;
  const k = await p.evaluate(() => [...document.querySelectorAll('.towel')].findIndex((x) => x.classList.contains('full')));
  if (k >= 0 && i % 4 === 0) { await p.locator('.towel').nth(k).tap({ force: true }); await p.touchscreen.tap(+w * [0.2, 0.5, 0.8][(i / 4) % 3], +h * 0.5); }
  const areas = await p.evaluate(() => {
    const d = window.app.duel, pool = window.app.pool; if (!d) return null;
    const box = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).map((r) => [r.x, r.y, r.width, r.height]);
    const toy = (o) => { const a = pool.at(o.id), g = pool.box.lane * 0.62; return a ? [a.x - g / 2, a.y - g / 2, g, g] : null; };
    const foes = d.s.toys.filter((o) => o.s === 1), mine = d.s.toys.filter((o) => o.s === 0);
    const all = [...foes, ...mine].map(toy).filter(Boolean);
    // Water with nothing on it.
    const q = pool.box, empty = [];
    for (let l = 0; l < 3; l++) for (let y = q.top + 50; y < q.bottom - 90; y += 40) { const r = [q.x + l * q.lane + 14, y, q.lane - 28, 40]; if (!all.some((t) => t[0] < r[0] + r[2] && t[0] + t[2] > r[0] && t[1] < r[1] + r[3] && t[1] + t[3] > r[1])) empty.push(r); }
    return { 'foe close to my edge': foes.filter((o) => o.p < 45).map(toy).filter(Boolean), 'other foes': foes.filter((o) => o.p >= 45).map(toy).filter(Boolean), 'my toys': mine.map(toy).filter(Boolean), cards: box('.towel.full'), puste: box('.bubbles'), points: box('.score b'), clock: box('.clock'), pause: box('.duel .round'), 'empty water': empty };
  });
  // News on the board comes and goes, this is about the rest.
  if (await p.locator('.note.on').count()) continue;
  if (!areas || !areas['foe close to my edge'].length || !areas['my toys'].length || !areas['other foes'].length) continue;
  n++;
  if (n === 1) await shot('duell');
  const png = (await p.screenshot()).toString('base64');
  // The bright frame of the board counts into its corners. What the pause icon adds itself is the difference to a picture without it.
  await p.addStyleTag({ content: '.duel .round .svg{visibility:var(--hide,visible)}' });
  await p.evaluate(() => document.body.style.setProperty('--hide', 'hidden'));
  const bare = (await p.screenshot()).toString('base64');
  await p.evaluate(() => document.body.style.removeProperty('--hide'));
  const rate = (png) => p.evaluate(async ([png, areas]) => {
    const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
    const W = img.width, H = img.height;
    const lab = (blur) => { const e = document.createElement('canvas'); e.width = W; e.height = H; const x = e.getContext('2d', { willReadFrequently: true }); if (blur) x.filter = `blur(${blur}px)`; x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, W, H).data, o = new Float32Array(W * H * 3); for (let i = 0; i < W * H; i++) { const [r, g, b] = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map((v) => (v / 255) ** 2.2); const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b); o[i * 3] = 0.2105 * l + 0.7936 * m - 0.0041 * s; o[i * 3 + 1] = 1.978 * l - 2.4286 * m + 0.4506 * s; o[i * 3 + 2] = 0.026 * l + 0.7828 * m - 0.8087 * s; } return o; };
    // Centre against surround at three sizes, lightness and colour, as in classic salience maps.
    const map = new Float32Array(W * H);
    for (const [a, z] of [[2, 14], [5, 30], [10, 60]]) { const A = lab(a), Z = lab(z); for (let i = 0; i < W * H; i++) map[i] += Math.hypot(A[i * 3] - Z[i * 3], A[i * 3 + 1] - Z[i * 3 + 1], A[i * 3 + 2] - Z[i * 3 + 2]); }
    const mean = ([x, y, w, h]) => { let s = 0, k = 0; for (let j = Math.max(0, y | 0); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(W, x + w); i++) { s += map[j * W + i]; k++; } return k ? s / k : 0; };
    return Object.fromEntries(Object.entries(areas).map(([k, l]) => [k, l.length ? l.reduce((a, r) => a + mean(r), 0) / l.length : null]));
  }, [png, areas]);
  const got = await rate(png);
  got['corner without the pause icon'] = (await rate(bare)).pause;
  for (const [k, v] of Object.entries(got)) if (v !== null) (total[k] ??= []).push(v);
}
const rows = Object.entries(total).map(([k, l]) => [k, l.reduce((a, x) => a + x, 0) / l.length]).sort((x, y) => y[1] - x[1]);
console.log(`\nStands out during a duel (${n} pictures, empty water = 1)`);
const base = total['empty water'] ? total['empty water'].reduce((a, x) => a + x, 0) / total['empty water'].length : 1;
for (const [k, v] of rows) console.log(`  ${k.padEnd(30)} ${(v / base).toFixed(1)}`);
await b.close();
