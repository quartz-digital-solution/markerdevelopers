'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Number(n??0).toLocaleString('en-IN');
const states=['New','Contacted','In progress','Closed'];
const palette=['#ffc400','#708d75','#233f32','#a4b5a2','#b59641','#60838a','#947c9e','#a2614d','#384d8e','#939e55','#bda5a0','#647684','#967e52','#458a80'];
const stateColors=['#ffc400','#708d75','#869cbe','#263d30'];
const el=(tag,txt,cls)=>{const node=document.createElement(tag);if(txt!==undefined)node.textContent=txt;if(cls)node.className=cls;return node};
const dateFmt=new Intl.DateTimeFormat('en-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'});
const syncFmt=new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'medium',timeZone:'Asia/Kolkata'});
const shortDate=new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
const asDate=day=>new Date(day+'T00:00:00Z');
let data={enquiries:[]}, adminAuthenticated=null, generation=0, refreshing=false, mutation=false;
function displaySession(auth){
 generation++;adminAuthenticated=!!auth;
 $('workspace').hidden=!auth;$('login').hidden=auth;
 if(!auth){
  data={enquiries:[]};document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  for(const id of ['enquiry-rows','details','bar-chart','legend','compare-bars','lead-status','lead-legend'])$(id)?.replaceChildren();
  for(const id of ['total','today','views','enquiry-total','this-week','nav-count','donut-count'])if($(id))$(id).textContent='—';
  $('updated-at').textContent='Waiting for data…';
  return;
 }
 $('login-error').textContent='';$('now-date').textContent=dateFmt.format(new Date());refresh();
}
function legendRow(label,value,color){const row=el('div',undefined,'legend-row'),dot=el('i');dot.style.background=color;row.append(dot,el('span',label),el('b',value));return row}
function render(){
 const d=data,count=d.enquiryTotal,newCount=d.statusCounts.New;
 if($('total')){
  $('total').textContent=fmt(d.total);$('today').textContent=fmt(d.today);$('views').textContent=fmt(d.views);
  $('today-views').textContent=fmt(d.todayViews)+' page views today';
  $('enquiry-total').textContent=fmt(count);$('enquiry-new').textContent=fmt(newCount)+' new enquiries';
  $('this-week').textContent=fmt(d.thisWeek);$('week-period').textContent=shortDate.format(asDate(d.weekStart))+' – '+shortDate.format(asDate(d.day))+' · IST';
  const comparison=$('comparison'),delta=d.previous?((d.today-d.previous)/d.previous*100):null;
  comparison.textContent=delta===null?(d.today?'No visitors yesterday':'No visitors today or yesterday'):(delta===0?'No change':(delta>0?'↑ ':'↓ ')+Math.abs(delta).toFixed(1)+'%')+' vs yesterday';
  comparison.className=delta>0?'up':delta<0?'down':'';
 }
 $('nav-count').textContent=fmt(newCount);$('now-date').textContent=dateFmt.format(new Date(d.asOf));$('updated-at').textContent='Updated '+syncFmt.format(new Date(d.asOf))+' IST · Auto-refresh 30s';
 if($('bar-chart')){
  const daily=d.daily,max=Math.max(1,...daily.map(v=>v.visitors));$('bar-chart').replaceChildren();
  daily.forEach(v=>{const col=el('div',undefined,'bar-col'),bar=el('div',undefined,'bar-fill');bar.style.height=(v.visitors/max*78)+'%';bar.title=fmt(v.visitors)+' visitors';const dayName=asDate(v.day).toLocaleDateString('en-IN',{weekday:'short',timeZone:'Asia/Kolkata'});col.append(el('b',fmt(v.visitors)),bar,el('small',dayName));$('bar-chart').append(col)});
  $('week-summary').textContent=fmt(d.last7Visitors)+' distinct browsers over 7 days · '+fmt(daily.reduce((s,v)=>s+v.views,0))+' page views';
  const pages=d.pages,sum=pages.reduce((n,p)=>n+p.views,0);let start=0;const gradients=[];$('legend').replaceChildren();
  pages.forEach((p,i)=>{const share=sum?p.views/sum*100:0,color=palette[i%palette.length];gradients.push(color+' '+start+'% '+(start+share)+'%');start+=share;$('legend').append(legendRow(p.label,fmt(p.views)+' · '+share.toFixed(1)+'%',color))});
  $('donut').style.background=sum&&gradients.length?'conic-gradient('+gradients.join(',')+')':'#e4e7e3';$('donut-count').textContent=fmt(sum);if(!sum)$('legend').append(el('p','No page views recorded.'));
  const cmax=Math.max(1,d.today,d.previous);$('compare-bars').replaceChildren();
  [['Today',d.today],['Yesterday',d.previous]].forEach(([label,v])=>{const item=el('div',undefined,'compare-item'),top=el('div'),track=el('div',undefined,'compare-track'),fill=el('span');top.append(el('span',label),el('b',fmt(v)));fill.style.width=(v/cmax*100)+'%';track.append(fill);item.append(top,track);$('compare-bars').append(item)});
  $('lead-status').replaceChildren();$('lead-legend').replaceChildren();
  states.forEach((state,i)=>{const n=d.statusCounts[state],share=count?n/count*100:0,seg=el('span');seg.style.width=share+'%';seg.style.background=stateColors[i];$('lead-status').append(seg);$('lead-legend').append(legendRow(state,fmt(n)+' · '+share.toFixed(0)+'%',stateColors[i]))});
 }
 if($('enquiry-rows'))renderTable();
}
function filtered(){
 const q=$('search').value.trim().toLowerCase(),s=$('filter-status').value;
 return (data.enquiries||[]).filter(e=>(s==='All statuses'||e.status===s)&&[e.name,e.phone,e.interest,e.location,e.message].some(v=>String(v||'').toLowerCase().includes(q)));
}
function renderTable(){
 const list=filtered();$('empty').hidden=list.length>0;$('enquiry-rows').replaceChildren();
 list.forEach(e=>{
  const tr=el('tr'),customer=el('td'),link=el('a',e.phone);
  link.href='tel:'+String(e.phone).replace(/[^+\d]/g,'');customer.append(el('strong',e.name),el('small'));customer.lastChild.append(link);
  const cell=el('td'),select=el('select');select.setAttribute('aria-label','Status for '+e.name);
  states.forEach(s=>{const o=el('option',s);o.selected=s===e.status;select.append(o)});
  select.onchange=async()=>{
   if(mutation){select.value=e.status;return}mutation=true;select.disabled=true;
   const status=select.value;
   try{await Marker.call('enquiry/'+encodeURIComponent(e.id),'PATCH',{status});e.status=status;renderTable()}
   catch(err){if(err.status===401)displaySession(false);else $('dashboard-error').textContent=err.message;select.value=e.status}
   finally{mutation=false;select.disabled=false;if(adminAuthenticated)refresh()}
  };
  cell.append(select);const detail=el('td'),b=el('button','View','details-btn');b.onclick=()=>showDetails(e);detail.append(b);
  tr.append(customer,el('td',e.interest),el('td',e.location||'—'),el('td',new Date(e.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short'})),cell,detail);$('enquiry-rows').append(tr)
 });
}
function showDetails(e){
 $('details').replaceChildren();[['Name',e.name],['Phone',e.phone],['Interest',e.interest],['Project location',e.location],['Requirements',e.message],['Status',e.status],['Received',new Date(e.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})]].forEach(([label,val])=>{
  const d=el('div',undefined,'detail-line');d.append(el('span',label));
  if(label==='Phone'){const a=el('a',val);a.href='tel:'+String(val).replace(/[^+\d]/g,'');d.append(a)}else d.append(document.createTextNode(val||'—'));
  $('details').append(d)
 });$('detail-dialog').showModal();
}
async function refresh(){
 if(!adminAuthenticated||refreshing||mutation)return;
 const g=generation;refreshing=true;$('refresh').disabled=true;$('dashboard-error').textContent='';
 try{
  const result=await Marker.call('dashboard'+($('enquiry-rows')?'?include=enquiries':''));
  if(g!==generation||!adminAuthenticated||mutation)return;data=result;render();
 }catch(e){if(g!==generation)return;if(e.status===401)displaySession(false);else $('dashboard-error').textContent=e.message||'Unable to load dashboard.'}
 finally{refreshing=false;$('refresh').disabled=false;if(g!==generation&&adminAuthenticated)refresh()}
}
function canAutoRefresh(){return adminAuthenticated&&!document.hidden&&!mutation&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('#enquiry-rows select')}
$('refresh').onclick=refresh;
if($('search'))$('search').oninput=renderTable;
if($('filter-status'))$('filter-status').onchange=renderTable;
if($('close-detail'))$('close-detail').onclick=()=>$('detail-dialog').close();
if($('export'))$('export').onclick=()=>{
 const csv=v=>'"'+String(v??'').replace(/^[\s\u0000-\u001f]*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const rows=[['Name','Phone','Interest','Location','Requirements','Received','Status'],...filtered().map(e=>[e.name,e.phone,e.interest,e.location,e.message,e.created_at,e.status])];
 const blob=new Blob(['\uFEFF'+rows.map(row=>row.map(csv).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='marker-enquiries.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)
};
$('login-form').onsubmit=async e=>{
 e.preventDefault();const p=new FormData(e.target).get('password'),button=e.target.querySelector('button');button.disabled=true;$('login-error').textContent='';
 try{await Marker.call('login/admin','POST',{password:p});e.target.reset();displaySession(true)}
 catch(err){$('login-error').textContent=err.message}
 finally{button.disabled=false}
};
$('logout').onclick=async()=>{try{await Marker.call('logout/admin','POST',{});displaySession(false)}catch(err){$('dashboard-error').textContent=err.message}};
async function syncAdminSession(){
 const g=generation;
 try{const r=await Marker.call('session/admin');if(g!==generation)return;if(adminAuthenticated!==!!r.authenticated)displaySession(!!r.authenticated);else if(canAutoRefresh())refresh()}
 catch(e){if(g!==generation)return;displaySession(false);$('login-error').textContent=e.message}
}
document.addEventListener('DOMContentLoaded',()=>{if(Marker.staticReview)$('login-form').querySelectorAll('input,button').forEach(el=>el.disabled=true);syncAdminSession()});
window.addEventListener('pageshow',e=>{if(e.persisted)syncAdminSession()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAdminSession()});
setInterval(()=>{if(canAutoRefresh())refresh()},30000);
