import { CLIENT_ID, BASE, API_KEY } from './config.js?v=release19a';

const ROOT='https://xjonikx.github.io/BLTHub/';
const OAUTH='https://id.twitch.tv/oauth2/';
const PENDING='blthub.oauth.state2';
export const configured=/^[a-z0-9]{8,64}$/i.test(CLIENT_ID);
function fail(reason){throw new Error(reason)}
function checkRoot(){
  if(location.origin+location.pathname!==ROOT || self!==top)fail('wrongSite');
  if(!configured)fail('unconfigured');
}

// BLTHouse & BLTClans use the same registered Twitch client and its browser flow.
export async function begin(){
  checkRoot();
  const state=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
  const args=new URLSearchParams({client_id:CLIENT_ID,redirect_uri:ROOT,response_type:'token',scope:'',state});
  try{sessionStorage.setItem(PENDING,JSON.stringify({state,time:Date.now(),route:location.search}))}
  catch{fail('storage')}
  location.assign(OAUTH+'authorize?'+args);
}
const events=[];
function trace(text){
  events.push(new Date().toISOString().slice(11,23)+'Z'+'  '+text);
  if(events.length>160)events.shift();
  const out=document.querySelector('#transport pre');
  if(out)out.textContent=events.join('\n');
}
// Keep only a short correlation prefix. No tickets, payloads, login or codes.
function requestTag(key){
 const id=typeof key==='string'?key.replace(/^sync:/,''):'';
 return /^[a-f0-9-]{36}$/i.test(id)?id.slice(0,8):'-';
}
export function tracePanel(op,id,status,started){
 trace('panel '+op+' req='+requestTag(id)+' '+status+' totalMs='+Math.round(performance.now()-started));
}
// Phase boundaries survive redirects and F5. The first navigation back
// includes Twitch's consent screen. No identity or session material is logged.
const CLOCK='blthub.loginTimes17';
let measured;
export function showLoginTime(){
 const el=document.querySelector('#loginTiming');
 if(!el)return;
 let v;
 try{v=JSON.parse(sessionStorage.getItem(CLOCK))}catch{}
 el.hidden=!current||!v;
 if(el.hidden)return;
 const ru=document.documentElement.lang==='ru';
 el.querySelector('summary').textContent=(ru?'Последний вход · ':'Last sign-in · ')+v[0]+(ru?' мс':' ms');
 const labels=ru?['Переход в Twitch и обратно','Загрузка сайта после возврата','Обмен с Hub','Показ интерфейса']:['Twitch round trip','Return page load','Hub exchange','Interface display'];
 el.querySelector('p').textContent=labels.map((k,i)=>k+' — '+v[i+1]+(ru?' мс':' ms')).join(' · ');
}
export function loginVisible(){
 const mark=measured;
 if(!mark||mark.s!==current)return;
 measured=null;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(mark.s!==current||!document.querySelector('#member:not([hidden]),body.browsing #visitor:not([hidden])'))return;
  const total=Date.now()-mark.start;
  const times=[total,mark.back-mark.start,mark.sent-mark.back,mark.received-mark.sent,total-(mark.received-mark.start)];
  if(!times.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1200000))return;
  try{sessionStorage.setItem(CLOCK,JSON.stringify(times))}catch{}
  showLoginTime();
  trace('Login '+total+' ms');
  hubCall('timing',current.ticket,times).catch(()=>trace('Timing report unavailable'));
 }))
}
export function profileURL(login,scope){
 if(!/^[a-z0-9_]{1,25}$/i.test(login))throw Error('invalid');
 const u=new URL(ROOT);u.searchParams.set('profile',login.toLowerCase());
 if(/^[a-f0-9]{32}$/.test(scope||''))u.searchParams.set('campaign',scope);
 return u.href
}
export function temporary(e){
  return e instanceof TypeError||['TimeoutError','AbortError'].includes(e.name)
    ||['server','badReply','limited','timeout','connect','interrupted'].includes(e.message);
}
async function recover(task,valid,notify){
  const delays=[350];
  for(let n=0;;n++){
    if(!valid())fail('cancelled');
    try{return await task()}catch(e){
      if(!temporary(e)||n===delays.length)throw e;
      notify?.(n+1);
      const ms=e.message==='limited'?Math.max(4000,delays[n]):delays[n];
      await new Promise(resolve=>setTimeout(resolve,ms+Math.random()*180));
    }
  }
}
const SESSION='blthub.device.v2',LEGACY='blthub.tab.v1';
let current,timer,refreshing;
function stored(){
 try{
  const v=JSON.parse(localStorage.getItem(SESSION));
  if(v?.account?.login&&v.expires>Date.now()&&/^[a-f0-9]{64}$/.test(v.device))return v;
  const old=JSON.parse(sessionStorage.getItem(LEGACY));
  if(old?.account?.login&&old.until>Date.now()&&/^[a-f0-9]{64}$/.test(old.ticket))return old;
 }catch{}
 return null;
}
export function saved(){return !!stored()}
function persist(s){
 const {device,expires,account,ticket,until}=s;
 try{
  localStorage.setItem(SESSION,JSON.stringify({device,expires,account,ticket,until}));
  sessionStorage.removeItem(LEGACY);
 }catch{fail('storage')}
}
export function forget(){
 clearTimeout(timer);
 const prior=current;current=null;discardPrivate();clearHandoff();
 try{
  if(!prior?.device||stored()?.device===prior.device)localStorage.removeItem(SESSION);
  sessionStorage.removeItem(LEGACY);
 }catch{}
}
// One request per connection. The credential is sent only in a TLS frame
// after connection, never in the URL. No browser CORS preflight.
// Count the first request of a document, including a cached profile's revalidation.
const VISIT='blthub.visitWindow19';
function pageName(){
 if(location.pathname.endsWith('/perks.html'))return 'perks';
 const params=new URLSearchParams(requestedSearch());
 if(/^\/BLTHub\/@/.test(location.pathname)||params.has('profile'))return 'profile';
 const section=params.get('page');
 if(section==='retinue')return 'cabinet';
 return ['cabinet','leaders','players','guide','classes'].includes(section)?section:'home'
}
let firstPage=true;
function sendCommand(ws,action,secret,slot){
 const session=stored();
 const publicRead=['population','board','visit','view'].includes(action);
 // On a Twitch redirect, the grant identifies the returning visitor.
 const attach=firstPage&&!['summary','activity','close','closeTicket','timing'].includes(action)
  &&(!returning||action==='create'||action==='view')
  &&!(publicRead&&session&&session.until<=Date.now()+1500&&action!=='view');
 const payload={action,secret,slot};
 if(attach){
  if(publicRead&&session)payload.secret=session.ticket||'unknown';
  payload.page=pageName();
  const now=Date.now(),state=action==='create'||session?'member':'guest';
  let previous;
  try{previous=JSON.parse(localStorage.getItem(VISIT))}catch{}
  payload.arrival=action==='create'||previous?.state!==state||!Number.isFinite(previous?.at)||
    now-previous.at>=1800000||now<previous.at;
  ws.send(JSON.stringify(payload));firstPage=false;
  try{localStorage.setItem(VISIT,JSON.stringify({state,at:now}))}catch{}
 }else ws.send(JSON.stringify(payload));
}
// Only use a standalone view when the page needed no data (cache or static pages).
export function completeView(){
 const send=async()=>{
  if(!firstPage||document.visibilityState==='hidden')return;
  // A saved 30-day device can outlive its short Hub session. Reuse the
  // normal renewal path on public sections. Never block the page on it.
  const prior=stored();
  if(!returning&&prior?.device&&prior.until<=Date.now()+1500){
   if(!current&&location.origin===new URL(ROOT).origin&&self===top){
    current=prior;
    prior.expire=()=>{if(current===prior){clearTimeout(timer);current=null}};
   }
   if(current?.device===prior.device){
    try{await ensure(current)}catch{}
   }
   if(!firstPage)return;
  }
  hubCall('view','','',4000).catch(()=>{});
 };
 const fallback=()=>{if(firstPage)setTimeout(send,900)};
 fallback();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)fallback()});
 window.addEventListener('pageshow',e=>{if(e.persisted){firstPage=true;fallback()}});
}
export async function ownerReport(action,options=''){
 const s=current;await ensure(s);
 if(!s||s!==current||!['activity','summary'].includes(action))fail('expired');
 const reply=await hubCall(action,s.ticket,options);
 if(s!==current)fail('cancelled');
 return reply;
}
export function hubCall(action,secret='',slot='',timeout=5500,signal){
 return new Promise((resolve,reject)=>{
  const started=performance.now();
  const ws=new WebSocket(BASE.replace('https:','wss:')+'/functions/v1/hub-login');
  let done=false,body='',sent=false;
  const cancel=()=>end('cancelled');
  const timer=setTimeout(()=>end(sent?'timeout':'connect'),timeout);
  signal?.addEventListener('abort',cancel,{once:true});
  function end(reason,status){
   if(done)return;
   done=true;clearTimeout(timer);
   signal?.removeEventListener('abort',cancel);
   ws.onclose=ws.onerror=ws.onmessage=ws.onopen=null;
   try{ws.close()}catch{}
   if(reason!=='cancelled')trace('Hub '+action+' '+(reason||status)+' '+Math.round(performance.now()-started)+' ms'+(sent&&reason?' · '+body.length+' chars':''));
   if(reason)return reject(Error(reason));
   if(status!==200)return reject(Error(status===401||status===403?'expired':status===429?'limited':status>=500?'server':'invalid'));
   try{resolve(JSON.parse(body))}catch{reject(Error('badReply'))}
  }
  ws.onopen=()=>{
   try{sendCommand(ws,action,secret,slot);sent=true}catch{end('connect')}
  };
  ws.onmessage=e=>{
   try{
    const msg=JSON.parse(e.data);
    if(typeof msg.part==='string'){
     body+=msg.part;
     if(body.length>1100000)end('badReply');
    }else if(Number.isInteger(msg.status))end('',msg.status);
    else end('badReply')
   }catch{end('badReply')}
  };
  ws.onerror=ws.onclose=()=>end(sent?'interrupted':'connect');
 })
}
async function device(action,secret){
 let data;
 try{data=await hubCall(action,secret)}
 catch(e){
  // A failed handshake sent nothing. Never replay a transmitted login.
  if(e.message!=='connect')throw e;
  data=await hubCall(action,secret,'',3500)
 }
 if(action!=='close'&&(!/^[a-f0-9]{64}$/.test(data.session)||!/^[a-f0-9]{64}$/.test(data.device)||!data.login||!/^[1-9][0-9]{0,23}$/.test(data.uid)||!data.ttl))fail('badReply');
 return data;
}
function grant(s,data){
 if(s.account.uid&&s.account.uid!==data.uid)throw Error('expired');
 s.device=data.device;s.expires=data.expires;s.ticket=data.session;
 s.until=Date.now()+Math.min(data.ttl,3600)*1000;
 s.account.uid=data.uid;
 s.account.login=data.login;
 persist(s);
}
function schedule(s,delay){
 if(current!==s)return;
 clearTimeout(timer);
 const left=s.until-Date.now();
 timer=setTimeout(async()=>{
  if(current!==s)return;
  if(!s.device||Date.now()>=s.expires)return s.expire();
  try{await renew(s)}
  catch(e){
   if(current!==s)return;
   if(e.message==='expired')return s.expire();
   trace('Session retry');schedule(s,20000)
  }
 },delay??Math.max(1000,left-(s.device&&left>90000?60000:0)));
}
async function renew(s){
 if(!s.device)fail('expired');
 if(refreshing?.s===s)return refreshing.promise;
 const task=async()=>{
  if(current!==s)fail('cancelled');
  const latest=stored();
  if(latest?.device!==s.device)fail('cancelled');
  if(latest.until>Date.now()+65000&&latest.ticket!==s.ticket)Object.assign(s,latest);
  else{
   const next=await device('renew',s.device);
   if(current!==s||stored()?.device!==s.device)fail('cancelled');
   grant(s,next)
  }
  schedule(s);
 };
 const job={s};refreshing=job;
 job.promise=(navigator.locks?navigator.locks.request('blthub-renew',task):task()).finally(()=>{if(refreshing===job)refreshing=null});
 return job.promise;
}
async function ensure(s){
 if(!s||current!==s)fail('expired');
 if(s.until<=Date.now()+1500)await renew(s)
}
export function restore(expire){
 const s=stored();if(!s)return null;
 checkRoot();current=s;s.expire=expire;
 // The Hub identity is local. Only the API can authorize a private read or write.
 schedule(s);
 return s.account;
}
export function reconcile(){
 const s=stored();
 if(current&&s&&current.device===s.device&&current.account.uid===s.account.uid&&current.account.login===s.account.login){
  if(s.until>current.until){Object.assign(current,s);schedule(current)}
  return;
 }
 if(!current&&!s)return;
 clearTimeout(timer);current=null;discardPrivate();
 window.dispatchEvent(new Event('hubaccountchange'));
}
window.addEventListener('storage',e=>{
 if(e.key===SESSION||e.key===null)reconcile();
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&current&&current.until<Date.now()+30000)schedule(current,1);
});
const PRIVATE='blthub.panel15';
export function discardPrivate(){
 try{sessionStorage.removeItem(CLOCK);sessionStorage.removeItem(PRIVATE);sessionStorage.removeItem('blthub.draft15')}catch{}
}
export function cachedPanel(slot){
 try{
  const v=JSON.parse(sessionStorage.getItem(PRIVATE));
  if(!current||!v||!current.account.uid||v.viewer!==current.account.uid||v.until<=Date.now()||current.until<=Date.now())return;
  const snapshot=v.slots[slot||v.last];
  if(snapshot?.data?.version===1)return {...snapshot,status:'archive',online:false,canPick:false,sameWorld:false};
 }catch{}
}
export function rememberPanel(value){
 if(!current||!value.profile||value.data?.version!==1||!value.updated||value.status==='pending')return;
 try{
  const old=JSON.parse(sessionStorage.getItem(PRIVATE));
  const viewer=current.account.uid;
  if(!viewer)return;
  const slots=old?.viewer===viewer&&old.until>Date.now()?old.slots:{};
  const {data,profile,profiles,updated,sharing,scope}=value;
  slots[profile]={data,profile,profiles,updated,sharing,scope};
  sessionStorage.setItem(PRIVATE,JSON.stringify({viewer,last:profile,slots,until:Math.min(current.until,Date.now()+1800000)}));
 }catch{}
}
// Reuse the same ticket-scoped RPC and request UUID. The server deduplicates
// sync:<uuid> and polls. Never replay a collection change through this path.
async function panelOverHttp(ticket,op,chosen,timeout,signal){
 const started=performance.now();
 const controller=new AbortController();
 const abort=()=>controller.abort();
 const timer=setTimeout(abort,timeout);
 signal?.addEventListener('abort',abort,{once:true});
 let status='interrupted';
 try{
   const response=await fetch(BASE+'/rest/v1/rpc/hub_panel',{
     method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
     headers:{apikey:API_KEY,'Content-Type':'application/json'},
     body:JSON.stringify({ticket,op,chosen}),signal:controller.signal
   });
   status=response.status;
   if(!response.ok)fail(status===429?'limited':status>=500||status===408?'server':'access');
   const result=await response.json();
   if(!result?.status)fail('badReply');
   return result;
 }catch(e){
   if(controller.signal.aborted){status=status===200?'body timeout':'timeout';fail('timeout')}
   if(e instanceof SyntaxError)fail('badReply');
   throw e;
 }finally{
   clearTimeout(timer);
   signal?.removeEventListener('abort',abort);
   if(!signal?.aborted)trace('HTTPS '+op+' '+status+' '+Math.round(performance.now()-started)+' ms');
 }
}
// Only reads may overlap. Give a slow primary time to finish even after
// starting the alternate transport. Either successful reply closes the other.
function readPanel(session,op,arg,timeout){
 return new Promise((resolve,reject)=>{
   const stop=new AbortController(),start=performance.now();
   let started=false,failed=0;
   const timer=setTimeout(alternate,Math.min(1100,timeout/2));
   function finish(fn,value){
     if(stop.signal.aborted)return;
     clearTimeout(timer);
     stop.abort();
     fn(value);
   }
   function failedRead(e){
     if(stop.signal.aborted)return;
     if(!temporary(e)||e.message==='limited'||++failed===2)return finish(reject,e);
     alternate();
   }
   function accept(data){
     if(!data?.status)return failedRead(Error('badReply'));
     finish(resolve,data);
   }
   function alternate(){
     if(started||stop.signal.aborted)return;
     started=true;
     trace('alternate WSS '+op+' req='+requestTag(arg));
     if(current?.ticket!==session)return finish(reject,Error('cancelled'));
     const left=Math.floor(timeout-(performance.now()-start));
     if(left<=0)return finish(reject,Error('timeout'));
     hubCall(op,session,arg,left,stop.signal).then(accept,failedRead);
   }
   panelOverHttp(session,op,arg,timeout,stop.signal).then(accept,failedRead);
 });
}
async function rpc(session,op,chosen='',timeout=7500){
 const arg=chosen||'';
 if(op==='read'||op==='poll')return readPanel(session,op,arg,timeout);
 if(op!=='sync')return hubCall(op==='close'?'closeTicket':op,session,arg,timeout);
 const start=performance.now();
 try{
   return await panelOverHttp(session,op,arg,Math.min(2700,Math.ceil(timeout/2)));
 }catch(e){
   const remaining=Math.floor(timeout-(performance.now()-start));
   if(!temporary(e)||e.message==='limited'||remaining<200||current?.ticket!==session)throw e;
   trace('retry WSS sync req='+requestTag(arg));
   return hubCall(op,session,arg,remaining);
 }
}
export async function sync(op,chosen,notify,once=false,timeout=7500){
  const s=current;
  await ensure(s);
  const valid=()=>current===s;
  // A retry shares its original request id. Picks are never submitted twice.
  const key=op==='sync'?'sync:'+crypto.randomUUID():chosen;
  async function get(action,arg){
    const used=s.ticket;
    if(action==='sync'||action==='poll')trace('start '+action+' req='+requestTag(arg));
    const value=await rpc(used,action,arg,timeout);
    if(!value?.status)fail('badReply');
    if(action==='sync'||action==='poll'||action==='read'){
      const id=requestTag(value.signal||value.request||arg);
      const left=Number.isFinite(value.remaining)?' remainingMs='+Math.round(value.remaining):'';
      trace(action+' req='+id+' '+value.status+' online='+Boolean(value.online)+left);
    }
    if(value.status==='expired'&&valid()&&used!==s.ticket)fail('server');
    return value;
  }
  let data;
  if(op==='pick'||op==='equip'){
    try{
      data=op==='equip'?await design('equip',chosen.slot,chosen.revision,chosen.id):await hubCall('pick',s.ticket,{profile:chosen.slot,revision:chosen.revision,choice:chosen.id},7500);
      if(!data?.status)fail('badReply');
    }catch(e){
      if(!temporary(e))throw e;
      notify?.(1);
      await new Promise(resolve=>setTimeout(resolve,750));
      data=await recover(()=>get('poll',''),valid,notify);
      if(data.status==='done'&&data.updated===chosen.revision)fail('unconfirmed');
    }
  }else if(op==='poll'||op==='read'||op==='players'||once)data=await get(op,key);
  else data=await recover(()=>get(op,key),valid,notify);
  if(!valid())fail('cancelled');
  if(data.status==='expired'&&s.device){await renew(s);data=await get(['sync','read','players'].includes(op)?op:'poll',typeof key==='string'?key:'')}
  if(data.status==='expired'||data.status==='closed')fail('expired');
  if(op==='poll'&&key&&data.status==='done'&&data.request!==key)fail('unconfirmed');
  return data;
}
// Twitch returns the bearer in the fragment. During the exchange only, keep
// a reload-safe envelope split between this history entry and this tab.
// Neither storage area receives a plaintext Twitch token.
const HANDOFF='blthub.oauth.resume15';
const callbackParams=new URLSearchParams(location.hash.slice(1));
const returning=callbackParams.has('access_token')||callbackParams.has('error')||!!history.state?.hubReturn;
export function isCallback(){return returning}
function pendingAuth(){
 try{return JSON.parse(sessionStorage.getItem(PENDING))}catch{return null}
}
function returnRoute(pending){
 return /^\?page=(cabinet|players|retinue)(&|$)/.test(pending?.route||'')?pending.route:'';
}
export function requestedSearch(){
 return returning?returnRoute(pendingAuth()):location.search;
}
function clearHandoff(){
 try{sessionStorage.removeItem(HANDOFF);sessionStorage.removeItem(PENDING)}catch{}
}
export function canRetryLogin(){
 try{return !!history.state?.hubReturn&&JSON.parse(sessionStorage.getItem(HANDOFF))?.until>Date.now()}
 catch{return false}
}
function endReturn(pending){
 history.replaceState(null,'',location.pathname+returnRoute(pending));
 clearHandoff()
}
async function callbackToken(pending){
 if(!pending?.state||!Number.isFinite(pending.time)||Date.now()-pending.time>600000||Date.now()<pending.time)fail('invalid');
 const aad=new TextEncoder().encode(pending.state);
 if(history.state?.hubReturn){
  const envelope=JSON.parse(sessionStorage.getItem(HANDOFF));
  if(!envelope||Date.now()>envelope.until)fail('invalid');
  const key=await crypto.subtle.importKey('raw',new Uint8Array(history.state.hubReturn),'AES-GCM',false,['decrypt']);
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(envelope.iv),additionalData:aad},key,new Uint8Array(envelope.body));
  return new TextDecoder().decode(plain);
 }
 if(pending.state!==callbackParams.get('state'))fail('invalid');
 if(callbackParams.has('error'))fail(callbackParams.get('error')==='access_denied'?'cancelled':'invalid');
 const token=callbackParams.get('access_token');
 if(!token||callbackParams.get('token_type')?.toLowerCase()!=='bearer')fail('invalid');
 const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
 const key=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
 const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,new TextEncoder().encode(token));
 sessionStorage.setItem(HANDOFF,JSON.stringify({body:[...new Uint8Array(body)],iv:[...iv],until:Date.now()+90000}));
 history.replaceState({hubReturn:[...raw]},'',location.pathname+returnRoute(pending));
 callbackParams.delete('access_token');
 return token;
}
export async function finish(expire){
 if(!returning)return restore(expire);
 checkRoot();
 const pending=pendingAuth();
 let leaving=false,keep=false;
 const hide=()=>{leaving=true};
 window.addEventListener('pagehide',hide,{once:true});
 try{
  const token=await callbackToken(pending);
  // hub-login verifies client ID, user, scopes and lifetime against Twitch.
  // The optional avatar must never block the login or the destination page.
  if(!pending.back){
   pending.back=Math.max(pending.time,Math.min(Date.now(),Math.round(performance.timeOrigin)));
   sessionStorage.setItem(PENDING,JSON.stringify(pending));
  }
  const sent=Date.now();
  const data=await device('create',token);
  const received=Date.now();
  const account={uid:data.uid,name:data.display||data.login,login:data.login,photo:data.photo};
  const s={account,expire};
  discardPrivate();grant(s,data);current=s;schedule(s);
  measured={s,start:pending.time,back:pending.back,sent,received};
  return account;
 }catch(e){
  if(temporary(e)&&canRetryLogin()){
   keep=true;
   const state=pending.state;
   const until=JSON.parse(sessionStorage.getItem(HANDOFF)).until;
   setTimeout(()=>{
    if(history.state?.hubReturn&&pendingAuth()?.state===state)endReturn(pending)
   },Math.max(0,until-Date.now()));
  }
  throw e;
 }finally{
  window.removeEventListener('pagehide',hide);
  callbackParams.delete('access_token');
  // A cancelled fetch can reject after pagehide. Do not erase the next
  // document's pending exchange when the viewer refreshes this tab.
  if(!leaving&&!keep)endReturn(pending);
 }
}
export async function logout(){
 const s=current;forget();if(!s)return;
 if(s.device)await device('close',s.device);
 else await rpc(s.ticket,'close')
}

export async function fittingSnapshot(signal){
 const s=current;
 await ensure(s);
 const response=await fetch('https://blthub-taom.pages.dev/api/avatar',{
   method:'POST',body:s.ticket,credentials:'omit',cache:'no-store',redirect:'error',
   referrerPolicy:'no-referrer',signal
 });
 if(current!==s)fail('cancelled');
 if(response.status===401)fail('expired');
 if(response.status===404)return null;
 if(!response.ok)fail('server');
 return response.json();
}
export async function design(action,slot,revision,choice){
 const s=current;
 await ensure(s);
 const data=await hubCall('design',s.ticket,{profile:slot,revision,choice,mode:action},7500);
 if(current!==s)fail('cancelled');
 if(data?.status==='expired'){s.expire();fail('expired')}
 return data;
}
export async function lookup(nickname){
 try{return await hubCall('visit','',nickname,3500)}
 catch(e){
  if(!temporary(e)||!navigator.onLine||e.message==='limited')throw e;
  return hubCall('visit','',nickname,3500)
 }
}
// Share one Realtime connection across public invalidations and the viewer's
// short-lived job. Only authenticated HTTPS reads can deliver profile data.
const topics=new Map();
let realtime=null,retry,beat,sequence=0,backoff=500,pingRef=null,priorPing=null;
const ref=()=>String(++sequence);
function sendFrame(topic,event,payload,id){
 realtime.send(JSON.stringify({topic,event,payload,ref:id}));
}
function joinChannel(topic,entry){
 entry.id=ref();entry.start=performance.now();
 entry.joined=false;
 clearTimeout(entry.timer);
 entry.timer=setTimeout(()=>disconnect('join timeout'),12000);
 sendFrame(topic,'phx_join',{config:{broadcast:{self:false,ack:false},
   presence:{enabled:false},postgres_changes:[],private:false}},entry.id);
}
function disconnect(reason){
 const old=realtime;
 realtime=null;priorPing=pingRef=null;
 clearTimeout(beat);clearTimeout(retry);
 for(const entry of topics.values()){clearTimeout(entry.timer);entry.joined=false}
 if(old){
   old.onclose=old.onerror=old.onmessage=old.onopen=null;
   try{old.close()}catch{}
 }
 if(!topics.size||navigator.onLine===false)return;
 trace('WS reconnect '+reason);
 retry=setTimeout(openRealtime,backoff+Math.random()*350);
 backoff=Math.min(15000,backoff*2);
}
let pingAt=0,previousAt=0;
function heartbeat(){
 if(realtime?.readyState!==1)return;
 if(priorPing!==null)return disconnect('heartbeat timeout');
 priorPing=pingRef;previousAt=pingAt;pingAt=performance.now();
 pingRef=ref();
 sendFrame('phoenix','heartbeat',{},pingRef);
 beat=setTimeout(heartbeat,10000);
}
function openRealtime(){
 if(realtime||!topics.size||navigator.onLine===false)return;
 clearTimeout(retry);
 try{realtime=new WebSocket(BASE.replace('https:','wss:')+'/realtime/v1/websocket?vsn=1.0.0&apikey='+encodeURIComponent(API_KEY))}
 catch{return disconnect('connect')}
 const ws=realtime;
 beat=setTimeout(()=>disconnect('connect timeout'),12000);
 ws.onopen=()=>{
   clearTimeout(beat);
   beat=setTimeout(heartbeat,20000);
   for(const [topic,entry] of topics)joinChannel(topic,entry);
 };
 ws.onmessage=e=>{
   if(realtime!==ws)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.topic==='phoenix'&&m.event==='phx_reply'&&pingRef!==null&&(m.ref===pingRef||(priorPing!==null&&m.ref===priorPing))){
     if(m.payload?.status!=='ok')return disconnect('heartbeat rejected');
     trace('WS pong rttMs='+Math.round(performance.now()-(m.ref===pingRef?pingAt:previousAt)));
     priorPing=pingRef=null;backoff=500;clearTimeout(beat);beat=setTimeout(heartbeat,20000);
     return;
   }
   const entry=topics.get(m.topic);
   if(!entry)return;
   if(m.event==='phx_reply'&&m.ref===entry.id){
     if(m.payload?.status!=='ok')return disconnect('join rejected');
     if(entry.joined)return;
     entry.joined=true;clearTimeout(entry.timer);trace('WS joined '+(m.topic.startsWith('realtime:blt-v-')?'req='+requestTag(m.topic.slice(-36)):'public')+' ms='+Math.round(performance.now()-entry.start));
     for(const listener of entry.listeners)listener.onJoin?.();
   }else if(m.event==='broadcast'&&entry.joined){
     for(const listener of entry.listeners)listener.onEvent(m.payload?.event);
   }else if(m.event==='phx_error'||m.event==='phx_close'||(m.event==='system'&&m.payload?.status==='error')){
     disconnect('channel');
   }
 };
 ws.onclose=e=>disconnect('code '+e.code);
 ws.onerror=()=>disconnect('transport');
}
window.addEventListener('online',openRealtime);
window.addEventListener('offline',()=>disconnect('offline'));
function subscribe(topic,onEvent,onJoin){
 const listener={onEvent,onJoin};
 let entry=topics.get(topic);
 if(!entry){
   entry={listeners:new Set(),joined:false};
   topics.set(topic,entry);
   if(realtime?.readyState===1)joinChannel(topic,entry);
   else if(!realtime&&topics.size===1)openRealtime();
 }else if(entry.joined)queueMicrotask(()=>{if(entry.listeners.has(listener))onJoin?.()});
 entry.listeners.add(listener);
 return ()=>{
   if(!entry.listeners.delete(listener)||entry.listeners.size)return;
   clearTimeout(entry.timer);topics.delete(topic);
   if(!topics.size)disconnect('idle');
   else if(realtime?.readyState===1)sendFrame(topic,'phx_leave',{},ref());
 };
}
export function watch(id){
 if(!/^[a-f0-9-]{36}$/.test(id))fail('badReply');
 let woken=false,pending,timer;
 const wake=()=>{woken=true;clearTimeout(timer);pending?.();pending=null};
 const stop=subscribe('realtime:blt-v-'+id,x=>{if(x==='wake'){trace('WS wake req='+requestTag(id));wake()}},wake);
 return {stop(){stop();wake()},async wait(ms){
  if(!woken)await new Promise(resolve=>{pending=resolve;timer=setTimeout(resolve,ms)});
  const result=woken;woken=false;pending=null;return result
 }};
}
export function followChanges(fn){
 let timer,joined=false,dirty=false,stop;
 const refresh=()=>{
  if(document.hidden){dirty=true;return}
  dirty=false;clearTimeout(timer);timer=setTimeout(fn,450)
 };
 function start(){stop=subscribe('realtime:blt-public14',x=>{if(x==='refresh')refresh()},()=>{if(joined)refresh();joined=true})}
 start();
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&dirty)refresh()});
 window.addEventListener('pagehide',()=>{clearTimeout(timer);stop()});
 window.addEventListener('pageshow',e=>{if(e.persisted)start()});
}
