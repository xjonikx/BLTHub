import { CLIENT_ID, BASE, API_KEY } from './config.js';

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
async function request(url,options){
  const res=await fetch(url,{...options,signal:AbortSignal.timeout(16000),cache:'no-store',
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
  if(!res.ok)fail([401,403].includes(res.status)?'expired':'network');
  return res.json();
}
let current,timer;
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
    headers:{apikey:API_KEY,'Content-Type':'application/json'},body:JSON.stringify({ticket:session,op,chosen})});
}
export async function sync(op,chosen){
  const s=current;
  if(!s)fail('expired');
  const data=op==='pick' ? await request(BASE+'/rest/v1/rpc/hub_pick',{method:'POST',
    headers:{apikey:API_KEY,'Content-Type':'application/json'},
    body:JSON.stringify({ticket:s.ticket,slot_name:chosen.slot,revision:chosen.revision,choice:chosen.id})})
    : await rpc(s.ticket,op,chosen);
  if(current!==s||data?.status==='expired')fail('expired');
  return data;
}
export async function finish(expire){
  const params=new URLSearchParams(location.hash.length>1?location.hash.slice(1):location.search);
  if(!params.has('access_token')&&!params.has('error')&&!params.has('code'))return null;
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
  const s={token,ticket:await ticket(token,user.id)};
  current=s;
  function schedule(left){
    timer=setTimeout(async()=>{
      if(current!==s)return;
      try{
        const v=await verify(token);
        if(v.user_id!==user.id || v.login!==user.login)fail('invalid');
        const next=await ticket(token,user.id);
        if(current!==s){rpc(next,'close').catch(()=>{});return}
        s.ticket=next;
        schedule(v.expires_in);
      }catch{if(current===s){current=null;expire()}}
    },Math.min(3300,left)*1000);
  }
  schedule(check.expires_in);
  return {name:user.display_name||user.login,login:user.login,photo:user.profile_image_url};
}
export async function logout(){
  clearTimeout(timer);
  const s=current;current=null;
  if(!s)return;
  const [closed,revoked]=await Promise.allSettled([
    rpc(s.ticket,'close'),fetch(OAUTH+'revoke',{method:'POST',credentials:'omit',redirect:'error',
      signal:AbortSignal.timeout(10000),body:new URLSearchParams({client_id:CLIENT_ID,token:s.token})})
  ]);
  if(closed.status==='rejected'||revoked.status==='rejected'||!revoked.value.ok)fail('revoke');
}
