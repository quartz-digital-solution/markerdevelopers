'use strict';
(()=>{
const $=id=>document.getElementById(id),adminPage=$('workspace').dataset.adminPage;
let adminAuthenticated=null;
function displaySession(auth){adminAuthenticated=!!auth;$('workspace').hidden=!auth;$('login').hidden=auth;if(auth){$('login-error').textContent='';$('now-date').textContent=new Intl.DateTimeFormat('en-IN',{dateStyle:'full',timeZone:'Asia/Kolkata'}).format(new Date());refresh()}}
async function refresh(){$('dashboard-error').textContent='';$('refresh').disabled=true;try{if(adminPage==='projects')await window.MarkerAdminProjects.refresh();else await window.MarkerAdminGallery.refresh()}catch(e){if(e.status===401)displaySession(false);else $('dashboard-error').textContent=e.message||'Unable to load dashboard.'}finally{$('refresh').disabled=false}}
$('refresh').onclick=refresh;
$('login-form').onsubmit=async e=>{e.preventDefault();const p=new FormData(e.target).get('password'),button=e.target.querySelector('button');button.disabled=true;$('login-error').textContent='';try{await Marker.call('login','POST',{password:p});e.target.reset();displaySession(true)}catch(err){$('login-error').textContent=err.message}finally{button.disabled=false}};
$('logout').onclick=async()=>{try{await Marker.call('logout','POST',{});displaySession(false)}catch(err){$('dashboard-error').textContent=err.message}};

async function syncAdminSession(){
  try{
    const result=await Marker.call('session'), authenticated=!!result.authenticated;
    if(adminAuthenticated!==authenticated)displaySession(authenticated);
  }catch(e){displaySession(false);$('login-error').textContent=e.message}
}
document.addEventListener('DOMContentLoaded',syncAdminSession);
// Update an already-open page if another tab signs in or out, or the session expires.
if(Marker.preview){
  window.addEventListener('storage',e=>{if(e.key===Marker.previewSessionKey||e.key===null)syncAdminSession()});
  window.addEventListener('pageshow',e=>{if(e.persisted)syncAdminSession()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncAdminSession()});
}

})();
