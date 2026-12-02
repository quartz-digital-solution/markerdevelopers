'use strict';
const siteBase=new URL('../',document.currentScript.src);
const menu=document.getElementById('menu'),nav=document.getElementById('navigation');
if(menu&&nav){menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu')});document.addEventListener('keydown',e=>{if(e.key==='Escape'){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}});nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}})}
const yr=document.getElementById('year');if(yr)yr.textContent=new Date().getFullYear();
let installPrompt;const install=document.getElementById('install');
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
if(install&&!standalone&&location.protocol!=='file:'){install.classList.add('available');install.addEventListener('click',async()=>{if(installPrompt){installPrompt.prompt();const choice=await installPrompt.userChoice;installPrompt=null;if(choice.outcome==='accepted')install.classList.remove('available')}else{alert('To install MARKER: open the browser menu and choose Install app or Add to Home Screen. On iPhone, tap Share, then Add to Home Screen.')}})}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;if(install&&!standalone)install.classList.add('available')});
window.addEventListener('appinstalled',()=>install?.classList.remove('available'));
if('serviceWorker' in navigator && location.protocol !== 'file:'){window.addEventListener('load',()=>navigator.serviceWorker.register(new URL('sw.js',siteBase)).catch(console.warn))}
const params=new URLSearchParams(location.search);
const filters=Array.from(document.querySelectorAll('.filter')), photos=Array.from(document.querySelectorAll('.photo'));
function applyFilter(filter){if(!filters.some(b=>b.dataset.filter===filter))filter='All';filters.forEach(b=>{const match=b.dataset.filter===filter;b.classList.toggle('selected',match);b.setAttribute('aria-pressed',String(match))});photos.forEach(p=>p.hidden=filter!=='All'&&p.dataset.category!==filter)}
filters.forEach(b=>b.addEventListener('click',()=>applyFilter(b.dataset.filter)));if(filters.length)applyFilter(params.get('type')||'All');
const dialog=document.getElementById('lightbox');let visible=[],index=0,returnFocus;
function renderLight(){const item=visible[index];if(!item)return;const image=document.getElementById('light-image');image.src=item.dataset.src;image.alt=item.dataset.title;document.getElementById('light-caption').textContent=item.dataset.title+' · Architectural reference'}
if(dialog){photos.forEach(photo=>photo.querySelector('button').addEventListener('click',e=>{visible=photos.filter(p=>!p.hidden).map(p=>p.querySelector('button'));index=visible.indexOf(e.currentTarget);returnFocus=e.currentTarget;renderLight();dialog.showModal()}));dialog.querySelector('.close').addEventListener('click',()=>dialog.close());dialog.querySelector('.prev').addEventListener('click',()=>{index=(index-1+visible.length)%visible.length;renderLight()});dialog.querySelector('.next').addEventListener('click',()=>{index=(index+1)%visible.length;renderLight()});dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')dialog.querySelector('.prev').click();if(e.key==='ArrowRight')dialog.querySelector('.next').click()});dialog.addEventListener('close',()=>returnFocus?.focus())}
const form=document.getElementById('enquiry');
if(form){const interest=params.get('interest');if(interest&&[...form.elements.interest.options].some(o=>o.value===interest))form.elements.interest.value=interest;
const status=document.getElementById('form-status');
const message=()=>{const f=new FormData(form);return 'Hello MARKER Builders & Developers, I would like to enquire about a project.\n\nName: '+f.get('name')+'\nPhone: '+f.get('phone')+'\nInterest: '+f.get('interest')+'\nLocation: '+(f.get('location')||'Not specified')+'\nRequirements: '+(f.get('message')||'Not specified')};
form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;status.textContent='Your enquiry is ready. Review and send it in WhatsApp.';window.open('https://wa.me/919048600040?text='+encodeURIComponent(message()),'_blank','noopener,noreferrer')});
document.getElementById('copy').addEventListener('click',async()=>{if(!form.reportValidity())return;try{await navigator.clipboard.writeText(message());status.textContent='Enquiry copied. You can paste it into your preferred messaging app.'}catch{status.textContent='Please copy your details manually or call +91 90486 00040.'}})
}
