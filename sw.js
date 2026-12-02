const BASE=new URL('./',self.location.href);
const PREFIX='marker-'+BASE.pathname+'-';
const CACHE=PREFIX+'v2';
const FILES=["./index.html", "./site.webmanifest", "./about/index.html", "./assets/apartment.webp", "./assets/app.js", "./assets/commercial.webp", "./assets/construction.webp", "./assets/detail.webp", "./assets/hero.webp", "./assets/house.webp", "./assets/icon-192.png", "./assets/icon-512.png", "./assets/interior.webp", "./assets/living.webp", "./assets/logo-white.png", "./assets/logo.png", "./assets/modern.webp", "./assets/office.webp", "./assets/style.css", "./assets/villa.webp", "./contact/index.html", "./gallery/index.html", "./privacy/index.html", "./projects/index.html", "./services/index.html"].map(p=>new URL(p,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith(PREFIX)||k==='marker-v1'&&BASE.pathname==='/')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==BASE.origin||!new URL(e.request.url).pathname.startsWith(BASE.pathname))return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const clone=r.clone();caches.open(CACHE).then(c=>c.put(e.request,clone));}return r;}).catch(async()=>{
  const exact=await caches.match(e.request);
  if(exact)return exact;
  const path=new URL(e.request.url);path.search='';path.hash='';
  if(e.request.mode==='navigate'){
   if(path.pathname.endsWith('/'))path.pathname+='index.html';
   const page=await caches.match(path.href);if(page)return page;
   return (await caches.match(new URL('index.html',BASE).href))||Response.error();
  }
  return (await caches.match(path.href))||Response.error();
 }));
});
