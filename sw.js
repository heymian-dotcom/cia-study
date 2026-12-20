
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = 'd63ffbd0fea455eb';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"apple-touch-icon.png":"sha256-GBMiCtw59eGV5tpx5Z9nMYYjeGg1D6Geb1DpHfXzniU=","bank/diagnosis.js":"sha256-Nx6lW3eSbMUz8spVe6k0e/j8Tv76HJqDys1UX+hBs9U=","bank/part1.js":"sha256-rWxo0ipmgVBaXm9EgSPxv7iPi62rKHHUnuqVfTqsE24=","bank/part2.js":"sha256-YH+4G0U/kacwxxiFdxkwJYpkN6ub8nSv5fPlmYULDS8=","bank/part3.js":"sha256-8i6TFThPxvwzFWdZ43kC02Vk3mwhABeS6dxc90Nu0G0=","bank/reinforcement.js":"sha256-hUmVXzBPd7KKz4SlG2nujZx+c49WwACFHQkZQTjE8Hk=","calculator.js":"sha256-p+JP3buIyaVioFeZgKiO6TampzytV9MsXEpLyw2vDnA=","coach.js":"sha256-Nh6cxaAcaq/hVnnlMgqdhOmBmXVGkdNPl3565Rno5pw=","content/applied.js":"sha256-RJ0TUTJY0I6BEKtO+BUgS02TWHs5wM6S4CyZ8iFx4+g=","content/cases.js":"sha256-5gCtXl4BpS7wycR2IThFANEnHN5qXc/MawAkS37qVqQ=","content/decisions.js":"sha256-YNvPa32scnA9UPldelssu6RK06h9sMIVfQjUy5n/5ro=","content/flashcards.js":"sha256-CypDdn2YJ352lX699pqBemditcNbRd1sVSltf5tI130=","content/foundation.js":"sha256-6U3urClkt7n9COn8ObS4iypIpbPMAjRSKHv6bFHbIM8=","content/lessons.js":"sha256-RSluDrOPYS3WTV9DEyZ0HXpF2rZhjdYP3gNW/oupI+I=","content/skills.js":"sha256-z6q1Ejge/r79VdM137Id6TIt5hK6zbhA4+pIGdPgmRk=","content/standards.js":"sha256-9iq0u+QVG+mWhclmGwL3ATKredgK8GlborQpMjYanKA=","exam.css":"sha256-nH4qqGDp5oZEZAyAKqk4VJV9trv4uSkphiIHdh3ykpY=","exam.js":"sha256-A4z9ioGVkmzLcfKJraFbo/vRfpjllcxo/xzSPWB1wfY=","guide.js":"sha256-5mgrkBXyIWX767mP+ZLLxic8bGvS671CUYfYaypLdik=","icon-192.png":"sha256-N0/cryUgGdyyYdY0FpTn0/qxamLDMeUjgFc4bo2swcs=","icon-512.png":"sha256-3vqBB75FX/a7qfH/V8zWChpu42wgfmi+C7tyjePOXOU=","index.html":"sha256-qf5zu/9Jj4VQo3F4USotzXN8PLwfb1iWLm8wbC8zVys=","language.js":"sha256-SM9/yvdm71RNe/qMn9zt4KcdiwY06x/4PykGtmMPhQg=","manifest.webmanifest":"sha256-37aKST1uvkpc4lApgjXOfCNxO8KvVtKegvYn8L9ThMo=","objectives.js":"sha256-hro1sPuuKc9Z+tzpeR1EBJ78cRGt+sMkFrYNkbY6Lh4=","planner.js":"sha256-I/3la1CJfoKpQiTbtJDxk8Blc+OODEXOPdmhvP05kKo=","terms.js":"sha256-39xxm4qiv23ixRoZrODMoMdR8wn81dPYV37R3coBtSA=","topical.js":"sha256-iyv0Eei4DIjIH/KEW6CJOyjls39FzHGlgpl0H9m75uk=","training.js":"sha256-R00Iy4yofd6a8Aha/N58VB+YPZq7vxRVdfSqw5lOXzc=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54="};
const root = self.registration.scope;
const index = new URL('index.html',root);
const urls = new Map(Object.entries(ASSETS).map(([path,integrity]) => [new URL(path,root).href, integrity]));

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Cache.addAll is transactional. An unavailable question file must not
    // evict a previous working release or install a partial one.
    const existed = await caches.has(CACHE_NAME);
    const cache = await caches.open(CACHE_NAME);
    const requests = [...urls].map(([url,integrity]) => new Request(url + '?shell=' + REVISION, {
      cache: 'reload', credentials: 'same-origin', integrity
    }));
    try {
      await cache.addAll(requests);
    } catch (error) {
      if (!existed) await caches.delete(CACHE_NAME);
      throw error;
    }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || req.cache === 'no-store' || req.headers.has('authorization')) return;
  const url = new URL(req.url);
  if (!url.href.startsWith(root)) return;
  url.search = '';
  url.hash = '';
  const key = url.href === root ? index.href : url.href;
  // Only static app resources. Do not touch API calls, sync or other Pages projects.
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const response = await caches.match(key + '?shell=' + REVISION, {cacheName:CACHE_NAME});
    return response || fetch(req);
  })());
});
