import { CLIENT_ID, BASE, API_KEY } from './config.js?v=release14a';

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
async function request(url,options,timeout=16000){
  const operation=new URL(url).pathname.split('/').pop();
  const started=performance.now();
  let res;
  try{res=await fetch(url,{...options,signal:AbortSignal.timeout(timeout),cache:'no-store',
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
    ||['server','badReply','limited'].includes(e.message);
}
async function recover(task,valid,notify){
  const delays=[550,1200,2400,4800];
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
let current,timer,initial,refreshing;
export function takeInitial(){const data=initial;initial=undefined;return data}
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
 const prior=current;current=null;initial=undefined;
 try{
  if(!prior?.device||stored()?.device===prior.device)localStorage.removeItem(SESSION);
  sessionStorage.removeItem(LEGACY);
 }catch{}
}
async function device(action,secret){
 const headers={apikey:API_KEY,'x-hub-action':action};
 headers[action==='create'?'x-hub-token':'x-hub-device']=secret;
 const data=await request(BASE+'/functions/v1/hub-login',{method:'POST',headers});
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
async function resume(expire){
 const s=stored();if(!s)return null;
 checkRoot();current=s;s.expire=expire;
 try{
  await ensure(s);
  const params=new URLSearchParams(location.search),full=params.get('page')==='cabinet';
  const read=()=>rpc(s.ticket,full?'read':'check',full?params.get('slot')||'':'');
  let panel=await recover(read,()=>current===s);
  if(panel?.status==='expired'&&s.device){await renew(s);panel=await read()}
  if(!panel?.status)fail('badReply');
  if(['expired','closed'].includes(panel.status))fail('expired');
  if(full)initial=panel;
  schedule(s);return s.account;
 }catch(e){if(e.message==='expired')forget();throw e}
}
window.addEventListener('storage',e=>{
 if(e.key!==SESSION&&e.key!==null)return;
 const s=stored();
 if(!s||s.device!==current?.device){location.reload();return}
 if(current&&s.until>current.until){Object.assign(current,s);schedule(current)}
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&current&&current.until<Date.now()+30000)schedule(current,1);
});
async function verify(token){
  const check=await request(OAUTH+'validate',{headers:{Authorization:'OAuth '+token}});
  if(!check.user_id||!check.login||check.client_id!==CLIENT_ID||!(check.expires_in>0)||check.scopes?.length)fail('invalid');
  return check;
}
function rpc(session,op,chosen='',timeout=7500){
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
  }else if(op==='poll'||once&&op==='read')data=await get(op,key);
  else data=await recover(()=>get(op,key),valid,notify);
  if(!valid())fail('cancelled');
  if(data.status==='expired'&&s.device){await renew(s);data=await get(op==='sync'?'sync':op==='read'?'read':'poll',typeof key==='string'?key:'')}
  if(data.status==='expired'||data.status==='closed')fail('expired');
  return data;
}
export async function finish(expire){
  const params=new URLSearchParams(location.hash.length>1?location.hash.slice(1):location.search);
  if(!params.has('access_token')&&!params.has('error')&&!params.has('code'))return resume(expire);
  history.replaceState(null,'',location.pathname);
  checkRoot();
  let pending;
  try{
    pending=JSON.parse(sessionStorage.getItem(PENDING));
    sessionStorage.removeItem(PENDING);
  }catch{fail('storage')}
  if(!pending?.state||pending.state!==params.get('state')||!Number.isFinite(pending.time)||
     Date.now()-pending.time>600000||Date.now()<pending.time)fail('invalid');
  if(params.has('error'))fail(params.get('error')==='access_denied'?'cancelled':'invalid');
  const token=params.get('access_token');
  if(!token || params.get('token_type')?.toLowerCase()!=='bearer')fail('invalid');
  const check=await verify(token);
  const info=await request('https://api.twitch.tv/helix/users',{headers:{'Client-Id':CLIENT_ID,Authorization:'Bearer '+token}});
  const user=info.data?.[0];
  if(!user||user.id!==check.user_id||user.login!==check.login)fail('invalid');
  const account={name:user.display_name||user.login,login:user.login,photo:user.profile_image_url};
  const data=await device('create',token);
  if(data.uid!==user.id||data.login!==user.login)fail('invalid');
  const s={account,expire};
  grant(s,data);current=s;schedule(s);
  if(/^\?page=(cabinet|players)(&|$)/.test(pending.route||'')){
   location.replace(ROOT+pending.route);return null;
  }
  return account;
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
 if(!current||current!==s||data?.status==='expired')fail('expired');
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
 let timer,joined=false,dirty=false;
 const refresh=()=>{
  if(document.hidden){dirty=true;return}
  dirty=false;clearTimeout(timer);timer=setTimeout(fn,450)
 };
 const stop=subscribe('realtime:blt-public14',x=>{if(x==='refresh')refresh()},()=>{if(joined)refresh();joined=true});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(dirty||joined))refresh()});
 window.addEventListener('pagehide',stop,{once:true});
}
