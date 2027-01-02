/* مكتبة بنيان — عامل الخدمة (service worker) */
const V = '28dbfae423';
const CACHE = 'bunyan-' + V;
const SHELL = [
  './', './index.html', './offline.html', './books.json', './audio-catalog.json',
  './my-library.html', './highlights.html', './bookmarks.html', './statistics.html',
  './about.html', './credits.html',
  './assets/fonts.css', './assets/tokens.css', './assets/components.css', './assets/theme.css', './assets/site.css',
  './assets/app.js', './assets/js/storage.js', './assets/js/dom.js', './assets/js/art.js', './assets/js/charts.js',
  './assets/cover-512.png', './assets/icons/icon-192.png', './assets/icons/icon-512.png',
  './assets/img/covers/bidaya.webp', './assets/img/covers/riyad-salihin.webp',
  './assets/img/covers/arbain-nawawiyya.webp', './assets/img/covers/ihya-ulum.webp',
  './books/bidaya/index.html', './books/bidaya/read.html', './books/bidaya/book.json'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(SHELL.map(url =>
      cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('bunyan-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
    try{ const cs = await self.clients.matchAll({type:'window'}); cs.forEach(c=>c.postMessage({type:'sw-updated', v:V})); }catch(e){}
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const dest = req.destination || '';
  const isDoc = req.mode === 'navigate' || dest === 'document';
  const isCode = dest === 'script' || dest === 'style' || dest === 'worker' || /\.(js|css|json|webmanifest)$/.test(url.pathname);
  const isImmutable = dest === 'font' || dest === 'image' || /\.(woff2?|png|jpe?g|webp|svg|ico)$/.test(url.pathname);

  // الكود والصفحات: من الشبكة أولًا دايمًا، والكاش احتياطي أوفلاين فقط
  if (isDoc || isCode) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.status === 200) {
          const cache = await caches.open(CACHE);
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      } catch {
        const cached = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
        if (cached) return cached;
        if (isDoc) return (await caches.match('./offline.html')) || Response.error();
        return new Response('', { status: 504, statusText: 'offline' });
      }
    })());
    return;
  }

  // خطوط وصور: من الكاش فورًا (ملفات ثابتة) مع تحديث في الخلفية
  if (isImmutable) {
    event.respondWith((async () => {
      const cached = await caches.match(req, { ignoreSearch: true });
      const network = fetch(req).then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          caches.open(CACHE).then(c => c.put(req, res.clone())).catch(() => {});
        }
        return res;
      }).catch(() => null);
      return cached || (await network) || new Response('', { status: 504, statusText: 'offline' });
    })());
    return;
  }

  // الباقي: شبكة أولًا مع كاش احتياطي
  event.respondWith((async () => {
    try { return await fetch(req); }
    catch { return (await caches.match(req, { ignoreSearch: true })) || new Response('', { status: 504, statusText: 'offline' }); }
  })());
});
