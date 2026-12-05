'use strict';
(()=>{
const source=document.currentScript.src, base=new URL('../',source);
// This exact GitHub Pages project is the hosted browser-only review build.
const hostedPreview=location.protocol==='https:'&&location.hostname==='quartz-digital-solution.github.io'&&base.pathname==='/markerdevelopers/';
const preview=hostedPreview||location.protocol==='file:'||['localhost','127.0.0.1','::1'].includes(location.hostname);
const scope=hostedPreview?'marker-markerdevelopers-':'';
const key=scope+'marker-v3-data', id=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const day=(date=new Date())=>new Date(date.getTime()+19800000).toISOString().slice(0,10);
function read(){try{return JSON.parse(localStorage.getItem(key))||{enquiries:[],visits:[]}}catch{return {enquiries:[],visits:[]}}}
function write(x){localStorage.setItem(key,JSON.stringify(x))}
function projectData(x){if(!Array.isArray(x.projects))x.projects=JSON.parse(JSON.stringify(window.MarkerProjectDefaults||[]));return x.projects}
function galleryData(x){if(!Array.isArray(x.gallery))x.gallery=JSON.parse(JSON.stringify(window.MarkerGalleryDefaults||[]));return x.gallery}
function visitor(){try{let v=localStorage.getItem(scope+'marker-visitor');if(!v){v=id();localStorage.setItem(scope+'marker-visitor',v)}return v}catch{return id()}}
async function request(path,method='GET',body){const r=await fetch(new URL('api/'+path,base),{method,credentials:'same-origin',cache:'no-store',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});if(!r.headers.get('content-type')?.includes('application/json'))throw Object.assign(new Error('Website service is not connected.'),{offline:true});const j=await r.json();if(!r.ok)throw Object.assign(new Error(j.error||'Request failed'),{status:r.status});return j}
// Demo-only password gate. Live requests continue to use server-side authentication.
// One preview session per browser and project, including separate admin pages and tabs.
// Never consulted for production API authentication.
const previewSessionKey=scope+'marker-preview-admin-session-v2', previewSessionDuration=12*60*60*1000;
let previewSessionExpiry=0;
function previewAuthenticated(){
  try {
    const saved=localStorage.getItem(previewSessionKey);
    if(saved!==null)return Number(saved)>Date.now();
  } catch {}
  try {const saved=sessionStorage.getItem(previewSessionKey);if(saved!==null)return Number(saved)>Date.now()}catch{}
  return previewSessionExpiry>Date.now();
}
function setPreviewAuth(auth){
  previewSessionExpiry=auth?Date.now()+previewSessionDuration:0;
  try {
    // A zero value also invalidates any fallback session from older tabs.
    localStorage.setItem(previewSessionKey,String(previewSessionExpiry));
    try{sessionStorage.removeItem(previewSessionKey)}catch{}
    return;
  }catch{}
  try{sessionStorage.setItem(previewSessionKey,String(previewSessionExpiry))}catch{}
}
function authError(message){return Object.assign(new Error(message),{status:401})}
async function fallback(path,method,body){
if(path==='session'&&method==='GET')return {authenticated:previewAuthenticated()};
if(path==='login'&&method==='POST'){if(typeof body?.password!=='string'||body.password.trim()!=='galaxy')throw authError('Incorrect password.');setPreviewAuth(true);return {ok:true,authenticated:true}}
if(path==='logout'&&method==='POST'){setPreviewAuth(false);return {ok:true,authenticated:false}}
if((path==='dashboard'||path.startsWith('admin/')||path.startsWith('enquiry/'))&&!previewAuthenticated())throw authError('Please sign in.');
if((path==='gallery'||path==='admin/gallery')&&method==='GET')return {gallery:galleryData(read()).sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id))};
if(path==='admin/gallery'&&method==='POST'||path.startsWith('admin/gallery/')&&['PATCH','DELETE'].includes(method)){const x=read(),list=galleryData(x),old=method==='POST'?null:list.find(p=>p.id===path.split('/')[2]);if(method!=='POST'&&!old)throw new Error('Image not found');if(method==='DELETE'){list.splice(list.indexOf(old),1);write(x);return {ok:true}}const entry={id:old?.id||id(),title:String(body.title||'').trim(),category:String(body.category||'').trim(),position:Number(body.position),asset:old?.asset||'',image:body.image||old?.image||''};if(!entry.title||!entry.category||!Number.isInteger(entry.position)||entry.position<1||entry.position>9999||!entry.asset&&!entry.image)throw new Error('Complete all required fields and select an image.');if(body.image)entry.asset='';if(old)list[list.indexOf(old)]=entry;else list.push(entry);try{write(x)}catch{throw new Error('Browser storage is full. Remove an image or use the live database.')}return {ok:true};}
if(path==='projects'&&method==='GET')return {projects:projectData(read()).filter(p=>p.published)};
if(path==='admin/projects'&&method==='GET')return {projects:projectData(read())};
if((path==='admin/projects'&&method==='POST')||(path.startsWith('admin/projects/')&&method==='PATCH')){const x=read(),list=projectData(x),existing=method==='PATCH'?list.find(p=>p.id===path.split('/')[2]):null;if(method==='PATCH'&&!existing)throw new Error('Project not found');const now=new Date().toISOString(),history=existing?.history?.slice()||[];if(!existing||existing.stage!==body.stage||body.update?.trim())history.push({stage:body.stage,note:body.update?.trim()||'',date:now});const p={...body,progress:['Completed','Handed over'].includes(body.stage)?100:body.progress,id:existing?.id||id(),image:body.image!==undefined?body.image:(existing?.image||''),history:history.slice(-40),updated_at:now};delete p.update;if(existing)list[list.indexOf(existing)]=p;else list.unshift(p);write(x);return {ok:true,project:p}}
if(path==='enquiry'&&method==='POST'){if(hostedPreview&&!previewAuthenticated())throw Object.assign(new Error('Online enquiries are not available yet. Please call +91 90486 00040.'),{offline:true});const x=read();const rec={interest:'Callback request',location:'',message:'',...body,id:id(),created_at:new Date().toISOString(),status:'New'};delete rec.consent;delete rec.website;x.enquiries.unshift(rec);write(x);return {ok:true,id:rec.id}}
if(path==='visit'){const x=read();x.visits.push({...body,day:day()});x.visits=x.visits.slice(-5000);write(x);return {ok:true}}
if(path==='dashboard'){const x=read(),today=day(),past=Array.from({length:7},(_,i)=>{const d=new Date(Date.now()-(6-i)*86400000),values=[112,138,121,176,154,203,182];return {day:day(d),visitors:values[i]+new Set(x.visits.filter(v=>v.day===day(d)).map(v=>v.visitor)).size,views:values[i]*2+x.visits.filter(v=>v.day===day(d)).length}});const sample=[{label:'Home',views:4510},{label:'Projects',views:2450},{label:'Gallery',views:1250},{label:'Dream Nest',views:850},{label:'Other',views:661}];for(const v of x.visits){const key=v.page==='home'?'Home':v.page.startsWith('projects')?'Projects':v.page==='gallery'?'Gallery':v.page==='dream-nest'?'Dream Nest':'Other';sample.find(p=>p.label===key).views++}return {total:5284+new Set(x.visits.map(v=>v.visitor)).size,today:past[6].visitors,views:9721+x.visits.length,todayViews:past[6].views,previous:past[5].visitors,daily:past,pages:sample,enquiries:x.enquiries}}
if(path.startsWith('enquiry/')&&method==='PATCH'){const x=read(),rec=x.enquiries.find(e=>e.id===path.split('/')[1]);if(!rec)throw new Error('Enquiry not found');rec.status=body.status;write(x);return {ok:true}}
throw new Error('Request unavailable')}
async function call(path,method='GET',body){if(location.protocol==='file:'||hostedPreview)return fallback(path,method,body);try{return await request(path,method,body)}catch(e){if(preview&&(e.offline||e instanceof TypeError))return fallback(path,method,body);throw e}}
window.Marker={call,preview,hostedPreview,base,visitor,day,previewSessionKey};
})();
