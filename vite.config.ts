import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import type { Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

// On GitHub the path follows the repository name.
const repo = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? pkg.name;

/** The browser itself guarantees that nothing leaves the phone. */
function contentSecurityPolicy(): Plugin {
  const csp = ["default-src 'self'", "script-src 'self'", "connect-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data:", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'none'"].join('; ');
  return { name: 'csp', apply: 'build', transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp }, injectTo: 'head-prepend' }] };
}
const icon = (src: string, sizes: string, purpose?: 'maskable') => ({ src, sizes, type: 'image/png', ...(purpose ? { purpose } : {}) });

export default defineConfig(({ mode }) => {
  /** One file to try it anywhere, without service worker. `tools/single.mjs` puts everything into it. */
  const single = mode === 'single';
  const base = single ? './' : `/${repo}/`;
  return {
    base,
    define: { __APP_VERSION__: JSON.stringify(pkg.version) },
    build: { outDir: single ? 'dist-single' : 'dist', assetsInlineLimit: single ? 1e8 : 4096, modulePreload: { polyfill: false } },
    plugins: [
      ...(single ? [] : [contentSecurityPolicy()]),
      VitePWA({
        disable: single,
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          id: base, name: 'Beckenrand', short_name: 'Beckenrand', description: 'Taktik-Duell mit Badetieren, das sich dir anpasst.', lang: 'de',
          start_url: base, scope: base, display: 'standalone', orientation: 'portrait', background_color: '#19aabd', theme_color: '#19aabd',
          icons: [icon('icon-192.png', '192x192'), icon('icon-512.png', '512x512'), icon('icon-maskable-512.png', '512x512', 'maskable')],
        },
        workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], navigateFallback: `${base}index.html`,
          // Songs are large, so they are kept once they were heard. The cache name is ours alone, other apps share this address.
          runtimeCaching: [{ urlPattern: /\/songs\/[a-z-]+\.ogg$/, handler: 'CacheFirst', options: { cacheName: 'beckenrand-songs' } }] },
      }),
    ],
    // Whole duels are played through, which takes longer on GitHub's machines.
    test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 60_000 },
  };
});
