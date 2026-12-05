'use strict';
(()=>{
 const grid=document.querySelector('[data-gallery]');if(!grid)return;
 const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
 function render(records){const all=records.slice().sort((a,b)=>a.position-b.position||a.id.localeCompare(b.id)),list=grid.dataset.gallery==='home'?all.slice(0,6):all;grid.replaceChildren();
  for(const g of list){const src=new URL(g.image||g.asset,Marker.base).href,figure=el('figure','photo'),button=el('button','photo-open'),img=el('img');figure.dataset.category=g.category;button.type='button';button.dataset.title=g.title;button.dataset.src=src;button.setAttribute('aria-label','View '+g.title);img.src=src;img.alt=g.title;img.loading='lazy';img.decoding='async';const zoom=el('span','zoom-icon','＋');zoom.setAttribute('aria-hidden','true');button.append(img,zoom);figure.append(button,el('figcaption','',g.title));grid.append(figure)}
  if(!list.length)grid.append(el('p','','Gallery images will be published here.'));
  const filters=document.querySelector('.filters');if(filters){const categories=['All',...new Set(all.map(g=>g.category).filter(c=>c!=='All'))];filters.replaceChildren();for(const c of categories){const b=el('button','filter'+(c==='All'?' selected':''),c);b.dataset.filter=c;b.setAttribute('aria-pressed',String(c==='All'));filters.append(b)}}
 }
 Marker.call('gallery').then(r=>{if(Array.isArray(r.gallery))render(r.gallery)}).catch(()=>{});
})();
