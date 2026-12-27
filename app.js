import * as auth from './auth.js';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{
    title:'BLT Hub · Mount & Blade II: Bannerlord', about:'О проекте', privacy:'Конфиденциальность',
    language:'Язык', motto:'Твой герой. Твоя история.', login:'Войти через Twitch',
    connected:'Вы вошли через Twitch', logout:'Выйти', hint:'Доступ только к профилю Twitch',
    close:'Закрыть',
    aboutBody:[
      'BLT Hub — личный кабинет зрителя Bannerlord Twitch. Войди с той же учётной записью Twitch, с которой играешь в чате.'
    ],
    privacyBody:[
      'Для входа BLT Hub получает твой идентификатор, имя и аватар Twitch. Доступ к чату, личным сообщениям и почте не требуется.',
      'Сеанс завершится при выходе или перезагрузке страницы. Настройка языка сохранится в браузере.'
    ],
    busy:'Подключаем Twitch…',invalid:'Не удалось подтвердить вход. Начни заново в этой вкладке.',
    cancelled:'Вход отменён.',storage:'Разреши сайту использовать хранилище вкладки для входа.',
    expired:'Сеанс завершён. Войди снова.',network:'Нет ответа от Twitch. Попробуй войти ещё раз.',
    wrongSite:'Открой BLT Hub на xjonikx.github.io/BLTHub/ для входа.',
    unconfigured:'Вход через Twitch пока недоступен.',
    revoke:'Выход выполнен на устройстве. Twitch не подтвердил отзыв токена.'
  },
  en:{
    title:'BLT Hub · Mount & Blade II: Bannerlord',about:'About',privacy:'Privacy',language:'Language',
    motto:'Your hero. Your story.', login:'Sign in with Twitch',connected:'Signed in with Twitch',
    logout:'Sign out',hint:'Twitch profile access only',close:'Close',
    aboutBody:[
      'BLT Hub is your viewer profile for Bannerlord Twitch. Sign in with the Twitch account you use in chat.'
    ],
    privacyBody:[
      'BLT Hub uses your Twitch ID, display name and avatar. It does not request access to chat, whispers or email.',
      'Your session ends when you sign out or reload this page. Your browser remembers your language preference.'
    ],
    busy:'Connecting to Twitch…', invalid:'Sign-in could not be verified. Start again in this tab.',
    cancelled:'Sign-in cancelled.',storage:'Allow session storage in your browser to sign in.',
    expired:'Session ended. Please sign in again.',network:'Twitch did not respond. Try signing in again.',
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
  status(message);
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
function profile(user) {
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
if (location.search) status('busy');
try {
  const user=await auth.finish(()=>{profile(null);status('expired')});
  profile(user);
  status(auth.configured?'':'unconfigured');
  login.disabled=!auth.configured;
  if(!auth.configured) $('#login').setAttribute('aria-describedby','status');
} catch(e){error(e)}
