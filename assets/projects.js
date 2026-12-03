'use strict';
(()=>{
const base=Marker.base;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
function projectUrl(id){return new URL(['midtown','machingal','tirur','magic'].includes(id)?'projects/'+id+'/index.html':'projects/view/index.html?id='+encodeURIComponent(id),base).href}
function link(label,url,cls){const e=node('a',label,cls);e.href=url;return e}
function badge(p){const e=node('span',p.stage,'project-status');e.dataset.stage=p.stage;e.prepend(node('i'));return e}
function card(p){const a=link(undefined,projectUrl(p.id),'project-card cms-card');a.dataset.project=p.id;const inner=node('div',undefined,'project-card-inner'),top=node('div',undefined,'project-top');top.append(badge(p));const info=node('div',undefined,'project-info');info.append(node('span',p.location),node('h3',p.name));if(p.spec)info.append(node('p',p.spec));inner.append(top,info,node('div','Explore project','project-bottom'));a.append(inner);return a}
function section(cls){const s=node('section',undefined,'section '+cls),w=node('div',undefined,'wrap');s.append(w);return [s,w]}
function projectDetail(main,p){document.title=p.name+' | MARKER Builders & Developers';main.replaceChildren();const header=node('section',undefined,'project-profile-hero'),w=node('div',undefined,'wrap profile-head'),text=node('div');text.append(badge(p),node('h1',p.name),node('p',p.location+(p.spec?' · '+p.spec:'')));header.append(w);w.append(text);
main.append(header);
const [s,wrap]=section('project-content-section');const grid=node('div',undefined,'project-detail');const left=node('div');left.append(node('div','Project overview','eyebrow'),node('h2','About the project'),node('p',p.description,'project-description'));
const interest=new URL('enquiry/index.html',base);interest.searchParams.set('interest',p.name);interest.searchParams.set('project',p.id);
left.append(link('Enquire about this project',interest.href,'btn'));
const right=node('aside',undefined,'project-overview');right.append(node('span','Project details'),node('h3',p.spec||p.name),node('p',p.location));
right.append(link('See all projects',new URL('projects/index.html',base).href,'profile-link'));grid.append(left,right);wrap.append(grid);main.append(s);
if(p.points?.length){const [s,w]=section('soft');w.append(node('div','Project highlights','eyebrow'),node('h2','At a glance.'));const stats=node('div',undefined,'detail-stats project-stat-grid');p.points.forEach(point=>{const d=node('div');d.append(node('b',point.value),node('span',point.title));stats.append(d)});w.append(stats);main.append(s)}
const recent=[...(p.history||[])].reverse().find(h=>h.note);if(recent){const [s,w]=section('soft');const update=node('div',undefined,'project-latest-update');update.append(node('div','Project update','eyebrow'),node('h2','Latest update.'));const date=new Date(recent.date);if(!Number.isNaN(+date))update.append(node('time',date.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})));update.append(node('p',recent.note));w.append(update);main.append(s)}
}
function unavailable(main,msg){const [s,w]=section('');w.append(node('h2',msg),link('See all projects',new URL('projects/index.html',base).href,'btn'));main.replaceChildren(s)}
const lists=[...document.querySelectorAll('[data-project-list]')],detail=document.querySelector('[data-project-detail]'),form=document.getElementById('enquiry');
if(lists.length||detail||form){
Marker.call('projects').then(({projects})=>{if(!Array.isArray(projects))return;for(const list of lists){const records=list.dataset.projectList==='home'?projects.slice(0,6):projects;list.replaceChildren(...records.map(card));if(!records.length)list.append(node('p','New developments will be published here.'))}
if(detail){const id=detail.dataset.projectDetail==='dynamic'?new URLSearchParams(location.search).get('id'):detail.dataset.projectDetail;const p=projects.find(p=>p.id===id);if(p)projectDetail(detail,p);else unavailable(detail,'This project is not currently available.')}
if(form){const selected=new URLSearchParams(location.search).get('project'),interest=form.elements.interest;projects.forEach(p=>{if(![...interest.options].some(o=>o.value===p.name))interest.add(new Option(p.name,p.name))});const p=projects.find(p=>p.id===selected);if(p)interest.value=p.name}
}).catch(()=>{if(detail?.dataset.projectDetail==='dynamic')unavailable(detail,'Project details are temporarily unavailable.')});
}
document.querySelectorAll('[data-back]').forEach(a=>a.addEventListener('click',e=>{try{const ref=new URL(document.referrer);if(ref.href!==location.href&&ref.origin===location.origin&&ref.pathname.startsWith(base.pathname)&&history.length>1){e.preventDefault();history.back()}}catch{}}));
})();
