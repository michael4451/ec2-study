/* Service worker: offline cache. Bump VERSION when app files change. */
const VERSION = 'ec2-v21';
const CORE = 'core-' + VERSION;
const IMG = 'img-v1'; // images rarely change: separate, long-lived cache
const CORE_FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'assets/data.js', 'assets/hebrew-guide.html', 'assets/data_ec8.js', 'assets/data_ec0.js', 'assets/data_ec1.js', 'assets/il_sites.js', 'assets/pdf_toc.js', 'js/pdfreader.js', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs',
  'vendor/pdfjs/standard_fonts/FoxitDingbats.pfb', 'vendor/pdfjs/standard_fonts/FoxitFixed.pfb', 'vendor/pdfjs/standard_fonts/FoxitFixedBold.pfb', 'vendor/pdfjs/standard_fonts/FoxitFixedBoldItalic.pfb', 'vendor/pdfjs/standard_fonts/FoxitFixedItalic.pfb', 'vendor/pdfjs/standard_fonts/FoxitSerif.pfb', 'vendor/pdfjs/standard_fonts/FoxitSerifBold.pfb', 'vendor/pdfjs/standard_fonts/FoxitSerifBoldItalic.pfb', 'vendor/pdfjs/standard_fonts/FoxitSerifItalic.pfb', 'vendor/pdfjs/standard_fonts/FoxitSymbol.pfb', 'vendor/pdfjs/standard_fonts/LiberationSans-Bold.ttf', 'vendor/pdfjs/standard_fonts/LiberationSans-BoldItalic.ttf', 'vendor/pdfjs/standard_fonts/LiberationSans-Italic.ttf', 'vendor/pdfjs/standard_fonts/LiberationSans-Regular.ttf',
  'js/i18n.js', 'js/help.js', 'js/he/dict.js', 'js/he/learn.js', 'js/he/read.js', 'js/he/missions.js',
  'js/core.js', 'js/ui.js', 'js/examples_data.js', 'js/examples.js', 'js/missions.js', 'js/study.js', 'js/app.js', 'js/missions_z.js', 'js/read.js',
  'js/calcs/basics.js', 'js/calcs/beams.js', 'js/calcs/slabs.js', 'js/calcs/columns.js', 'js/calcs/foundations.js', 'js/calcs/sls_detailing.js', 'js/calcs/ec8.js', 'js/calcs/ec0_ec1.js',
  'js/eq_tex.js', 'vendor/katex/katex.min.js', 'vendor/katex/katex.min.css',
  'vendor/katex/fonts/KaTeX_AMS-Regular.woff2', 'vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2', 'vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2', 'vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2', 'vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2', 'vendor/katex/fonts/KaTeX_Main-Bold.woff2', 'vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2', 'vendor/katex/fonts/KaTeX_Main-Italic.woff2', 'vendor/katex/fonts/KaTeX_Main-Regular.woff2', 'vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2', 'vendor/katex/fonts/KaTeX_Math-Italic.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2', 'vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2', 'vendor/katex/fonts/KaTeX_Script-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size1-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size2-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size3-Regular.woff2', 'vendor/katex/fonts/KaTeX_Size4-Regular.woff2', 'vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CORE && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/assets\/(img|we|ec0|ec1|ec8)\//.test(url.pathname)) {
    // cache-first for images
    e.respondWith(caches.open(IMG).then(c => c.match(e.request).then(r => r || fetch(e.request).then(res => { if (res.ok) c.put(e.request, res.clone()); return res; }))));
    return;
  }
  // core: network-first (fresh when online), fall back to cache offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(res => { if (res.ok) caches.open(CORE).then(c => c.put(e.request, res.clone())); return res; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type !== 'cacheAll') return;
  const src = e.source;
  e.waitUntil((async () => {
    const c = await caches.open(IMG);
    let done = 0, failed = 0;
    const urls = d.urls || [], total = urls.length;
    const queue = urls.slice();
    async function worker() {
      while (queue.length) {
        const u = queue.shift();
        try {
          const req = new Request(u);
          if (!(await c.match(req))) { const res = await fetch(req); if (res.ok) await c.put(req, res); else failed++; }
        } catch (err) { failed++; }
        done++;
        if (done % 20 === 0 || done === total) src && src.postMessage({ type: 'progress', done, total });
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    src && src.postMessage({ type: 'cached', failed });
  })());
});
