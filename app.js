import * as auth from './auth.js';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{
    title:'BLT Hub · Кабинет зрителя Astra', about:'О проекте', privacy:'Конфиденциальность',
    language:'Язык', motto:'Твой герой. Твоя история.', login:'Войти через Twitch',
    connected:'Вы вошли через Twitch', logout:'Выйти', hint:'Доступ только к профилю Twitch',
    gallery:'Фоновая иллюстрация', prev:'Предыдущий фон',next:'Следующий фон',
    march:'Поход',winter:'Север',dusk:'Закат в пустыне',close:'Закрыть',
    aboutBody:[
      'BLT Hub — кабинет зрителя для кампаний Bannerlord Twitch. Войди с той же учётной записью, с которой играешь в чате.',
      'Для подключения профиля используется Twitch. Статистика героя, достижения и коллекция обликов появятся после подключения игры.'
    ],
    privacyBody:[
      'Вход проходит на Twitch. Для отображения профиля BLT Hub запрашивает идентификатор, имя и аватар. Доступ к чату, личным сообщениям и электронной почте не требуется.',
      'Токен хранится в памяти страницы до выхода или перезагрузки. Вкладка временно хранит данные для проверки входа. На устройстве сохраняются выбранные язык и иллюстрация.',
      'Сайт размещён на GitHub Pages. Профиль не публикуется в репозитории. Кнопка «Выйти» завершает сеанс BLT Hub и отправляет Twitch запрос на отзыв токена.'
    ],
    busy:'Подключаем Twitch…',invalid:'Не удалось подтвердить вход. Начни заново в этой вкладке.',
    cancelled:'Вход отменён.',storage:'Разреши сайту использовать хранилище вкладки для входа.',
    expired:'Сеанс завершён. Войди снова.',network:'Нет ответа от Twitch. Попробуй войти ещё раз.',
    wrongSite:'Открой BLT Hub на xjonikx.github.io/BLTHub/ для входа.',
    unconfigured:'Вход через Twitch пока недоступен.',
    revoke:'Выход выполнен на устройстве. Twitch не подтвердил отзыв токена.'
  },
  en:{
    title:'BLT Hub · Astra viewer portal',about:'About',privacy:'Privacy',language:'Language',
    motto:'Your hero. Your story.', login:'Sign in with Twitch',connected:'Signed in with Twitch',
    logout:'Sign out',hint:'Twitch profile access only',gallery:'Background artwork',
    prev:'Previous background',next:'Next background',march:'The march',winter:'The north',
    dusk:'Desert dusk',close:'Close',
    aboutBody:[
      'BLT Hub is a home for viewers in Bannerlord Twitch campaigns. Sign in with the Twitch account you use in chat.',
      'BLT Hub uses Twitch for sign-in. Hero stats, achievements and your skin collection will be available once the game is connected.'
    ],
    privacyBody:[
      'You sign in on Twitch. BLT Hub uses your Twitch ID, display name and avatar to show your profile. It does not ask to access chat, whispers or your email address.',
      'The token stays in page memory until you sign out or reload. The tab temporarily stores verification data for sign-in. Language and background preferences are saved on this device.',
      'GitHub Pages hosts the site. Your profile is never published in the repository. Signing out ends the BLT Hub session and asks Twitch to revoke the token.'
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
let scene = Number(setting('scene')) || 0, message = '';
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
function show(index) {
  const count = document.querySelectorAll('.scene').length;
  scene = Number.isInteger(index)?((index%count)+count)%count:0;
  each('.scene',(n,i)=>n.classList.toggle('active',i===scene));
  each('[data-scene]',(n,i)=>n.setAttribute('aria-pressed',String(i===scene)));
  setting('scene',scene);
}
each('[data-lang]',n=>n.onclick=()=>{translate(n.dataset.lang);setting('lang',lang)});
each('[data-scene]',n=>n.onclick=()=>show(Number(n.dataset.scene)));
$('#prev').onclick=()=>show(scene-1);
$('#next').onclick=()=>show(scene+1);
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
translate(lang);show(scene);
if (location.search) status('busy');
try {
  const user=await auth.finish(()=>{profile(null);status('expired')});
  profile(user);
  status(auth.configured?'':'unconfigured');
  login.disabled=!auth.configured;
  if(!auth.configured) $('#login').setAttribute('aria-describedby','status');
} catch(e){error(e)}
