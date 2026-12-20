
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = '938d5f7304d6db21';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-BSyaclpSi43CIquf00oRZ95AcpBzHnVoSU4oAoosg3s=","apple-touch-icon.png":"sha256-GBMiCtw59eGV5tpx5Z9nMYYjeGg1D6Geb1DpHfXzniU=","bank/diagnosis.js":"sha256-Nx6lW3eSbMUz8spVe6k0e/j8Tv76HJqDys1UX+hBs9U=","bank/part1.js":"sha256-64rASoqdZHuRJyEu26o0Eaf2BFK4FspD96C2fbRr05s=","bank/part2.js":"sha256-QPkWvtCVgLcapXFrWlOPsGCglPyu8Nw7VPxUlcbcxZk=","bank/part3.js":"sha256-kFBsWRDHMVwr6lh08r1WPCeE/WixX/W5In9/ZqAMVZQ=","bank/reinforcement.js":"sha256-aQi3HKWm7rtY9GRYE6OYWqr6WR5V/oosU/ZlaQI5CSw=","board.js":"sha256-URN98O/nX/jK8Qz7rInEIGn4GcHPxpFGvm/xaqAHycw=","calculator.js":"sha256-p+JP3buIyaVioFeZgKiO6TampzytV9MsXEpLyw2vDnA=","calendar.js":"sha256-8PTeVmNK+TZFOFdIB+rAwloO3VhHASANd7ecTxbVKFw=","coach.js":"sha256-5NGGa28ls63ZL/GvfFr9sh/N4C2CNzen9tEjXAJyEqI=","content/applied.js":"sha256-WZ3MXfV/iSCLy6RYBY0FDXe40ukcZaqTD7h2h8t+FhM=","content/cases.js":"sha256-gB7Ezcn0/5BDHzoZnUUXDTVZVtrmnmZ0A14jS11WQeA=","content/decisions.js":"sha256-IlI6Nol3DdzdDEfGjQdWTz32D2B4/i4h9X/Ex4rDhJA=","content/flashcards.js":"sha256-+P5CHiQmpW1nJRfnW8DIi6vAn4OEox7ZGxNbY0dmTP4=","content/foundation.js":"sha256-Quvr9qOWk3z/j5i9/AzC9z6ALeNIPiv7jn+YYWWpY3o=","content/lessons.js":"sha256-Njl0x2ck4ag0A2xari8sesadPePm0BkNISVqZEo2wdQ=","content/skills.js":"sha256-z6q1Ejge/r79VdM137Id6TIt5hK6zbhA4+pIGdPgmRk=","content/standards.js":"sha256-CborqD2bqk3PxHdEJTD2ADzEw77a4JVZyPkQw+F7BNE=","exam.css":"sha256-MIt/if+tJ+MfvVKILJX5kgnT7J9lTj88Ht9CUHsE6UM=","exam.js":"sha256-htT6NHdAMkPgWk3DexYwG9d4kEFwNABUFwGjmVrxmI8=","guide.js":"sha256-5mgrkBXyIWX767mP+ZLLxic8bGvS671CUYfYaypLdik=","icon-192.png":"sha256-N0/cryUgGdyyYdY0FpTn0/qxamLDMeUjgFc4bo2swcs=","icon-512.png":"sha256-3vqBB75FX/a7qfH/V8zWChpu42wgfmi+C7tyjePOXOU=","index.html":"sha256-bj/zauR5XyVxVZHB3UwaXDl8M/jzZJZs5dgUPP/G0t4=","language.js":"sha256-jUM624Ahdn9281fYbVe7qUWjcphRL4nXqmDkl+cGRzY=","manifest.webmanifest":"sha256-UfkFbjERwTgYymlZAq5KglI7YnJX2JRJ/ykscNGotCw=","notebook.js":"sha256-85ESgrzPIPN9TGTWxdnddSLSHSo2nPOe2Hm5TPa1Nno=","objectives.js":"sha256-mQcFU+CUNTRS1ceJ3EDfcQrWKpHjfsmoMJ010nPrSi8=","planner.js":"sha256-I/3la1CJfoKpQiTbtJDxk8Blc+OODEXOPdmhvP05kKo=","progress.js":"sha256-rYD6O7pOMBspM23NaMo1xUlXg4ZO1h0UXAuoRXJeMTo=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-16/iLIxs9vaec5VsnD/cWPpqmK1ADXJbAFJBYce6ZCs=","terms.js":"sha256-MF5jdcyV1vVS2FwQtSG+aJJnelY3irM5osMKZoa3c/k=","topical.js":"sha256-iyv0Eei4DIjIH/KEW6CJOyjls39FzHGlgpl0H9m75uk=","training.js":"sha256-2QkCu1C0jNzsb+kudE4uT+JhbeDHLHEe7RvUdH4NZxc=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54="};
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
