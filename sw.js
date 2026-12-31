// Offline cache for the app. build.py fills in V (changes with every release) and PICS (pictures shown on the lists).
const V='pplul-73320048';
// The 3D model is big and rarely changes: it has its own cache, which survives new releases. Its files carry ?v=hash.
const D3='pplul-3d',PICS=["3d/thumbs.webp?v=3aeb400c","3d/body.webp?v=b9986ce9"];
const FONTS=['barlow-400-latin-ext','barlow-400-latin','barlow-500-latin-ext','barlow-500-latin','barlow-600-latin-ext','barlow-600-latin','barlow-700-latin-ext','barlow-700-latin','barlow-condensed-600-latin-ext','barlow-condensed-600-latin','barlow-condensed-700-latin-ext','barlow-condensed-700-latin'].map(f=>'fonts/'+f+'.woff2');
const FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png','apple-touch-icon.png',...FONTS];
const big=async(url,e)=>{
  const c=await caches.open(D3),hit=await c.match(url);if(hit)return hit;
  const res=await fetch(url);
  if(res.status===200){
    const path=new URL(url).pathname,save=c.put(url,res.clone()).then(async()=>{for(const k of await c.keys())if(new URL(k.url).pathname===path&&k.url!==url)await c.delete(k)}).catch(()=>{});
    // the page gets the data as it comes (progress bar), the copy is stored alongside
    if(e.respondWith)e.waitUntil(save);else await save;
  }
  return res;
};
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))).then(()=>Promise.all(PICS.map(u=>big(new URL(u,location.href).href,{}).catch(()=>{})))).then(()=>self.skipWaiting()))});
// Other apps on this address keep their own caches: only this app's old ones go.
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('pplul-')&&k!==V&&k!==D3).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  if(new URL(r.url).pathname.includes('/3d/')){e.respondWith(big(r.url,e));return}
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
