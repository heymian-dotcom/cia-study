
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = '897a597df6cad53d';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"apple-touch-icon.png":"sha256-GBMiCtw59eGV5tpx5Z9nMYYjeGg1D6Geb1DpHfXzniU=","bank/diagnosis.js":"sha256-twDmTtsuWJsSEPy9giRjzzD+sGkW048wPOJS5i4mp6M=","bank/part1.js":"sha256-HhfXMgzWwAO8ghxF1UJObAMVmfT+/hOu8b+/bxIxGKs=","bank/part2.js":"sha256-KrBWcK0C4ODzd0mX/WqlBWw6RZ23XkephgsdyGL417U=","bank/part3.js":"sha256-QWFdEsd4Y3V8sDS17+pUH+riZtcBNXg/x/rn7W77mjg=","bank/reinforcement.js":"sha256-TP9apnUWVLjp/9IgBwvtg+J0/YeKGrVCQrizDfcIFeY=","calculator.js":"sha256-p+JP3buIyaVioFeZgKiO6TampzytV9MsXEpLyw2vDnA=","coach.js":"sha256-dc+zoqJ9KPMFp0gz2nI6e8Haq/biy98sC0hjkebFWKk=","content/flashcards.js":"sha256-CypDdn2YJ352lX699pqBemditcNbRd1sVSltf5tI130=","content/foundation.js":"sha256-AFny21UgV836LgXm8JBVOmFJz5YEwj/yjyaJ3pL2Z8Q=","content/lessons.js":"sha256-RSluDrOPYS3WTV9DEyZ0HXpF2rZhjdYP3gNW/oupI+I=","content/skills.js":"sha256-66AT7IfA6MVhb1o7OaWhwDfMvR5ezpt8cyf0ThLHyPQ=","content/standards.js":"sha256-9iq0u+QVG+mWhclmGwL3ATKredgK8GlborQpMjYanKA=","exam.css":"sha256-zHmav7DHyvzrPGgqmVgPXRwW5sAondCP1A4zsiUJMAk=","exam.js":"sha256-yE27wGQFZ1pKdI1yk1UrvWLz16YSbFblqbmcAk1N8oE=","guide.js":"sha256-pjOtgeWIUH7J8axRxgZ8sUGNhM1USqr62gI/oxKBYas=","icon-192.png":"sha256-N0/cryUgGdyyYdY0FpTn0/qxamLDMeUjgFc4bo2swcs=","icon-512.png":"sha256-3vqBB75FX/a7qfH/V8zWChpu42wgfmi+C7tyjePOXOU=","index.html":"sha256-ONJztZ3gqERO7ZkFM2GmsNoHbpMcXuICSSATDImGbTE=","language.js":"sha256-bZlZBucT+OZkTIpeZerT7bEHv1/M1awotaLUHj4a8rI=","manifest.webmanifest":"sha256-37aKST1uvkpc4lApgjXOfCNxO8KvVtKegvYn8L9ThMo=","objectives.js":"sha256-Ywnjg3ud/AXK5PeU5C6Vvb6Ty6aSf97LjsPttWbCq6g=","planner.js":"sha256-nn885RBSqbqtb2Y4xl/J8/1qFID6XAAMcARpBIcWdGk=","topical.js":"sha256-iyv0Eei4DIjIH/KEW6CJOyjls39FzHGlgpl0H9m75uk=","training.js":"sha256-BaEpHJf9IiU4GTcA4YXuhVLf9Dw/HI1k4eoK28LecyI=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54="};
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
