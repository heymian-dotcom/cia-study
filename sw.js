
'use strict';
// Run node scripts/release.cjs after changing any of the offline files.
const REVISION = 'a363f97c9dc2f91d';
const UI_BUILD = 'd7fae08889a5cf55';
const CACHE_PREFIX = 'cia-study-pwa-';
const CACHE_NAME = CACHE_PREFIX + 'v7-' + REVISION;
const ASSETS = {"adaptive.js":"sha256-HL0toPhFflpMMmWaJW7eWJp2ZgDrQkaCVlITBBKf0cI=","ai-page.js":"sha256-heGj1AUxvRyyZopK6Dx1pxtqyivalC8osu857kFkoSI=","ai-team.js":"sha256-jZeSUHIB4aqphCaUyCatjQChQTip5S+kYbu60BrFEpA=","ai.js":"sha256-e8icF61tHqiAf5D8sepFXuWL44o0yDFDQ5JsW4aZARA=","apple-touch-icon.png":"sha256-XahGxX9xr2lqZdZ637zuHq20LeklLtkk/ces3//6gVo=","bank/diagnosis.js":"sha256-+tFej2XbU6YlwJ8bfqkFvSLGOsQPdZBA0dXOB+RSLlI=","bank/part1.js":"sha256-5Xt5A3hgP4+R7UkkOrk2Vy7E6W38dhadMJ7tfUoAfnA=","bank/part2.js":"sha256-uns2dz+NbwdTCxe5eV83r6S58+nqgpwnAilYnK8PL3Q=","bank/part3.js":"sha256-IFkCO4Q6CPaBcuWOIZCif5ubljYNO1jBVZECln/ofQA=","bank/reinforcement.js":"sha256-wl/82rgsVsb7tYK+ncdNO2Ope1+hqZGqDyxEStF8CcM=","board.js":"sha256-IsnOLxFJOhD1QeW1wp1p7Cf7beMUtn7g2bLdheoC8jw=","calculator.js":"sha256-t+vh2JhHZ6S2TAltL9wI6gwVrirpQKqJj/dV+eK1Y10=","calendar.js":"sha256-e9bI5p0BhBA/Tz120Nz+ZjJzXOFAtsLi+pLbjqPPKs4=","coach.js":"sha256-t5DdJRANSlLzrrS5D1SOt3aEUFP0HUAm4MRPFXVavwA=","content/applied.js":"sha256-0degvqVsS1IvBIjcckiiLjoClz4iSeERxG9GKLA6jKk=","content/cases.js":"sha256-Pp41wSDVZgFbJftTczaqzdz073yHkcJQzc068i2bQEk=","content/decisions.js":"sha256-HObf+erpOYN9ifgb4nj+H5AUj8bsDNnVBztQ7nBZAAc=","content/explanations.js":"sha256-c49+PDJhcupg5j45QvWihmaNoCLHJNI1RsH/mSPidGU=","content/flashcards.js":"sha256-+P5CHiQmpW1nJRfnW8DIi6vAn4OEox7ZGxNbY0dmTP4=","content/foundation.js":"sha256-mHPqqWezVNKXpXJ9Yr0awhAj8J3MpHu9d/Ymiskb7bU=","content/japanese.js":"sha256-pZufKw/UNq+4lF+yxkAU4E2VGuFQBPj0cwtEvC4UK8E=","content/lessons.js":"sha256-ZOyDJzgNrerj6Zka1YBnXD/Vf9GkU5gHU6/M+3VkkFY=","content/methods.js":"sha256-F2NgpV64qrgy2ZQKNTSQRfoDR29ohPuPOCfCHE0JJTg=","content/path.js":"sha256-P8gUccnBB1FG7VMKtmCPQPn2aY/D0j7cfSufNVRP2Wo=","content/scenes.js":"sha256-DK9r8GYk5ICG5cwxWxmTb8ZhL4eDMaLikO2hzA5+zQk=","content/skills.js":"sha256-aeUldvZUJ//7EUzWbYujKkGhrG/gtPFgiebeVEYF4jk=","content/standards.js":"sha256-8g3BwShJthJFxtS+0KjupBtheFPy+/JT0l9hUA21EOc=","exam-room.css":"sha256-qlAQXE4sldM3ivlCe261RLtZ4yEIE2wVoblR47ftD/8=","exam-room.js":"sha256-sNoBRok9LwP/pzeVGKB4iLR0GtQIMfvJ6l5E/pVfHWk=","exam.css":"sha256-KjoOrKrRidcKih89BBgXVAUAvz3p1byheDIz0FNJLGQ=","exam.js":"sha256-13TLPmLLgtgIyJihf/WW8IX1WEOYTJvFus4mVKlH0FM=","guide.js":"sha256-cKXbuxvRJo3FaLw3HylvGQH2PQmLi1Bdd8jSj8n+r94=","icon-192.png":"sha256-mvsVtYBSNRH7iQtuPW+n7zkS41HkEQY3nrxZUS1AZp8=","icon-512.png":"sha256-T5bZvGObJaTYTCx934XXJsi/sZp06yhoZfIbXMGMxBA=","index.html":"sha256-f39keDc5+lEHT1JBvgUwjjXf6v7alqsM3puOYZXVaIQ=","japanese.js":"sha256-x1CR29lLv6SLKcZq6KSuG9KjGz+BKgP2DK87M6Ct3V4=","language.js":"sha256-6qlIjQeHispe0x3ZBbHM32TQz/53EbBVsGXd4+bot8s=","lock.js":"sha256-QnDuBbnunb8SFWo+3FlhQ4OwgUdEvROP6WOLoHiduhY=","manifest.webmanifest":"sha256-TZiBsmQrxzMIQEdCXH3NeAlPnugVDREKdhfSCtiAodU=","notebook.js":"sha256-J1XeRjhL1PdK2PVnknSsy8ajAhV5p93ttBlX5pWB4DE=","objectives.js":"sha256-hbWSLAQFOXpEBonBVksddyWzTk/whbtmd/x9q0jgjkQ=","offline.js":"sha256-swehtmXbNnoEjPCYVlnpphjkkpVY8EwdsW/NNfjeh4s=","path-view.js":"sha256-qDD/MvBEFqZCHP6Ep+SmgymBxlzYS9ge6b2tMarUv7A=","path.js":"sha256-yVOuU+BL+PPbr/qyW89fA1ichMIlb2nMDSI/6tLzceQ=","phone.css":"sha256-QXaf//tEk5wFg0UrX0d6a1qpX8OCEN1nG878UYUIk+k=","plan-view.js":"sha256-NMS0QW0ktVweLNjyOXW885vFBD883VhXB/SxbdKGesE=","progress.js":"sha256-Y7Pbs9PbVnpWy7Q9iiOMqqg2svnIZX+xOxTfhJ04dKY=","reader.js":"sha256-qkhVlQ+aVPOspiS6vgoGV41W56ZzDYzLbTK5seDKI18=","review.js":"sha256-77YbLucyUhyk9DI8/SeetoUsscbSyUVhXArhezX4xOs=","rounds.js":"sha256-w3Gscqts/vrqrW7Qhkv+8q4rtGDBD+FXVDchQASQaa0=","splash/1170x2532-dark.png":"sha256-Yu1FZlHc1ftpNcCGqLTfZJObZ4gebnw0RwbBDVS988Y=","splash/1170x2532-light.png":"sha256-L0ZrwskmlwmM86Q9fVLV1/IZjAw3KFX1/5peC+Faweo=","splash/1242x2688-dark.png":"sha256-/Pprt567CkBeoP3VBEZBH3fIND+SLZPllrpzpwRsS8o=","splash/1242x2688-light.png":"sha256-iX/o7Gf0zj9RWo642G+Sq7WRV4aMdXLmXMPHA/fD46Y=","splash/1284x2778-dark.png":"sha256-4P0Zm7mWhljVhUzrecy25i//4dBGrE+biVb8jABo+fc=","splash/1284x2778-light.png":"sha256-tfY/q6ccEQD91JSiS9uQIgWFf67pfMzdr4QsHK8MouI=","splash/1290x2796-dark.png":"sha256-FIv0ZOwf9pxLYet218pDzfDsyAaTq5k4juEX5XerieQ=","splash/1290x2796-light.png":"sha256-Qex6HRwqoUYGoFnGcxPvmhkfp7qKdPaJDOcv9h/RCWI=","splash/1320x2868-dark.png":"sha256-r9d1kSWK9T59VEn3uB9JshQmkxUWGrtGKpQESsikoIE=","splash/1320x2868-light.png":"sha256-V+dtF6Di352cPTwdrC4Vm+zxPXh+R7NsAZ8l/dYdPRM=","study.css":"sha256-Ax4SjQ/LCXhLpeNYWrjLx7QVECYQa+9rHUNQ5bScHUQ=","terms.js":"sha256-LXQZwt1QXveOvj7DQL3IHUkGMxrE/zGWTSZEvlWhNW0=","topical.js":"sha256-+oChNYs67/MS36aHDDYMitNsIf1bCrkRXdNdKUfKuG8=","training.js":"sha256-Sa087Tjx4HSkXhfwoFf/2DFt5X5R1GD4moAxzkHD4pY=","tutor.js":"sha256-0Jqhd6omMvqDhj+alTkxdvvxXD/JAtjQRNUaCpv+btA=","vendor/opencc.js":"sha256-lbBKvxNtnCgmN3O7fTV+rIC3lU0QHv0jxNCcc309N54=","workbook.js":"sha256-28fmW/YQie1wHDxjh2+CKp1ceuYanhTxPa+MLCixaa0="};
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
