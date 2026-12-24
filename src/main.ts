import './ui/tokens.css';
import './ui/style.css';
import { App } from './ui/app.ts';
import { startCloud } from './ui/cloud.ts';

const app = new App(document.getElementById('app')!);
// Canvas text needs the font before the first picture.
const go = (): void => app.home();
Promise.race([Promise.all([document.fonts.load("800 20px 'Sofia Board'"), document.fonts.load("20px 'Sofia Sans'")]), new Promise((r) => setTimeout(r, 1200))]).then(go, go);

// Lets tools/look.mjs see what is on the water.
if (import.meta.env.DEV) Object.assign(window, { app });
if (import.meta.env.PROD && import.meta.env.MODE !== 'single') {
  void import('virtual:pwa-register').then(({ registerSW }) => {
    const update = registerSW({ onNeedRefresh: () => { app.update = () => void update(true); } });
  });
  void navigator.storage?.persist?.();
  // Klarheit lives at the same address. Its page loads when everything else is done.
  addEventListener('load', () => setTimeout(startCloud, 1500));
}
