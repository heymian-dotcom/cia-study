
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = '7414394ca3a96a1c';
const UI_BUILD = 'f5ad0efc04b397fd';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-HL0toPhFflpMMmWaJW7eWJp2ZgDrQkaCVlITBBKf0cI=","apple-touch-icon.png":"sha256-GBMiCtw59eGV5tpx5Z9nMYYjeGg1D6Geb1DpHfXzniU=","bank/diagnosis.js":"sha256-8927sXgD1odxxhIno/uUrwgKMDJrSy+jNBRq6IcfOdw=","bank/part1.js":"sha256-BNKpLvgkASlHllPtzjK0OT5rdydvvLmgmFOALGJP5BQ=","bank/part2.js":"sha256-4KsYuEqYfe+N2avFroy+Mg8G7Pep+v9MIwDbhWBTjz4=","bank/part3.js":"sha256-sWtiBU6FhsWsG+9MvwvFpV5dBrmC+7aXdudhhBPve8I=","bank/reinforcement.js":"sha256-7SMEOOyQhhfL+Xrp0iiUx3LND3hwdz0Jqj1Llv8djOA=","board.js":"sha256-kWmewA7OmSi0DWeiuSyrWWo7lY162C+cHJQ5DiQiXT0=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-IQV0K9JMANpzXMJc41DR79xYDmEJ8/gAI3WodAv6/Wk=","coach.js":"sha256-5NGGa28ls63ZL/GvfFr9sh/N4C2CNzen9tEjXAJyEqI=","content/applied.js":"sha256-wzZgqXRNPxelwXzC1s1h1EPv8len21aGhaGZtcXlPJY=","content/cases.js":"sha256-pbluC6XY+iMaGyEm3jgs8rIbfapV5fXsbW6D0WNvZBI=","content/decisions.js":"sha256-HObf+erpOYN9ifgb4nj+H5AUj8bsDNnVBztQ7nBZAAc=","content/explanations.js":"sha256-USEoptle+KDv2wwEEUIJUt+hkNUatQi8Oi1McXrkGgU=","content/flashcards.js":"sha256-+P5CHiQmpW1nJRfnW8DIi6vAn4OEox7ZGxNbY0dmTP4=","content/foundation.js":"sha256-fp0PXPUgugf+sRPTUGGfE1i1VvU1p0rQFl225dwKmFQ=","content/lessons.js":"sha256-xO0ldflxafkCpQLG2Ffkx86GUFXQnbrKbbOqeyJFlT4=","content/methods.js":"sha256-F2NgpV64qrgy2ZQKNTSQRfoDR29ohPuPOCfCHE0JJTg=","content/skills.js":"sha256-aeUldvZUJ//7EUzWbYujKkGhrG/gtPFgiebeVEYF4jk=","content/standards.js":"sha256-IMPo4UuwdFEqsCD9RXndjQHJ6N2/uzt9T6zoHnYPBe8=","exam-room.css":"sha256-AmvHp1s/+fwkZgBg0yAl3TcjRNFW8MImWSRZS98SbGM=","exam-room.js":"sha256-YyyJ8NUcFR+2hubpMRuCPI1rJdolQd2D4eNuaxkvUWE=","exam.css":"sha256-MIt/if+tJ+MfvVKILJX5kgnT7J9lTj88Ht9CUHsE6UM=","exam.js":"sha256-WJlmRr5jq4msROFo/8GUn7QjMtiTi51U7jj7fbbxiKw=","guide.js":"sha256-9tWlCFAxgYlgsbDnG2vA9sWM0hx3CUw8Ta3oa4wRd28=","icon-192.png":"sha256-N0/cryUgGdyyYdY0FpTn0/qxamLDMeUjgFc4bo2swcs=","icon-512.png":"sha256-3vqBB75FX/a7qfH/V8zWChpu42wgfmi+C7tyjePOXOU=","index.html":"sha256-V5DqzH8zDdS9UcPr+ZSRLa0JT+lDI3dTzL7oLf626G8=","language.js":"sha256-jUM624Ahdn9281fYbVe7qUWjcphRL4nXqmDkl+cGRzY=","manifest.webmanifest":"sha256-UfkFbjERwTgYymlZAq5KglI7YnJX2JRJ/ykscNGotCw=","notebook.js":"sha256-85ESgrzPIPN9TGTWxdnddSLSHSo2nPOe2Hm5TPa1Nno=","objectives.js":"sha256-ppplPGKz0E2zOk1UTxQkyxangk4b4rd7BlKZ6eKiVyQ=","offline.js":"sha256-swehtmXbNnoEjPCYVlnpphjkkpVY8EwdsW/NNfjeh4s=","plan-view.js":"sha256-4VstIYdXrWOSeyvntZJDv2QVPyJ3fAy/O1Rh3fADF9M=","planner.js":"sha256-I/3la1CJfoKpQiTbtJDxk8Blc+OODEXOPdmhvP05kKo=","progress.js":"sha256-rYD6O7pOMBspM23NaMo1xUlXg4ZO1h0UXAuoRXJeMTo=","reader.js":"sha256-bBpBZiMDINzu6oo3qEXdXekXk6tpv1oOTBgRd7qLngQ=","review.js":"sha256-qOUKzZQXiZsysI46X+ZzrIvW4IJzWUqbxB9R1UTpAho=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","study.css":"sha256-FFCEyxKez4/YDV3cnXLVzOEfIq/9xEnEjKPOCgfAWBw=","terms.js":"sha256-MF5jdcyV1vVS2FwQtSG+aJJnelY3irM5osMKZoa3c/k=","topical.js":"sha256-/zvw8+Jy40ehAltRjSYqCCxfGaD08eHvy6piSxsRgJg=","training.js":"sha256-KOHWp08jHQ4fiHPOVfMfcqR5YPXkHfnII+e5OjGiVGg=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-qSnLbaDBzfr1kE21VAXvDAXz/AagGoDVH46wXTyHeMo="};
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
