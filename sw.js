const C="ncl-v5",FILES=["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
/* Network first, but give up after 2.5 s so a weak gym signal never blocks the app */
self.addEventListener("fetch",e=>{if(e.request.method!=="GET")return;
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==="opaque"){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c)).catch(()=>{});}return r;});
  const hit=()=>caches.match(e.request).then(r=>r||(e.request.mode==="navigate"?caches.match("./index.html"):undefined));
  e.respondWith(new Promise((ok,no)=>{const t=setTimeout(()=>hit().then(r=>r&&ok(r)),2500);net.then(r=>{clearTimeout(t);ok(r);},x=>{clearTimeout(t);hit().then(r=>r?ok(r):no(x));});}));
});
