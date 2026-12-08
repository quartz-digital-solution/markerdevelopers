'use strict';
const siteBase=new URL('../',document.currentScript.src),params=new URLSearchParams(location.search);
const menu=document.getElementById('menu'),nav=document.getElementById('navigation');
if(menu&&nav){const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')};menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu')});document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});nav.addEventListener('click',e=>{if(e.target.closest('a'))close()})}
// Slide the public header away while scrolling down, and restore it on the way up.
const scrollHeader=document.querySelector('.header');
if(scrollHeader){
  const scrollPosition=()=>Math.max(0,Math.min(window.scrollY,Math.max(0,document.documentElement.scrollHeight-window.innerHeight)));
  let lastY=scrollPosition(),scheduled=false;
  const showHeader=()=>scrollHeader.classList.remove('scroll-hidden');
  const updateHeader=()=>{
    scheduled=false;
    const y=scrollPosition(),delta=y-lastY;
    if(y<=12||nav?.classList.contains('open')||scrollHeader.querySelector(':focus-visible')){
      showHeader();lastY=y;return;
    }
    if(Math.abs(delta)<5)return;
    scrollHeader.classList.toggle('scroll-hidden',delta>0&&y>scrollHeader.offsetHeight);
    lastY=y;
  };
  window.addEventListener('scroll',()=>{if(!scheduled){scheduled=true;window.requestAnimationFrame(updateHeader)}},{passive:true});
  scrollHeader.addEventListener('focusin',showHeader);
  window.addEventListener('pageshow',()=>{lastY=scrollPosition();showHeader()});
}
const yr=document.getElementById('year');if(yr)yr.textContent=new Date().getFullYear();
let installPrompt;const install=document.getElementById('install'),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(install&&!standalone&&location.protocol!=='file:'){install.classList.add('available');install.addEventListener('click',async()=>{if(installPrompt){installPrompt.prompt();const choice=await installPrompt.userChoice;installPrompt=null;if(choice.outcome==='accepted')install.classList.remove('available')}else alert('Open the browser menu and choose Install app or Add to Home Screen. On iPhone, tap Share, then Add to Home Screen.')})}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(install&&!standalone)install.classList.add('available')});window.addEventListener('appinstalled',()=>install?.classList.remove('available'));
if('serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',siteBase)).catch(()=>{}));
const filters=()=>[...document.querySelectorAll('.filter')],photos=()=>[...document.querySelectorAll('.photo')];
function applyFilter(filter){if(!filters().some(b=>b.dataset.filter===filter))filter='All';filters().forEach(b=>{const match=b.dataset.filter===filter;b.classList.toggle('selected',match);b.setAttribute('aria-pressed',String(match))});photos().forEach(p=>p.hidden=filter!=='All'&&p.dataset.category!==filter)}
document.addEventListener('click',e=>{const b=e.target.closest('.filter');if(b)applyFilter(b.dataset.filter)});if(filters().length)applyFilter(params.get('type')||'All');
const dialog=document.getElementById('lightbox');let visible=[],index=0,returnFocus,startX=0,startY=0,imageSequence=0;
if(dialog){
const stage=dialog.querySelector('.light-stage'),image=dialog.querySelector('#light-image'),zoom=dialog.querySelector('.zoom-toggle');
function resetZoom(){stage.classList.remove('zoomed');zoom.textContent='＋';zoom.setAttribute('aria-label','Zoom in');stage.scrollTo(0,0)}
function render(){const item=visible[index];if(!item)return;resetZoom();const sequence=++imageSequence,thumb=item.querySelector('img');image.src=thumb.currentSrc||thumb.src;image.alt=item.dataset.title;const full=new Image();full.onload=()=>{if(sequence===imageSequence)image.src=full.src};full.src=item.dataset.src;dialog.querySelector('#light-caption').textContent=item.dataset.title;dialog.querySelector('#light-count').textContent=(index+1)+' / '+visible.length;dialog.querySelector('.prev').hidden=visible.length===1;dialog.querySelector('.next').hidden=visible.length===1}
function step(n){index=(index+n+visible.length)%visible.length;render()}
function toggleZoom(){const on=stage.classList.toggle('zoomed');zoom.textContent=on?'−':'＋';zoom.setAttribute('aria-label',on?'Zoom out':'Zoom in')}
document.addEventListener('click',e=>{const button=e.target.closest('.photo-open');if(!button)return;visible=photos().filter(p=>!p.hidden).map(p=>p.querySelector('button'));index=visible.indexOf(button);returnFocus=button;render();dialog.showModal();document.body.classList.add('viewer-open')});
dialog.querySelector('.close').onclick=()=>dialog.close();dialog.querySelector('.prev').onclick=()=>step(-1);dialog.querySelector('.next').onclick=()=>step(1);zoom.onclick=toggleZoom;image.addEventListener('dblclick',toggleZoom);
stage.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;startY=e.touches[0].clientY},{passive:true});stage.addEventListener('touchend',e=>{if(stage.classList.contains('zoomed'))return;const x=e.changedTouches[0].clientX-startX,y=e.changedTouches[0].clientY-startY;if(Math.abs(x)>55&&Math.abs(x)>Math.abs(y)*1.5)step(x<0?1:-1)},{passive:true});
stage.addEventListener('click',e=>{if(e.target===stage)dialog.close()});
dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});dialog.addEventListener('close',()=>{imageSequence++;document.body.classList.remove('viewer-open');resetZoom();returnFocus?.focus()})
}
const form=document.getElementById('enquiry');
if(form&&window.Marker?.staticReview){
 const status=document.getElementById('form-status');form.querySelector('button[type=submit]').disabled=true;status.textContent='Online submissions are disabled in this website review.';form.querySelectorAll('input,textarea,select').forEach(input=>input.disabled=true);
}
if(form&&!window.Marker?.staticReview){
const status=document.getElementById('form-status'),submit=form.querySelector('.submit-btn'),spinner=submit.querySelector('.submit-spinner'),label=submit.querySelectorAll('span')[1],success=document.getElementById('success-panel');
form.addEventListener('submit',async e=>{e.preventDefault();if(!form.reportValidity()||submit.disabled)return;const d=Object.fromEntries(new FormData(form));const interest=params.get('interest');if(interest)d.interest=interest.slice(0,150);d.name=d.name.trim();d.phone=d.phone.trim();if(!d.name.trim()||! /^[+\d\s().-]{7,20}$/.test(d.phone)||d.phone.replace(/\D/g,'').length<7){status.textContent='Please enter a valid phone number.';status.classList.add('error');form.elements.phone.focus();return}submit.disabled=true;spinner.hidden=false;label.textContent='Submitting…';status.textContent='';status.classList.remove('error');try{await Promise.all([Marker.call('enquiry','POST',d),new Promise(r=>setTimeout(r,400))]);form.reset();form.hidden=true;success.hidden=false;success.focus({preventScroll:true});success.scrollIntoView({block:'center',behavior:'smooth'})}catch(err){status.textContent=err.message||'Unable to submit right now. Please try again.';status.classList.add('error')}finally{submit.disabled=false;spinner.hidden=true;label.textContent='Request a callback'}})
document.getElementById('callback-again')?.addEventListener('click',()=>{success.hidden=true;form.hidden=false;form.elements.name.focus()});
}
// Count a visible page load or a page restored from back/forward cache.
// The server uses IST and deduplicates browsers for visitor metrics.
if(window.Marker&&!Marker.staticReview){
 const page=location.pathname.slice(siteBase.pathname.length).replace(/index\.html$/,'').replace(/\/$/,'')||'home';
 let pending=true;
 function track(){if(!pending||document.visibilityState==='hidden'||document.prerendering)return;pending=false;Marker.call('visit','POST',{visitor:Marker.visitor(),page}).catch(()=>{})}
 track();
 document.addEventListener('visibilitychange',track);
 window.addEventListener('pageshow',e=>{if(e.persisted)pending=true;track()});
}
// Keep the existing back control, without needing a separate project script.
document.querySelectorAll('[data-back]').forEach(a=>a.addEventListener('click',e=>{try{
 const ref=new URL(document.referrer);
 if(ref.href!==location.href&&ref.origin===location.origin&&ref.pathname.startsWith(siteBase.pathname)&&history.length>1){e.preventDefault();history.back()}
}catch{}}));
