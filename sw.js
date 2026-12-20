
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = 'f2a3683f856cd1aa';
const UI_BUILD = '1b329c13bef5816c';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-HL0toPhFflpMMmWaJW7eWJp2ZgDrQkaCVlITBBKf0cI=","apple-touch-icon.png":"sha256-GBMiCtw59eGV5tpx5Z9nMYYjeGg1D6Geb1DpHfXzniU=","bank/diagnosis.js":"sha256-KX+TLu+qnqtbgMRMgC4fx8O8N9nk0PAJZXeYwbvOhQ0=","bank/part1.js":"sha256-YPuAjjw23lg1tOAgfYEXfWkVRS6kUm+E1crb0NjpM+I=","bank/part2.js":"sha256-U+pR/pfDXRpLM+/Z4EcdzTtABNZ7AKpianoX5/8jIJc=","bank/part3.js":"sha256-S1PhaUh2ARyO/RUSG1GMO/BHyAsl50KLYMTrucB2PEE=","bank/reinforcement.js":"sha256-iXwmQt3AeJMz0TLbT0WFYxgua8mBswtNsPkNomgRBJw=","board.js":"sha256-kWmewA7OmSi0DWeiuSyrWWo7lY162C+cHJQ5DiQiXT0=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-IQV0K9JMANpzXMJc41DR79xYDmEJ8/gAI3WodAv6/Wk=","coach.js":"sha256-5NGGa28ls63ZL/GvfFr9sh/N4C2CNzen9tEjXAJyEqI=","content/applied.js":"sha256-mkKTK0oOkJSxfFO/TLRpn5M84J6StKSTKXGDS3EP6Fw=","content/cases.js":"sha256-JekzZSa3y3X2z5O39XJHkObvNmG6RiS4C/SXTbVfivg=","content/decisions.js":"sha256-Fs1zjMSpxt+3Tbgq3AVqcgT2FOlyYcfVy77k9wOZGiA=","content/explanations.js":"sha256-gXkbxijsvFF8TzoCeTcSJJ2twS4NcKknWRYQXXmvHrU=","content/flashcards.js":"sha256-+P5CHiQmpW1nJRfnW8DIi6vAn4OEox7ZGxNbY0dmTP4=","content/foundation.js":"sha256-/48F5SWhFjA8M80iYaHH6bVlfUWN31CzWr6YeU9PyrY=","content/lessons.js":"sha256-trderHy2SH9NBoRjKacK0355aJF6r+U0Z6Kg4B8v5mw=","content/skills.js":"sha256-nvbauZtoTy5A1R276lWoNFlpuCL8+c8AkPItBr8HTgE=","content/standards.js":"sha256-CborqD2bqk3PxHdEJTD2ADzEw77a4JVZyPkQw+F7BNE=","exam-room.css":"sha256-AmvHp1s/+fwkZgBg0yAl3TcjRNFW8MImWSRZS98SbGM=","exam-room.js":"sha256-YyyJ8NUcFR+2hubpMRuCPI1rJdolQd2D4eNuaxkvUWE=","exam.css":"sha256-MIt/if+tJ+MfvVKILJX5kgnT7J9lTj88Ht9CUHsE6UM=","exam.js":"sha256-WJlmRr5jq4msROFo/8GUn7QjMtiTi51U7jj7fbbxiKw=","guide.js":"sha256-5mgrkBXyIWX767mP+ZLLxic8bGvS671CUYfYaypLdik=","icon-192.png":"sha256-N0/cryUgGdyyYdY0FpTn0/qxamLDMeUjgFc4bo2swcs=","icon-512.png":"sha256-3vqBB75FX/a7qfH/V8zWChpu42wgfmi+C7tyjePOXOU=","index.html":"sha256-4ZVoCwl1U8a4kDhDZnpuH9x5dut3p+zSYMkLtLrCczs=","language.js":"sha256-jUM624Ahdn9281fYbVe7qUWjcphRL4nXqmDkl+cGRzY=","manifest.webmanifest":"sha256-UfkFbjERwTgYymlZAq5KglI7YnJX2JRJ/ykscNGotCw=","notebook.js":"sha256-85ESgrzPIPN9TGTWxdnddSLSHSo2nPOe2Hm5TPa1Nno=","objectives.js":"sha256-wrf8zTxO8eY0TDKQsz/T81mca3t/t0WT2F1PvL9lViE=","offline.js":"sha256-swehtmXbNnoEjPCYVlnpphjkkpVY8EwdsW/NNfjeh4s=","plan-view.js":"sha256-4VstIYdXrWOSeyvntZJDv2QVPyJ3fAy/O1Rh3fADF9M=","planner.js":"sha256-I/3la1CJfoKpQiTbtJDxk8Blc+OODEXOPdmhvP05kKo=","progress.js":"sha256-rYD6O7pOMBspM23NaMo1xUlXg4ZO1h0UXAuoRXJeMTo=","review.js":"sha256-dnvWyNqX0cK/umI5OYgNwHLca6NBT72rLPfayk9Wi38=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-OLEtSaXa/ixHkx7gmBqFmPTIkY70R99kzQ3BG5QOKNY=","terms.js":"sha256-MF5jdcyV1vVS2FwQtSG+aJJnelY3irM5osMKZoa3c/k=","topical.js":"sha256-/zvw8+Jy40ehAltRjSYqCCxfGaD08eHvy6piSxsRgJg=","training.js":"sha256-Lbh7PGPf9QJH77F0KzZRocx8/AWbja0RlUXBFb3Pj/o=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-7I7od3ChFgdl3GeV7a31b1V+xl4V0CTbbHyp4mEv198="};
const root = self.registration.scope;
const index = new URL('index.html',root);
const urls = new Map(Object.entries(ASSETS).map(([path,integrity]) => [new URL(path,root).href, integrity]));

const shellRequest=([url,integrity])=>new Request(url+'?shell='+REVISION,{
  cache:'reload',credentials:'same-origin',integrity
});
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    // Cache.addAll is transactional. An unavailable question file must not
    // evict a previous working release or install a partial one.
    const existed = await caches.has(CACHE_NAME);
    const cache = await caches.open(CACHE_NAME);
    const requests = [...urls].map(shellRequest);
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

// Report only the installed static shell. No notebook or sync data enters
// the worker. A cache name alone does not mean installation has succeeded.
self.addEventListener('message',event=>{
  if(event.data?.type==='CIA_ACTIVATE'&&event.source?.url?.startsWith(root)){
    event.waitUntil(self.skipWaiting());
    return;
  }
  if(event.data?.type!=='CIA_CHECK_OFFLINE'||!event.ports?.length)return;
  event.waitUntil((async()=>{
    let complete=false;
    const repair=event.data.repair&&event.source?.url?.startsWith(root);
    if(repair||await caches.has(CACHE_NAME)){
      const cache=await caches.open(CACHE_NAME);
      const entries=new Set((await cache.keys()).map(req=>req.url));
      const missing=[...urls].filter(([url])=>!entries.has(url+'?shell='+REVISION));
      complete=!missing.length;
      if(!complete&&repair){
        // Only fetch missing immutable files. An integrity mismatch leaves
        // previously verified entries intact. This never touches localStorage.
        try{await cache.addAll(missing.map(shellRequest));complete=true;}catch{}
      }
    }
    event.ports[0].postMessage({complete,revision:REVISION,assets:ASSETS,build:UI_BUILD});
  })());
});
