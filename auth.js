import { CLIENT_ID } from './config.js';

const ROOT = 'https://xjonikx.github.io/BLTHub/';
const OAUTH = 'https://id.twitch.tv/oauth2/';
const PENDING = 'blthub.oauth.pkce.v1';
export const configured = /^[a-z0-9]{8,64}$/i.test(CLIENT_ID);
const random = () => encode(crypto.getRandomValues(new Uint8Array(32)));
function encode(bytes) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}
function fail(reason) { throw new Error(reason); }
function checkRoot() {
  if (location.origin + location.pathname !== ROOT || window.self !== window.top) fail('wrongSite');
  if (!configured) fail('unconfigured');
}
export async function begin() {
  checkRoot();
  const state = random(), verifier = random();
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  const args = new URLSearchParams({
    client_id: CLIENT_ID, response_type: 'code', redirect_uri: ROOT, scope: '',
    state, code_challenge_method: 'S256', code_challenge: encode(new Uint8Array(hash)),
    force_verify: 'true'
  });
  try {
    sessionStorage.setItem(PENDING, JSON.stringify({state, verifier, time: Date.now()}));
  } catch { fail('storage'); }
  location.assign(OAUTH + 'authorize?' + args);
}

async function request(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { ...options, signal:controller.signal, cache:'no-store',
      credentials:'omit', referrerPolicy:'no-referrer', redirect:'error' });
    if (response.status === 401) fail('expired');
    if (!response.ok) fail('network');
    return await response.json();
  } finally { clearTimeout(timer); }
}
async function verify(token, id) {
  const v = await request(OAUTH + 'validate', {headers:{Authorization:'OAuth ' + token}});
  if (!v.user_id || !v.login || v.client_id !== CLIENT_ID || !(v.expires_in > 0) ||
      (id && v.user_id !== id) || (v.scopes && v.scopes.length)) fail('invalid');
  return v;
}

let session, timer;
export async function finish(onExpire) {
  const params = new URLSearchParams(location.search);
  if (!params.has('code') && !params.has('error')) return null;
  history.replaceState(null, '', location.pathname);
  checkRoot();
  let pending;
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING));
    sessionStorage.removeItem(PENDING);
  } catch { fail('storage'); }
  if (!pending?.state || !pending.verifier || params.get('state') !== pending.state ||
      !Number.isFinite(pending.time) || Date.now() - pending.time > 600000 ||
      Date.now() < pending.time) fail('invalid');
  if (params.has('error')) fail(params.get('error') === 'access_denied' ? 'cancelled' : 'invalid');
  if (!params.get('code')) fail('invalid');
  const body = new URLSearchParams({client_id:CLIENT_ID,redirect_uri:ROOT,grant_type:'authorization_code',
    code:params.get('code'),code_verifier:pending.verifier});
  const result = await request(OAUTH + 'token', {method:'POST',body});
  const token = result.access_token;
  if (!token || typeof token !== 'string') fail('invalid');
  const check = await verify(token);
  const info = await request('https://api.twitch.tv/helix/users', {
    headers:{'Client-Id':CLIENT_ID,Authorization:'Bearer ' + token}
  });
  const user = info.data?.[0];
  if (!user || user.id !== check.user_id || user.login !== check.login) fail('invalid');
  session = {token, id:user.id};
  const schedule = (seconds) => {
    timer = setTimeout(async () => {
      if (session?.token !== token) return;
      try {
        const v = await verify(token,user.id);
        if (session?.token === token) schedule(v.expires_in);
      } catch {
        if (session?.token === token) { session = undefined; onExpire(); }
      }
    }, Math.min(3500,seconds) * 1000);
  };
  schedule(check.expires_in);
  return {name:user.display_name || user.login, photo:user.profile_image_url};
}

export async function logout() {
  clearTimeout(timer);
  const prev = session;
  session = undefined;
  if (!prev) return;
  const response = await fetch(OAUTH + 'revoke',{method:'POST',credentials:'omit',
    signal:AbortSignal.timeout(10000),redirect:'error',
    body:new URLSearchParams({client_id:CLIENT_ID,token:prev.token})});
  if (!response.ok) fail('revoke');
}
