/* Ski Coach – offline: eerst het netwerk, na 3,5 s of zonder internet de bewaarde versie.
   Kaarttegels en zoekdiensten gaan altijd rechtstreeks naar het netwerk. */
const C='skicoach-v2';
const SHELL=['./','./index.html','./manifest.json','./icon-180.png','./icon-512.png','https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C&&k.startsWith('skicoach')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const lib=u.hostname==='unpkg.com'||/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!lib)return;
  if(u.searchParams.has('u'))return;
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));return x})));return}
  const fromCache=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
  e.respondWith(new Promise(res=>{let done=false;const fin=x=>{if(!done&&x){done=true;res(x)}};
    const t=setTimeout(()=>fromCache().then(fin),3500);
    fetch(r,{cache:'no-cache'}).then(x=>{clearTimeout(t);if(x&&x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'./index.html':r,cp))}fin(x)})
      .catch(()=>{clearTimeout(t);fromCache().then(m=>{if(m)fin(m);else if(!done){done=true;res(Response.error())}})})}))});
