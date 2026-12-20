const prefix='cia-study-pwa-'+self.location.pathname+'-',key=prefix+'0dbb474dfc5e6a';
const files=['./','./index.html','./zh-hk.html','./zh-cn.html','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./manifest.webmanifest'];
const known=files.map(s=>new URL(s,self.location.href).href);
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    // Never cache identity redirects or an authentication gateway.
    await Promise.all(known.map(async url=>{
      const response=await fetch(url,{cache:'reload'});
      if(response.ok&&!response.redirected&&response.type==='basic'){
        if(/(?:\.html|\/)$/.test(url)&&!(await response.clone().text()).includes('id="dataset"'))return;
        await cache.put(url,response);
      }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==key).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const r=event.request;
  if(r.method!=='GET'||r.cache==='no-store'||r.headers.has('authorization')||!known.includes(r.url))return;
  event.respondWith((async()=>{
    const cache=await caches.open(key);
    const local=await cache.match(r);
    return local||fetch(r);
  })());
});
