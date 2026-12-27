import { CLIENT_ID, BASE, API_KEY } from './config.js?v=art7';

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
  const args=new URLSearchParams({client_id:CLIENT_ID,redirect_uri:ROOT,response_type:'token',scope:'',state,force_verify:'true'});
  try{sessionStorage.setItem(PENDING,JSON.stringify({state,time:Date.now()}))}
  catch{fail('storage')}
  location.assign(OAUTH+'authorize?'+args);
}
async function request(url,options,timeout=16000){
  const res=await fetch(url,{...options,signal:AbortSignal.timeout(timeout),cache:'no-store',
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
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
const SESSION='blthub.tab.v1';
let current,timer,initial;
export function takeInitial(){
  const value=initial;initial=undefined;return value;
}
export function saved(){
  try{return !!sessionStorage.getItem(SESSION)}catch{return false}
}
function persist(s){
  // Never persist the Twitch token or the hero payload.
  const {ticket,until,account}=s;
  try{sessionStorage.setItem(SESSION,JSON.stringify({ticket,until,account}))}
  catch{fail('storage')}
}
export function forget(){
  clearTimeout(timer);
  current=null;initial=undefined;
  try{sessionStorage.removeItem(SESSION)}catch{}
}
async function resume(expire){
  if(!saved())return null;
  checkRoot();
  let s;
  try{s=JSON.parse(sessionStorage.getItem(SESSION))}catch{}
  const left=s?.until-Date.now();
  if(!/^[a-f0-9]{64}$/.test(s?.ticket||'')||!s?.account?.login||
      typeof s.account.name!=='string'||!(left>0&&left<=3600000)){
    forget();fail('expired');
  }
  // Confirm the session before displaying the account. Reuse this response in the panel.
  try{
    const panel=await recover(()=>rpc(s.ticket,'read'),()=>s.until>Date.now());
    if(!panel?.status||panel.status==='expired'||panel.status==='closed')fail('expired');
    current={ticket:s.ticket,until:s.until,account:s.account};
    initial=panel;
    timer=setTimeout(expire,Math.max(0,s.until-Date.now()));
    return s.account;
  }catch(e){
    if(e.message==='expired')forget();
    throw e;
  }
}
async function verify(token){
  const check=await request(OAUTH+'validate',{headers:{Authorization:'OAuth '+token}});
  if(!check.user_id||!check.login||check.client_id!==CLIENT_ID||!(check.expires_in>0)||check.scopes?.length)fail('invalid');
  return check;
}
async function ticket(token,id){
  const grant=await request(BASE+'/functions/v1/hub-login',{method:'POST',
    headers:{apikey:API_KEY,'x-hub-token':token}});
  if(grant.uid!==id||!/^[a-f0-9]{64}$/.test(grant.session))fail('invalid');
  return grant.session;
}
function rpc(session,op,chosen=''){
  return request(BASE+'/rest/v1/rpc/hub_panel',{method:'POST',
    headers:{apikey:API_KEY,'Content-Type':'application/json'},body:JSON.stringify({ticket:session,op,chosen})},7500);
}
export async function sync(op,chosen,notify,once=false){
  const s=current;
  if(!s)fail('expired');
  const valid=()=>current===s;
  // A retry shares its original request id. Picks are never submitted twice.
  const key=op==='sync'?'sync:'+crypto.randomUUID():chosen;
  async function get(action,arg){
    const used=s.ticket;
    const value=await rpc(used,action,arg);
    if(!value?.status)fail('badReply');
    if(value.status==='expired'&&valid()&&used!==s.ticket)fail('server');
    return value;
  }
  let data;
  if(op==='pick'){
    try{
      data=await request(BASE+'/rest/v1/rpc/hub_pick',{method:'POST',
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
  }else if(once&&op==='read')data=await get(op,key);
  else data=await recover(()=>get(op,key),valid,notify);
  if(!valid())fail('cancelled');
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
  const until=Date.now()+Math.min(3600,check.expires_in)*1000;
  const s={account,token,until,ticket:await ticket(token,user.id)};
  persist(s);
  current=s;
  function schedule(left){
    timer=setTimeout(async()=>{
      if(current!==s)return;
      try{
        const v=await verify(token);
        if(v.user_id!==user.id || v.login!==user.login)fail('invalid');
        const until=Date.now()+Math.min(3600,v.expires_in)*1000;
        const next=await ticket(token,user.id);
        if(current!==s){rpc(next,'close').catch(()=>{});return}
        const old=s.ticket;
        s.until=until;s.ticket=next;
        persist(s);
        if(next!==old)rpc(old,'close').catch(()=>{});
        schedule(v.expires_in);
      }catch(e){
        if(current!==s)return;
        if(!['expired','invalid'].includes(e.message)&&s.until>Date.now()+30000){
          timer=setTimeout(()=>schedule(1),20000);
        }else expire();
      }
    },Math.min(3300,left)*1000);
  }
  schedule(check.expires_in);
  return account;
}
export async function logout(){
  const s=current;forget();
  if(!s)return;
  const [closed,revoked]=await Promise.allSettled([
    rpc(s.ticket,'close'),s.token?fetch(OAUTH+'revoke',{method:'POST',credentials:'omit',redirect:'error',
      signal:AbortSignal.timeout(10000),body:new URLSearchParams({client_id:CLIENT_ID,token:s.token})})
  : Promise.resolve({ok:true})
  ]);
  if(closed.status==='rejected'||revoked.status==='rejected'||!revoked.value.ok)fail('revoke');
}
