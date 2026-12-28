import {connect,localize,visit,refreshView} from './panel.js?v=release14a';
import * as auth from './auth.js?v=release14a';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{share:'Поделиться профилем',copied:'Ссылка скопирована',diagnostics:'Диагностика связи',guide:'Гайды',classes:'Классы',perks:'Калькулятор перков',leaders:'Лидерборды',population:'Героев в кампании',
    title:'BLT Hub · Mount & Blade II: Bannerlord', about:'О проекте', privacy:'Конфиденциальность',
    language:'Язык', motto:'Твой путь. Твоя история.', login:'Войти через Twitch',
    connected:'Вы вошли через Twitch', logout:'Выйти', players:'Игроки',cabinet:'Кабинет',enter:'В кабинет',
    close:'Закрыть',
    aboutBody:[
      'BLT Hub — личный кабинет зрителя Bannerlord Twitch. Войди с учётной записью из чата и нажми «Синхронизировать», когда ведущий загрузит кампанию.'
    ],
    privacyBody:[
      'После синхронизации игры профиль открыт по нику Twitch. На сайте видны имя героя, класс, уровень, титул, игровая статистика, достижения и коллекция. В рейтинге богатства виден текущий запас золота. Счётчик учитывает героев текущей кампании. В закрытой истории могут храниться ID, даты и суммы платежей, ник и связь с героем. В топ-10 DonationAlerts видна общая сумма неанонимных донатов в рублях за кампанию. BLT сопоставляет имя отправителя с ником владельца героя. Отдельные платежи и сообщения не показываются.',
      'Для входа BLT Hub получает твой идентификатор, имя и аватар Twitch. Доступ к чату, личным сообщениям и почте не требуется.',
      'Для проверки входа токен Twitch передаётся серверу BLT Hub. По кнопке синхронизации сохраняются последние данные героя для твоего Twitch ID в каждом профиле. Они доступны и после выхода из игры. При выборе рамки игра проверяет доступ и сохраняет твой выбор. Браузер хранит ключи сессии Hub для всех вкладок до выхода или истечения срока. Токен Twitch хранится на сервере в защищённом хранилище для продления входа до 30 дней или истечения доступа Twitch.'
    ],
    retry:'Повторить',busy:'Вход…',invalid:'Не удалось подтвердить вход. Начни заново в этой вкладке.',
    cancelled:'Вход отменён.',storage:'Разреши сайту использовать хранилище вкладки для входа.',
    expired:'Сеанс завершён. Войди снова.',network:'Нет связи с Twitch или BLT Hub. Попробуй войти ещё раз.',
    wrongSite:'Открой BLT Hub на xjonikx.github.io/BLTHub/ для входа.',
    unconfigured:'Вход через Twitch пока недоступен.',
    revoke:'Выход выполнен на устройстве. Twitch не подтвердил отзыв токена.'
  },
  en:{share:'Share profile',copied:'Link copied',diagnostics:'Connection diagnostics',guide:'Guides',classes:'Classes',perks:'Perk calculator',leaders:'Leaderboards',population:'Campaign heroes',
    title:'BLT Hub · Mount & Blade II: Bannerlord',about:'About',privacy:'Privacy',language:'Language',
    motto:'Your path. Your story.', login:'Sign in with Twitch',connected:'Signed in with Twitch',
    logout:'Sign out',players:'Players',cabinet:'Dashboard',enter:'My dashboard',close:'Close',
    aboutBody:[
      'BLT Hub is your viewer profile for Bannerlord Twitch. Sign in with the Twitch account you use in chat, then click Sync when the streamer loads the campaign.'
    ],
    privacyBody:[
      'After game sync your hero name, title, class, level, stats, achievements and collection are public under your Twitch login. The wealth leaderboard shows current gold balances. The counter covers current campaign characters. Private records may include payment IDs, dates, amounts, logins and hero links. The DonationAlerts top 10 shows each ranked player’s total non-anonymous RUB donations in this campaign. BLT matches the donor name to the hero owner’s login. Individual transactions and messages stay private.',
      'BLT Hub uses your Twitch ID, display name and avatar. It does not request access to chat, whispers or email.',
      'BLT Hub verifies your Twitch token on the server. Sync saves the latest hero data for your Twitch ID in each profile, even when the game closes. The game verifies and saves your frame choice. Hub session keys are shared across tabs until logout or expiry. The server stores the Twitch token in a vault for renewal for up to 30 days or until Twitch access expires.'
    ],
    retry:'Retry',busy:'Signing in…', invalid:'Sign-in could not be verified. Start again in this tab.',
    cancelled:'Sign-in cancelled.',storage:'Allow session storage in your browser to sign in.',
    expired:'Session ended. Please sign in again.',network:'Twitch or BLT Hub did not respond. Try signing in again.',
    wrongSite:'Open xjonikx.github.io/BLTHub/ to sign in.',
    unconfigured:'Twitch sign-in is currently unavailable.',
    revoke:'Signed out locally. Twitch did not confirm token revocation.'
  }
};
function setting(key,value) {
  try {
    const id = 'blthub.' + key;
    if (value === undefined) return localStorage.getItem(id);
    localStorage.setItem(id, value);
  } catch { return null; }
}
let lang = setting('lang') || (navigator.language.startsWith('ru')?'ru':'en');
import {directory,population,invalidate} from './directory.js?v=release14a';
const tab=new URLSearchParams(location.search).get('page');
const browse=['guide','classes','leaders'].includes(tab);
let account, message = '';
const modal = $('dialog');
function status(key='') {
  message = key;
  $('#status').textContent = key ? words[lang][key] || words[lang].network : '';
}
function translate(value) {
  lang = value === 'ru' ? 'ru' : 'en';
  document.documentElement.lang = lang;
  document.title = words[lang].title;
  each('[data-text]',n=>n.textContent=words[lang][n.dataset.text]);
  each('[data-label]',n=>n.setAttribute('aria-label',words[lang][n.dataset.label]));
  each('[data-lang]',n=>n.setAttribute('aria-pressed',String(n.dataset.lang===lang)));
  $('#perks').title=lang==='ru'?'Откроется в новой вкладке':'Opens in a new tab';
  $('#perks').href='perks.html?lang='+lang;
  status(message);localize(lang);
  if(browse || (tab==='players' && account))directory(tab,lang,words[lang][tab],expire);
}
each('[data-lang]',n=>n.onclick=()=>{translate(n.dataset.lang);setting('lang',lang)});
each('[data-dialog]',n=>n.onclick=()=>{
  const key=n.dataset.dialog;
  $('#modal-title').textContent=words[lang][key];
  $('#copy').replaceChildren(...words[lang][key+'Body'].map(line=>{
    const p=document.createElement('p');p.textContent=line;return p;
  }));
  modal.showModal();
});
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
};
const login=$('#login'),avatar=$('#avatar'),route=location.pathname.match(/^\/BLTHub\/@([a-z0-9_]{1,25})$/i);
const cabinet=tab==='cabinet',players=tab==='players',restricted=cabinet||players;
function navigation(active){
 $('.library [data-text=players]').hidden=!active;
 $('.library [data-text=cabinet]').hidden=!active;
 if(cabinet)$('.library [data-text=cabinet]').setAttribute('aria-current','page');
}
function expire(){
 auth.forget();
 if(cabinet)connect(null);if(players){$('#visitor').replaceChildren();document.body.classList.remove('signed','browsing')}
 profile(null);status('expired');
}
function label(key){
 login.querySelector('span').dataset.text=key;
 login.querySelector('span').textContent=words[lang][key];
 login.querySelector('svg').toggleAttribute('hidden',key!=='login');
}
function profile(user){
 account=user;
 navigation(!!account);
 if(cabinet && user)connect(user,expire,auth.takeInitial());
 $('#guest').hidden=restricted && !!user;
 $('#member').hidden=!user || players;
 $('#nickname').textContent=user?.name||'';
 label(user?'enter':'login');
 login.disabled=!auth.configured && !user;
 if(user)$('.population').href='/BLTHub/?page=players';
 else $('.population').removeAttribute('href');
 avatar.hidden=true;avatar.removeAttribute('src');
 if(user?.photo?.startsWith('https://static-cdn.jtvnw.net/')){
   avatar.onload=()=>avatar.hidden=false;
   avatar.src=user.photo;
 }
}
function error(e) {
 label('login');login.disabled=false;
 status(['wrongSite','invalid','unconfigured','cancelled','expired','storage'].includes(e.message)?e.message:'network');
}
login.onclick=async()=>{
 if(account){location.assign('/BLTHub/?page=cabinet');return}
 login.disabled=true;label('busy');status();
 try{await auth.begin()}catch(e){error(e)}
};
let copiedTimer;
$('#shareProfile').onclick=async()=>{
 if(!account)return;
 const url=location.origin+'/BLTHub/@'+encodeURIComponent(account.login);
 try{
  await navigator.clipboard.writeText(url);
  const el=$('#shareProfile');el.textContent=words[lang].copied;
  clearTimeout(copiedTimer);copiedTimer=setTimeout(()=>el.textContent=words[lang].share,2200);
 }catch{window.prompt(words[lang].share,url)}
};
$('#logout').onclick=async()=>{
 if(cabinet)connect(null);
 profile(null);login.disabled=true;status();
 try{await auth.logout()}catch{status('revoke')}
 if(restricted)location.replace('/BLTHub/');
 else{login.disabled=false;login.focus()}
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
translate(lang);
if(browse||route){
 document.body.classList.add('signed','browsing');
 navigation(auth.saved());
 if(route)await visit(route[1]);
}else{
 if(!restricted)population();
 if(auth.saved()||location.hash||restricted)label('busy');
 try{
  const user=await auth.finish(expire);
  if(!user&&restricted){profile(null);status('expired')}
  else{
   profile(user);
   if(players){
    document.body.classList.add('signed','browsing');
    directory(tab,lang,words[lang][tab],expire);
   }
   status(!user&&location.search.includes('expired=1')?'expired':auth.configured?'':'unconfigured');
  }
 }catch(e){
  if(auth.saved()){
   error(e);label('retry');login.onclick=()=>location.reload();
  }else if(restricted){profile(null);error(e)}
  else error(e)
 }
}

if(cabinet||route||tab==='leaders'||players||!browse)auth.followChanges(()=>{
 if(cabinet){if(account)refreshView()}
 else if(route)visit(route[1]);
 else if(tab==='leaders'||players&&account){
  if(players&&document.activeElement?.matches('input'))return;
  invalidate();directory(tab,lang,words[lang][tab],expire)
 }else if(!restricted)population()
});
