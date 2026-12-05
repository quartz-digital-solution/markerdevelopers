const BASE=new URL('./',self.location.href);
const PREFIX='marker-'+BASE.pathname+'-';
const CACHE=PREFIX+'v18';
const FILES=["./index.html", "./gallery/index.html", "./policy/index.html", "./contact/index.html", "./projects/index.html", "./privacy/index.html", "./enquiry/index.html", "./about/index.html", "./services/index.html", "./dream-nest/index.html", "./projects/view/index.html", "./projects/tirur/index.html", "./projects/midtown/index.html", "./projects/magic/index.html", "./projects/machingal/index.html", "./site.webmanifest", "./assets/style.css", "./assets/logo.png", "./assets/icon-192.png", "./assets/app.js", "./assets/logo-white.png", "./assets/data.js?v=17", "./assets/icon-512.png", "./assets/project-defaults.js", "./assets/projects.js", "./assets/gallery-defaults.js", "./assets/gallery.js", "./assets/residence-1.webp", "./assets/residence-2.webp", "./assets/residence-3.webp", "./assets/residence-4.webp", "./assets/residence-5.webp", "./assets/residence-6.webp", "./assets/residence-7.webp", "./assets/residence-8.webp"].map(p=>new URL(p,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith(PREFIX)||k==='marker-v1'&&BASE.pathname==='/')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==BASE.origin||!new URL(e.request.url).pathname.startsWith(BASE.pathname))return;
 if(/\/(?:api|admin|developer)(?:\/|$)/.test(new URL(e.request.url).pathname))return;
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
