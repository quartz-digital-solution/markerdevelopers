const states=['New','Contacted','In progress','Closed'];
const encoder=new TextEncoder();
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const fail=(error,status=400)=>json({error},status);
const today=(d=new Date())=>new Date(d.getTime()+19800000).toISOString().slice(0,10);
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s)))).map(n=>n.toString(16).padStart(2,'0')).join('');
function equal(a,b){if(a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0}
const roles=['admin'];
const password=env=>env.ADMIN_PASSWORD;
const configured=(env,role)=>typeof env.SESSION_SECRET==='string'&&env.SESSION_SECRET.length>=32&&typeof password(env,role)==='string'&&password(env,role).length>=16;
const cookieName=role=>'marker_'+role+'_v2';
const cookie=(r,role)=>(r.headers.get('Cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieName(role)+'='))?.split('=')[1]||'';
const tokenHash=(token,env,role)=>hash(role+'\0'+token+'\0'+env.SESSION_SECRET+'\0'+password(env,role));
const auth=async(r,env,role)=>{
 if(!configured(env,role))return false;
 const token=cookie(r,role);if(!/^[a-f0-9]{64}$/.test(token))return false;
 const rec=await env.DB.prepare('SELECT expires FROM sessions WHERE token_hash=? AND role=?').bind(await tokenHash(token,env,role),role).first();
 return !!rec&&rec.expires>Date.now();
};
const makeCookie=(role,v,age,secure)=>cookieName(role)+'='+v+'; Path=/api; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':'');
function clean(value,max){return typeof value==='string'?value.trim().slice(0,max):''}
function inputError(message,status=400){return Object.assign(new Error(message),{status})}
async function body(r,max=16384){
 if(!r.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw inputError('JSON request required.',415);
 if(Number(r.headers.get('content-length')||0)>max)throw inputError('Request too large.',413);
 const reader=r.body?.getReader();if(!reader)throw inputError('Missing request body.');
 const chunks=[];let size=0;
 while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();throw inputError('Request too large.',413)}chunks.push(value)}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
 try{const d=JSON.parse(new TextDecoder().decode(bytes));if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d}catch{throw inputError('Invalid request data.')}
}
async function limited(db,key,limit,seconds){
 const now=Math.floor(Date.now()/1000),bucket=Math.floor(now/seconds),k=key+':'+bucket;
 if(Math.random()<0.02)await db.prepare('DELETE FROM limits WHERE expires<?').bind(now).run();
 const row=await db.prepare('INSERT INTO limits(k,hits,expires) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET hits=hits+1 RETURNING hits').bind(k,(bucket+2)*seconds).first();
 return Number(row.hits)>limit
}
const clientKey=(r,env)=>hash((r.headers.get('CF-Connecting-IP')||'unknown')+'\0'+env.SESSION_SECRET);
function label(p){const names={home:'Home',projects:'Projects',gallery:'Gallery','dream-nest':'Dream Nest',about:'About',services:'Services',enquiry:'Enquiry',contact:'Contact',policy:'Advance policy',privacy:'Privacy','projects/midtown':'Midtown','projects/iravimangalam':'Iravimangalam','projects/ptm':'PTM Villa Project','projects/pathaikkara':'Valluvanad Villa Project','projects/ponniakurishi':'Ponniakurishi Villa Project','projects/perinthalmanna-58':'Perinthalmanna · 58 homes','projects/perinthalmanna-residences':'Marker Perinthalmanna Residences','projects/health-city':'Marker Health City','projects/perinthalmanna-80':'Perinthalmanna · 80 homes','projects/machingal':'Machingal','projects/tirur':'Tirur','projects/magic':'Magic Villas & Flats','projects/view':'Project details (previous page)'};return names[p]||p}
export async function onRequest({request:r,env,params}){
 const path=Array.isArray(params.path)?params.path.join('/'):String(params.path||''),method=r.method,db=env.DB,secure=new URL(r.url).protocol==='https:';
 if(!db)return fail('Website service is not configured. Please contact MARKER directly.',503);
 const url=new URL(r.url);
 if(!secure&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))return fail('HTTPS is required.',403);
 if(method!=='GET'&&r.headers.get('Origin')!==url.origin)return fail('Invalid origin',403);
 try{
  const [action,role]=path.split('/');
  if(['session','login','logout'].includes(action)&&roles.includes(role)&&path===action+'/'+role){
   if(!configured(env,role))return fail('Access is not configured. Contact the website administrator.',503);
   if(action==='session'&&method==='GET')return json({authenticated:await auth(r,env,role)});
   if(action==='login'&&method==='POST'){
    const ip=await clientKey(r,env);if(await limited(db,'login:'+role+':'+ip,8,900))return fail('Too many attempts. Try again later.',429);
    const d=await body(r);if(typeof d.password!=='string'||!equal(await hash(d.password),await hash(password(env,role))))return fail('Incorrect password.',401);
    const token=Array.from(crypto.getRandomValues(new Uint8Array(32))).map(n=>n.toString(16).padStart(2,'0')).join('');
    const old=cookie(r,role);if(old)await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await tokenHash(old,env,role)).run();
    await db.batch([db.prepare('DELETE FROM sessions WHERE expires<=?').bind(Date.now()),db.prepare('INSERT INTO sessions(token_hash,role,expires) VALUES (?,?,?)').bind(await tokenHash(token,env,role),role,Date.now()+8*3600000)]);
    return json({ok:true},200,{'Set-Cookie':makeCookie(role,token,28800,secure)})
   }
   if(action==='logout'&&method==='POST'){const token=cookie(r,role);if(token)await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await tokenHash(token,env,role)).run();return json({ok:true},200,{'Set-Cookie':makeCookie(role,'',0,secure)})}
   return fail('Method not allowed',405);
  }
  if(path==='enquiry'&&method==='POST'){if(typeof env.SESSION_SECRET!=='string'||env.SESSION_SECRET.length<32)return fail('Online enquiries are temporarily unavailable. Please call MARKER.',503);const d=await body(r);const name=clean(d.name,100),phone=clean(d.phone,20),interest=clean(d.interest,150)||'Callback request',location=clean(d.location,150),message=clean(d.message,2000);if(d.website)return fail('Unable to submit enquiry.');if(!name||!(/^[+\d\s().-]{7,20}$/.test(phone))||phone.replace(/\D/g,'').length<7)return fail('Please complete the required fields and enter a valid phone number.');const ip=await clientKey(r,env);if(await limited(db,'enquiry:'+ip,8,3600))return fail('Too many enquiries. Please call the office or try again later.',429);const id=crypto.randomUUID();await db.prepare('INSERT INTO enquiries (id,name,phone,interest,location,message,created_at,status) VALUES (?,?,?,?,?,?,?,?)').bind(id,name,phone,interest,location,message,new Date().toISOString(),'New').run();return json({ok:true,id},201)}
  if(path==='visit'&&method==='POST'){
   if(typeof env.SESSION_SECRET!=='string'||env.SESSION_SECRET.length<32)return fail('Analytics not configured.',503);
   const d=await body(r),visitor=clean(d.visitor,100),page=clean(d.page,100);
   if((visitor&&!/^[a-zA-Z0-9-]{8,100}$/.test(visitor))||!(/^(home|about|services|projects(?:\/(?:midtown|iravimangalam|ptm|pathaikkara|ponniakurishi|perinthalmanna-58|perinthalmanna-residences|health-city|perinthalmanna-80|machingal|tirur|magic))?|dream-nest|policy|gallery|contact|enquiry|privacy)$/.test(page)))return fail('Invalid visit');
   if(await limited(db,'visit:'+await clientKey(r,env),240,60))return fail('Too many visits.',429);
   const day=today(),statements=[];
   // Page views are counted even when visitor-ID storage is disabled.
   if(visitor)statements.push(db.prepare('INSERT OR IGNORE INTO visitors(visitor) VALUES (?)').bind(visitor),db.prepare('INSERT OR IGNORE INTO daily_visitors(day,visitor) VALUES (?,?)').bind(day,visitor));
   statements.push(db.prepare('INSERT INTO page_views(day,page,views) VALUES (?,?,1) ON CONFLICT(day,page) DO UPDATE SET views=views+1').bind(day,page));
   await db.batch(statements);return json({ok:true});
  }
  if(!['dashboard'].includes(path)&&!/^enquiry\/[^/]+$/.test(path))return fail('Not found',404);
  if(!(await auth(r,env,'admin')))return fail('Please sign in.',401);
  if(path==='dashboard'&&method==='GET'){
   const now=today(),shift=(day,delta)=>new Date(Date.parse(day+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);
   const previousDay=shift(now,-1),start=shift(now,-6),dayOfWeek=new Date(now+'T00:00:00Z').getUTCDay(),weekStart=shift(now,-((dayOfWeek+6)%7));
   const includeEnquiries=url.searchParams.get('include')==='enquiries';
   const queries=[
    db.prepare('SELECT COUNT(*) AS n FROM visitors'),
    db.prepare('SELECT COUNT(*) AS n FROM daily_visitors WHERE day=?').bind(now),
    db.prepare('SELECT COUNT(*) AS n FROM daily_visitors WHERE day=?').bind(previousDay),
    db.prepare('SELECT COALESCE(SUM(views),0) AS n FROM page_views'),
    db.prepare('SELECT COUNT(DISTINCT visitor) AS n FROM daily_visitors WHERE day BETWEEN ? AND ?').bind(weekStart,now),
    db.prepare('SELECT COALESCE(SUM(views),0) AS n FROM page_views WHERE day BETWEEN ? AND ?').bind(weekStart,now),
    db.prepare('SELECT COUNT(DISTINCT visitor) AS n FROM daily_visitors WHERE day BETWEEN ? AND ?').bind(start,now),
    db.prepare('SELECT day,COUNT(*) AS n FROM daily_visitors WHERE day BETWEEN ? AND ? GROUP BY day').bind(start,now),
    db.prepare('SELECT day,SUM(views) AS n FROM page_views WHERE day BETWEEN ? AND ? GROUP BY day').bind(start,now),
    db.prepare('SELECT page,SUM(views) AS views FROM page_views GROUP BY page ORDER BY views DESC,page ASC'),
    db.prepare('SELECT status,COUNT(*) AS n FROM enquiries GROUP BY status')
   ];
   if(includeEnquiries)queries.push(db.prepare('SELECT * FROM enquiries ORDER BY created_at DESC,id DESC'));
   const [total,tod,previous,views,week,weekViews,last7,dailyV,dailyP,pages,counts,enquiries]=await db.batch(queries);
   const n=x=>Number(x.results[0]?.n||0);
   const daily=Array.from({length:7},(_,i)=>{const day=shift(start,i);return{day,visitors:Number(dailyV.results.find(v=>v.day===day)?.n||0),views:Number(dailyP.results.find(v=>v.day===day)?.n||0)}});
   const top=pages.results.map(p=>({label:label(p.page),views:Number(p.views)}));
   const statusCounts=Object.fromEntries(states.map(state=>[state,Number(counts.results.find(x=>x.status===state)?.n||0)]));
   const result={total:n(total),today:n(tod),previous:n(previous),views:n(views),todayViews:daily[6].views,thisWeek:n(week),weekViews:n(weekViews),weekStart,last7Visitors:n(last7),daily,pages:top,enquiryTotal:Object.values(statusCounts).reduce((a,b)=>a+b,0),statusCounts,asOf:new Date().toISOString(),day:now};
   if(includeEnquiries)result.enquiries=enquiries.results;
   return json(result);
  }
  if(path.startsWith('enquiry/')&&method==='PATCH'){const d=await body(r),id=path.split('/')[1];if(!states.includes(d.status))return fail('Invalid status');const resp=await db.prepare('UPDATE enquiries SET status=? WHERE id=?').bind(d.status,id).run();if(!resp.meta.changes)return fail('Enquiry not found',404);return json({ok:true})}
  return fail('Not found',404);
 }catch(e){if(e.status)return fail(e.message,e.status);console.error('MARKER API request failed:',path);return fail('Unable to complete your request. Please try again.',500)}
}
