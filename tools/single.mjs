// Puts the build of `vite build --mode single` into one file, songs included.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('../dist-single/', import.meta.url);
const text = (p) => readFileSync(new URL(p, dir), 'utf8');
const b64 = (p) => readFileSync(new URL(p, dir)).toString('base64');
let html = text('index.html');
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g, (_, p) => `<style>${text(p)}</style>`);
html = html.replace(/<link rel="(?:modulepreload|manifest)"[^>]*>/g, '').replace(/<link rel="apple-touch-icon"[^>]*>/, '');
html = html.replace(/href="\.?\/?icon-192\.png"/, () => `href="data:image/png;base64,${b64('icon-192.png')}"`);
const songs = Object.fromEntries(readdirSync(new URL('songs/', dir)).map((f) => [f.replace('.ogg', ''), b64(`songs/${f}`)]));
let script = '';
html = html.replace(/<script type="module"[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, p) => { script += text(p).replaceAll('</script', '<\\/script'); return ''; });
html = html.replace('</body>', () => `<script>window.SONGS=${JSON.stringify(songs)}</script><script type="module">${script}</script></body>`);
html = html.replace('</title>', '</title><meta name="claude:search" content="Beckenrand ist ein Handyspiel, ein Taktik-Duell auf drei Schwimmbahnen. Man schickt aufblasbare Badetiere los und bringt sie in 90 Sekunden an den anderen Beckenrand, der Gegner passt sich an. Es sieht aus wie ein Freibad im Sommer und erinnert an Clash Royale im Kleinen." />');
writeFileSync(new URL('beckenrand.html', dir), html);
console.log(`dist-single/beckenrand.html ${(html.length / 1e6).toFixed(1)} MB`);
