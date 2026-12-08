const BASE=new URL('./',self.location.href);
const PREFIX='marker-'+BASE.pathname+'-';
const CACHE=PREFIX+'v23';
// Keep installation lightweight. Gallery thumbnails and full-size images
// are cached on demand, never downloaded as a mandatory offline bundle.
const CORE=['index.html','site.webmanifest','assets/style.css?v=23','assets/app.js?v=23','assets/data.js?v=23','assets/logo.png','assets/logo-white.png','assets/icon-192.png','assets/icon-512.png'].map(p=>new URL(p,BASE).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith(PREFIX)||k==='marker-v1'&&BASE.pathname==='/')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const req=e.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==BASE.origin||!url.pathname.startsWith(BASE.pathname))return;
 // Do not cache admin HTML, admin JS, API requests or customer data.
 if(/\/(?:api|admin|developer)(?:\/|$)/.test(url.pathname)||/\/assets\/admin(?:[-.]|$)/.test(url.pathname))return;
 e.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  try{const result=await fetch(req);if(result.ok&&result.type==='basic'){const clone=result.clone();e.waitUntil(cache.put(req,clone).catch(()=>{}))}return result}
  catch{
   const exact=await cache.match(req);if(exact)return exact;
   const path=new URL(req.url);path.search='';path.hash='';
   if(req.mode==='navigate'){
    if(path.pathname.endsWith('/'))path.pathname+='index.html';
    const page=await cache.match(path.href);if(page)return page;
    return (await cache.match(new URL('index.html',BASE).href))||Response.error();
   }
   return (await cache.match(path.href))||Response.error();
  }
 })());
});
