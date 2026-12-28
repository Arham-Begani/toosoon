import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Writes sw.js after the build with the exact list of files, so the page opens
 * without internet after the first visit. The film is left out on purpose.
 */
function offline(): Plugin {
  let out = 'dist';
  return {
    name: 'offline',
    apply: 'build',
    configResolved: (c) => void (out = c.build.outDir),
    closeBundle() {
      const walk = (d: string): string[] =>
        readdirSync(join(out, d), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}${f.name}/`) : [`${d}${f.name}`]));
      const files = walk('').filter((f) => !/\.(mp4|pdf|jpg)$/.test(f) && f !== 'sw.js').sort();
      const hash = createHash('sha256');
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
      const name = `toosoon-${hash.digest('hex').slice(0, 12)}`;
      const list = ['/', ...files.filter((f) => f !== 'index.html').map((f) => `/${f}`)];
      writeFileSync(
        join(out, 'sw.js'),
        `const NAME = ${JSON.stringify(name)};
const FILES = ${JSON.stringify(list)};
self.addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // The page itself: newest when online, saved copy when not.
  if (e.request.mode === 'navigate' && url.pathname === '/') {
    e.respondWith(fetch(e.request).catch(() => caches.match('/')));
    return;
  }
  e.respondWith(caches.match(url.pathname).then((hit) => hit || fetch(e.request)));
});
`,
      );
    },
  };
}

export default defineConfig({ plugins: [offline()] });
