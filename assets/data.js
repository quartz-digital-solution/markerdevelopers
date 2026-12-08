'use strict';
(()=>{
const base=new URL('../',document.currentScript.src);
const staticReview=location.protocol==='file:'||(location.protocol==='https:'&&location.hostname.endsWith('.github.io'));
const validId=v=>/^[a-zA-Z0-9-]{8,100}$/.test(v||'');
function visitor(){
 if(staticReview)return null;
 for(const name of ['localStorage','sessionStorage']){
  try{const store=window[name];let v=store.getItem('marker-visitor');if(!validId(v)){v=crypto.randomUUID();store.setItem('marker-visitor',v)}return v}catch{}
 }
 return null;
}
async function call(path,method='GET',body){
 if(staticReview)throw new Error('This GitHub Pages review is read-only. Connect the repository to Cloudflare Pages for enquiries and admin analytics.');
 let r;
 try{r=await fetch(new URL('api/'+path,base),{method,credentials:'same-origin',cache:'no-store',keepalive:path==='visit',headers:body!==undefined?{'Content-Type':'application/json'}:{},body:body!==undefined?JSON.stringify(body):undefined})}
 catch{throw new Error('Website service is unavailable. Check your connection and try again.')}
 if(!r.headers.get('content-type')?.includes('application/json'))throw new Error('Website service is unavailable. Please try again or call +91 90486 00040.');
 const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{status:r.status});return j;
}
window.Marker={call,base,visitor,staticReview};
})();
