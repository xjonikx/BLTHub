import {connect,localize,visit} from './panel.js?v=hall9';
import * as auth from './auth.js?v=hall9';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{diagnostics:'Диагностика связи',guide:'Гайды',classes:'Классы',perks:'Калькулятор перков',leaders:'Лидерборды',population:'Зарегистрировано персонажей',
    title:'BLT Hub · Mount & Blade II: Bannerlord', about:'О проекте', privacy:'Конфиденциальность',
    language:'Язык', motto:'Твой путь. Твоя история.', login:'Войти через Twitch',
    connected:'Вы вошли через Twitch', logout:'Выйти', hint:'Доступ только к профилю Twitch',
    close:'Закрыть',
    aboutBody:[
      'BLT Hub — личный кабинет зрителя Bannerlord Twitch. Войди с учётной записью из чата и нажми «Синхронизировать», когда ведущий загрузит кампанию.'
    ],
    privacyBody:[
      'После синхронизации игры профиль открыт по нику Twitch. На сайте видны имя героя, класс, уровень, титул, игровая статистика, достижения и коллекция. Сведения о донатах доступны только в личном кабинете.',
      'Для входа BLT Hub получает твой идентификатор, имя и аватар Twitch. Доступ к чату, личным сообщениям и почте не требуется.',
      'Для проверки входа токен Twitch передаётся серверу BLT Hub. По кнопке синхронизации сохраняются последние данные героя для твоего Twitch ID в каждом профиле. Они доступны и после выхода из игры. При выборе рамки игра проверяет доступ и сохраняет твой выбор. Вкладка хранит временный ключ BLT Hub до выхода или окончания сеанса. Обновление страницы сохраняет вход.'
    ],
    busy:'Подключаем Twitch…',invalid:'Не удалось подтвердить вход. Начни заново в этой вкладке.',
    cancelled:'Вход отменён.',storage:'Разреши сайту использовать хранилище вкладки для входа.',
    expired:'Сеанс завершён. Войди снова.',network:'Нет связи с Twitch или BLT Hub. Попробуй войти ещё раз.',
    wrongSite:'Открой BLT Hub на xjonikx.github.io/BLTHub/ для входа.',
    unconfigured:'Вход через Twitch пока недоступен.',
    revoke:'Выход выполнен на устройстве. Twitch не подтвердил отзыв токена.'
  },
  en:{diagnostics:'Connection diagnostics',guide:'Guides',classes:'Classes',perks:'Perk calculator',leaders:'Leaderboards',population:'Registered characters',
    title:'BLT Hub · Mount & Blade II: Bannerlord',about:'About',privacy:'Privacy',language:'Language',
    motto:'Your path. Your story.', login:'Sign in with Twitch',connected:'Signed in with Twitch',
    logout:'Sign out',hint:'Twitch profile access only',close:'Close',
    aboutBody:[
      'BLT Hub is your viewer profile for Bannerlord Twitch. Sign in with the Twitch account you use in chat, then click Sync when the streamer loads the campaign.'
    ],
    privacyBody:[
      'After game sync your hero name, title, class, level, stats, achievements and collection are public under your Twitch login. Donation stats are visible only in your own dashboard.',
      'BLT Hub uses your Twitch ID, display name and avatar. It does not request access to chat, whispers or email.',
      'BLT Hub verifies your Twitch token on the server. Sync saves the latest hero data for your Twitch ID in each profile, even when the game closes. The game verifies and saves your frame choice. A temporary BLT Hub key in this tab keeps you signed in across reloads until you sign out or the session expires.'
    ],
    busy:'Connecting to Twitch…', invalid:'Sign-in could not be verified. Start again in this tab.',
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
import {directory,population} from './directory.js?v=hall9';
const tab=new URLSearchParams(location.search).get('page');
const browse=['guide','classes','leaders'].includes(tab);
let message = '';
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
  status(message);localize(lang);
  $('#perks').href='perks.html?mod=taom&lang='+lang;
  if(browse)directory(tab,lang,words[lang][tab]);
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
const login=$('#login'),avatar=$('#avatar');
function expire(){auth.forget();profile(null);login.disabled=false;status('expired')}
function profile(user) {
  connect(user,expire,auth.takeInitial());
  $('#guest').hidden=!!user;
  $('#member').hidden=!user;
  $('#nickname').textContent=user?.name||'';
  avatar.hidden=true;
  avatar.removeAttribute('src');
  if (user?.photo?.startsWith('https://static-cdn.jtvnw.net/')) {
    avatar.onload=()=>avatar.hidden=false;
    avatar.src=user.photo;
  }
}
function error(e) {
  login.disabled=false;
  status(['wrongSite','invalid','unconfigured','cancelled','expired','storage'].includes(e.message)?e.message:'network');
}
login.onclick=async()=>{
  login.disabled=true;
  status('busy');
  try {await auth.begin()} catch(e){error(e)}
};
$('#logout').onclick=async()=>{
  profile(null);login.disabled=true;status();
  try{await auth.logout()}catch{status('revoke')}
  login.disabled=false;login.focus();
};
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
translate(lang);
const route=location.pathname.match(/^\/BLTHub\/@([a-z0-9_]{1,25})$/i);
if(browse){document.body.classList.add("signed","browsing");$("#guest").hidden=true}
else if(route){
 $('#guest').hidden=true;
 document.body.classList.add('signed');
 await visit(route[1]);
}else{
if (location.search || location.hash || auth.saved()) status('busy');
try {
  const user=await auth.finish(expire);
  profile(user);
  if(!user)population();
  status(auth.configured?'':'unconfigured');
  login.disabled=!auth.configured;
  if(!auth.configured) $('#login').setAttribute('aria-describedby','status');
} catch(e){error(e)}

}
