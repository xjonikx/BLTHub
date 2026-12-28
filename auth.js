import { CLIENT_ID, BASE, API_KEY } from './config.js?v=release16a';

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
  events.push(new Date().toLocaleTimeString()+'  '+text);
  if(events.length>24)events.shift();
  const out=document.querySelector('#transport pre');
  if(out)out.textContent=events.join('\n');
}
async function request(url,options,timeout=7000){
  const operation=new URL(url).pathname.split('/').pop();
  const started=performance.now();
  let res;
  try{res=await fetch(url,{...options,signal:AbortSignal.timeout(timeout),cache:options.method==='POST'?'default':'no-store',
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  }catch(e){
    trace(operation+' '+e.name+' '+Math.round(performance.now()-started)+' ms'+(navigator.onLine?'':' offline'));throw e;
  }
  trace(operation+' HTTP '+res.status+' '+Math.round(performance.now()-started)+' ms');
  if(!res.ok){
    if(res.status===401||res.status===403)fail(url.includes('/rest/v1/rpc/')?'access':'expired');
    if(res.status===429)fail('limited');
    if(res.status>=500||res.status===408)fail('server');
    fail('invalid');
  }
  try{return await res.json()}catch{fail('badReply')}
}
function temporary(e){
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
export function hubCall(action,secret='',slot='',timeout=5500){
 return new Promise((resolve,reject)=>{
  const started=performance.now();
  const ws=new WebSocket(BASE.replace('https:','wss:')+'/functions/v1/hub-login');
  let done=false,body='',sent=false;
  const timer=setTimeout(()=>end(sent?'timeout':'connect'),timeout);
  function end(reason,status){
   if(done)return;
   done=true;clearTimeout(timer);
   ws.onclose=ws.onerror=ws.onmessage=ws.onopen=null;
   try{ws.close()}catch{}
   trace('Hub '+action+' '+(reason||status)+' '+Math.round(performance.now()-started)+' ms');
   if(reason)return reject(Error(reason));
   if(status!==200)return reject(Error(status===401||status===403?'expired':status===429?'limited':status>=500?'server':'invalid'));
   try{resolve(JSON.parse(body))}catch{reject(Error('badReply'))}
  }
  ws.onopen=()=>{
   try{ws.send(JSON.stringify({action,secret,slot}));sent=true}catch{end('connect')}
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
 if(action!=='close'&&(!/^[a-f0-9]{64}$/.test(data.session)||!/^[a-f0-9]{64}$/.test(data.device)||!data.login||!data.ttl))fail('badReply');
 return data;
}
function grant(s,data){
 s.device=data.device;s.expires=data.expires;s.ticket=data.session;
 s.until=Date.now()+Math.min(data.ttl,3600)*1000;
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
 if(current&&s&&current.device===s.device&&current.account.login===s.account.login){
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
 try{sessionStorage.removeItem(PRIVATE);sessionStorage.removeItem('blthub.draft15')}catch{}
}
export function cachedPanel(slot){
 try{
  const v=JSON.parse(sessionStorage.getItem(PRIVATE));
  if(!current||!v||v.owner!==current.account.login||v.until<=Date.now()||current.until<=Date.now())return;
  const snapshot=v.slots[slot||v.last];
  if(snapshot?.data?.version===1)return {...snapshot,status:'archive',online:false,canPick:false,sameWorld:false};
 }catch{}
}
export function rememberPanel(value){
 if(!current||!value.profile||value.data?.version!==1||!value.updated||value.status==='pending')return;
 try{
  const old=JSON.parse(sessionStorage.getItem(PRIVATE));
  const owner=current.account.login;
  const slots=old?.owner===owner&&old.until>Date.now()?old.slots:{};
  const {data,profile,profiles,updated,sharing,scope}=value;
  slots[profile]={data,profile,profiles,updated,sharing,scope};
  sessionStorage.setItem(PRIVATE,JSON.stringify({owner,last:profile,slots,until:Math.min(current.until,Date.now()+1800000)}));
 }catch{}
}
function rpc(session,op,chosen='',timeout=7500){
  if(op==='read')return hubCall('read',session,chosen||'',timeout);
  return request(BASE+'/rest/v1/rpc/hub_panel',{method:'POST',
    headers:{apikey:API_KEY,'Content-Type':'application/json'},body:JSON.stringify({ticket:session,op,chosen})},timeout);
}
export async function sync(op,chosen,notify,once=false,timeout=7500){
  const s=current;
  await ensure(s);
  const valid=()=>current===s;
  // A retry shares its original request id. Picks are never submitted twice.
  const key=op==='sync'?'sync:'+crypto.randomUUID():chosen;
  async function get(action,arg){
    const used=s.ticket;
    const value=await rpc(used,action,arg,timeout);
    if(!value?.status)fail('badReply');
    if(value.status==='expired'&&valid()&&used!==s.ticket)fail('server');
    return value;
  }
  let data;
  if(op==='pick'||op==='equip'){
    try{
      data=op==='equip'?await design('equip',chosen.slot,chosen.revision,chosen.id):await request(BASE+'/rest/v1/rpc/hub_pick',{method:'POST',
        headers:{apikey:API_KEY,'Content-Type':'application/json'},
        body:JSON.stringify({ticket:s.ticket,slot_name:chosen.slot,revision:chosen.revision,choice:chosen.id})},7500);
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
 return /^\?page=(cabinet|players)(&|$)/.test(pending?.route||'')?pending.route:'';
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
export async function finish(expire,onPhoto){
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
  const data=await device('create',token);
  const account={name:data.login,login:data.login};
  const s={account,expire};
  discardPrivate();grant(s,data);current=s;schedule(s);
  request('https://api.twitch.tv/helix/users',{headers:{'Client-Id':CLIENT_ID,Authorization:'Bearer '+token}},4500)
   .then(info=>{
    const u=info?.data?.[0];
    if(current!==s||u?.id!==data.uid||u.login!==data.login||stored()?.device!==s.device)return;
    account.name=u.display_name||data.login;account.photo=u.profile_image_url;
    persist(s);onPhoto(account);
   }).catch(()=>{});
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

export async function design(action,slot,revision,choice){
 const s=current;
 await ensure(s);
 const data=await request(BASE+'/rest/v1/rpc/hub_design',{method:'POST',
  headers:{apikey:API_KEY,'Content-Type':'application/json'},
  body:JSON.stringify({ticket:s.ticket,slot_name:slot??null,revision:revision??null,choice,action})},7500);
 if(current!==s)fail('cancelled');
 if(data?.status==='expired'){s.expire();fail('expired')}
 return data;
}
export function lookup(nickname){
 return request(BASE+'/rest/v1/rpc/hub_visit',{method:'POST',
  headers:{apikey:API_KEY,'Content-Type':'application/json'},body:JSON.stringify({nickname})});
}
// Broadcast invalidates cached state. Read once after join to close the subscribe/commit race.
function subscribe(topic,onEvent,onJoin){
 let ws,beat,retry,stopped=false,delay=300,seq=1,last=0;
 function open(){
  if(stopped)return;
  const socket=ws=new WebSocket(BASE.replace('https:','wss:')+'/realtime/v1/websocket?vsn=1.0.0&apikey='+encodeURIComponent(API_KEY));
  const send=(key,event,payload,ref)=>socket.send(JSON.stringify({topic:key,event,payload,ref}));
  last=Date.now();
  beat=setInterval(()=>{
   if(Date.now()-last>25000)return socket.close();
   if(socket.readyState===1)send('phoenix','heartbeat',{},String(++seq));
  },10000);
  socket.onopen=()=>send(topic,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}},'1');
  socket.onmessage=e=>{
   if(stopped||socket!==ws)return;
   let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.event==='phx_reply'&&m.payload?.status==='ok'){
    last=Date.now();
    if(m.topic===topic&&m.ref==='1'){delay=300;trace('WS joined');onJoin?.()}
   }else if(m.topic===topic&&m.event==='broadcast')onEvent(m.payload?.event);
   else if(m.topic===topic)socket.close();
  };
  socket.onclose=()=>{
   clearInterval(beat);
   if(!stopped){trace('WS reconnect');retry=setTimeout(open,delay);delay=Math.min(4000,delay*2)}
  };
 }
 open();
 return ()=>{stopped=true;clearInterval(beat);clearTimeout(retry);ws?.close()}
}
export function watch(id){
 if(!/^[a-f0-9-]{36}$/.test(id))fail('badReply');
 let woken=false,pending,timer;
 const wake=()=>{woken=true;clearTimeout(timer);pending?.();pending=null};
 const stop=subscribe('realtime:blt-v-'+id,x=>{if(x==='wake'){trace('WS wake');wake()}},wake);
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
