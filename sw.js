/* My Gym – offline: de app en lettertypes worden bewaard zodat hij ook zonder internet opent.
   Eigen bestanden: eerst het netwerk (altijd de nieuwste versie, zonder HTTP-cache), na 3,5 s of zonder internet de bewaarde versie.
   De update-check (?u=...) en externe diensten (Firebase, Open Food Facts) gaan altijd rechtstreeks naar het netwerk. */
const C='mygym-v2';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.json','./icon-180.png','./icon-512.png'])).catch(()=>{}))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(u.origin!==location.origin&&!font)return;
  if(u.searchParams.has('u'))return;
  if(u.pathname.includes('/ski/'))return; // Ski Coach heeft een eigen service worker
  if(font){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(x=>{const cp=x.clone();caches.open(C).then(c=>c.put(r,cp));return x})));return}
  const fromCache=()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
  e.respondWith(new Promise(res=>{let done=false;const fin=x=>{if(!done&&x){done=true;res(x)}};
    const t=setTimeout(()=>fromCache().then(fin),3500);
    fetch(r,{cache:'no-cache'}).then(x=>{clearTimeout(t);if(x&&x.ok){const cp=x.clone();caches.open(C).then(c=>c.put(r.mode==='navigate'?'./index.html':r,cp))}fin(x)})
      .catch(()=>{clearTimeout(t);fromCache().then(m=>{if(m)fin(m);else if(!done){done=true;res(Response.error())}})})}))});
