// Offline cache for the app. Bump V when files change.
const V='pplul-1';
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png','fonts/barlow-400-latin-ext.woff2','fonts/barlow-400-latin.woff2','fonts/barlow-500-latin-ext.woff2','fonts/barlow-500-latin.woff2','fonts/barlow-600-latin-ext.woff2','fonts/barlow-600-latin.woff2','fonts/barlow-700-latin-ext.woff2','fonts/barlow-700-latin.woff2','fonts/barlow-condensed-600-latin-ext.woff2','fonts/barlow-condensed-600-latin.woff2','fonts/barlow-condensed-700-latin-ext.woff2','fonts/barlow-condensed-700-latin.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit||c.match('index.html'));
    return hit||net;
  }));
});
