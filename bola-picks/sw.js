/* Bola app service worker: keeps the app shell available offline */
const V='bola-picks-v10';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','../bola-app/engine.js','../bola-app/history.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!(u.pathname.includes('/bola-picks/')||/\/bola-app\/(engine|history)\.js$/.test(u.pathname)))return;
  // network first, so updates arrive straight away; cached copy when offline
  e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
