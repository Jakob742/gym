// Offline cache for the app. Bump V when files change.
const V='pplul-4';
const FONTS=['barlow-400-latin-ext','barlow-400-latin','barlow-500-latin-ext','barlow-500-latin','barlow-600-latin-ext','barlow-600-latin','barlow-700-latin-ext','barlow-700-latin','barlow-condensed-600-latin-ext','barlow-condensed-600-latin','barlow-condensed-700-latin-ext','barlow-condensed-700-latin'].map(f=>'fonts/'+f+'.woff2');
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png',...FONTS];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  if(r.mode==='navigate'){
    // Page: try the network first (fresh version), fall back to the cached copy after 3 s or offline.
    e.respondWith(caches.open(V).then(async c=>{
      const cached=await c.match('index.html');
      const net=fetch(r).then(res=>{if(res.ok)c.put('index.html',res.clone());return res});
      if(!cached)return net;
      return Promise.race([net.catch(()=>cached),new Promise(ok=>setTimeout(()=>ok(cached),3000))]);
    }));
    return;
  }
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res.ok)c.put(r,res.clone());return res}).catch(()=>hit);
    return hit||net;
  }));
});
