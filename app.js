import {connect,localize,visit,refreshView} from './panel.js?v=release18a';
import * as auth from './auth.js?v=release18a';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{incomplete:'Соединение с BLT Hub прервалось. Повтори запрос в этой вкладке.',share:'Поделиться профилем',copied:'Ссылка скопирована',diagnostics:'Диагностика связи',guide:'Гайды',classes:'Классы',perks:'Калькулятор перков',leaders:'Лидерборды',population:'Героев в кампании',
    title:'BLT Hub · Mount & Blade II: Bannerlord', about:'О проекте', privacy:'Конфиденциальность',
    language:'Язык', motto:'Твой путь. Твоя история.', login:'Войти через Twitch',
    connected:'Вы вошли через Twitch', logout:'Выйти', players:'Игроки',cabinet:'Кабинет',enter:'В кабинет',
    close:'Закрыть',
    aboutBody:[
      'BLT Hub — личный кабинет зрителя Bannerlord Twitch. Вход и просмотр сохранённых данных доступны в любое время. Чтобы получить свежие данные из игры, нажми «Синхронизировать» во время кампании.'
    ],
    privacyBody:[
      'После синхронизации игры профиль открыт по нику Twitch. На сайте видны имя героя, класс, уровень, титул, игровая статистика, достижения и коллекция. В рейтинге богатства виден текущий запас золота. Счётчик учитывает героев текущей кампании. В закрытой истории могут храниться ID, даты и суммы платежей, ник и связь с героем. В топ-10 DonationAlerts видна общая сумма неанонимных донатов в рублях за кампанию. BLT сопоставляет имя отправителя с ником владельца героя. Отдельные платежи и сообщения не показываются.',
      'На время сеанса вкладка хранит копию последнего открытого профиля до 30 минут. Для диагностики после входа передаются только длительности этапов без имени и токена в записи замера. Для входа BLT Hub получает твой идентификатор, имя и аватар Twitch. Доступ к чату, личным сообщениям и почте не требуется.',
      'Для проверки входа токен Twitch передаётся серверу BLT Hub. По кнопке синхронизации сохраняются последние данные героя для твоего Twitch ID в каждом профиле. Они доступны и после выхода из игры. При выборе рамки игра проверяет доступ и сохраняет твой выбор. Браузер хранит ключи сессии Hub для всех вкладок до выхода или истечения срока. Токен Twitch хранится на сервере в защищённом хранилище для продления входа до 30 дней или истечения доступа Twitch.'
    ],
    retry:'Повторить',busy:'Вход…',invalid:'Не удалось подтвердить вход. Начни заново в этой вкладке.',
    cancelled:'Вход отменён.',storage:'Разреши сайту использовать хранилище вкладки для входа.',
    expired:'Сеанс завершён. Войди снова.',network:'Нет связи с Twitch или BLT Hub. Попробуй войти ещё раз.',
    wrongSite:'Открой BLT Hub на xjonikx.github.io/BLTHub/ для входа.',
    unconfigured:'Вход через Twitch пока недоступен.',
    revoke:'Выход выполнен на устройстве. Twitch не подтвердил отзыв токена.'
  },
  en:{incomplete:'BLT Hub did not respond. Retry in this tab.',share:'Share profile',copied:'Link copied',diagnostics:'Connection diagnostics',guide:'Guides',classes:'Classes',perks:'Perk calculator',leaders:'Leaderboards',population:'Campaign heroes',
    title:'BLT Hub · Mount & Blade II: Bannerlord',about:'About',privacy:'Privacy',language:'Language',
    motto:'Your path. Your story.', login:'Sign in with Twitch',connected:'Signed in with Twitch',
    logout:'Sign out',players:'Players',cabinet:'Dashboard',enter:'My dashboard',close:'Close',
    aboutBody:[
      'BLT Hub is your viewer profile for Bannerlord Twitch. Sign in and view saved profiles at any time. Click Sync to request fresh data during a campaign.'
    ],
    privacyBody:[
      'The current tab keeps a copy of the last profile for up to 30 minutes per session. Sign-in diagnostics record durations without names or credentials. After game sync your hero name, title, class, level, stats, achievements and collection are public under your Twitch login. The wealth leaderboard shows current gold balances. The counter covers current campaign characters. Private records may include payment IDs, dates, amounts, logins and hero links. The DonationAlerts top 10 shows each ranked player’s total non-anonymous RUB donations in this campaign. BLT matches the donor name to the hero owner’s login. Individual transactions and messages stay private.',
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
import {directory,population,invalidate} from './directory.js?v=release18a';
const search=new URLSearchParams(auth.requestedSearch());
const legacy=location.pathname.match(/^\/BLTHub\/@([a-z0-9_]{1,25})\/?$/i);
const route=legacy?.[1]||(/^[a-z0-9_]{1,25}$/i.test(search.get('profile')||'')?search.get('profile'):null);
if(legacy){
 const url=new URL(auth.profileURL(route,search.get('campaign')));
 const selected=search.get('tab');
 if(/^[0-3]$/.test(selected||''))url.searchParams.set('tab',selected);
 history.replaceState(null,'',url);
}
const tab=route?null:search.get('page');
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
  status(message);localize(lang);auth.showLoginTime();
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
const login=$('#login'),avatar=$('#avatar');
const cabinet=tab==='cabinet',players=tab==='players',restricted=cabinet||players;
function navigation(active){
 $('.library [data-text=players]').hidden=!active;
 $('.library [data-text=cabinet]').hidden=!active;
 if(cabinet)$('.library [data-text=cabinet]').setAttribute('aria-current','page');
}
function expire(){
 auth.forget();
 profile(null);status('expired');
}
function label(key){
 login.querySelector('span').dataset.text=key;
 login.querySelector('span').textContent=words[lang][key];
 login.querySelector('svg').toggleAttribute('hidden',key!=='login');
}
function paintAccount(user){
 $('#nickname').textContent=user?.name||'';
 avatar.hidden=true;avatar.removeAttribute('src');
 if(user?.photo?.startsWith('https://static-cdn.jtvnw.net/')){
  avatar.onload=()=>avatar.hidden=false;
  avatar.src=user.photo;
 }
}
const usage=$('#usage'), report=$('.usageData'), period=usage.querySelector('select');
let summaryRows, summaryVersion=0;
function resetUsage(user){
 summaryVersion++;summaryRows=null;usage.open=false;usage.hidden=!cabinet||user?.login!=='sup_stark';
 report.replaceChildren();
}
function showUsage(){
 if(!summaryRows)return;
 const table=document.createElement('table');
 function row(cells,header=false){
  const tr=table.insertRow();
  for(const s of cells){const td=document.createElement(header?'th':'td');td.textContent=s;tr.append(td)}
 }
 row(['Событие','Без кампании','В кампании','Всего'],true);
 const labels=[
 ['page.','Загрузки страниц'],['page.home','Главная'],['page.profile','Профили'],['page.leaders','Лидерборды'],['page.cabinet','Кабинет'],['page.players','Игроки'],
 ['create','Входы Twitch'],['sync','Запросы синхронизации'],['equip','Применение оформления'],['pick','Выбор рамки'],['publish','Публикация'],['hide','Снятие с публикации'],['failed','Ошибки запросов'],['bytes','Ответы Hub, КиБ']];
 for(const [key,name] of labels){
  const nums=[0,0];
  for(const [d,active,k,n,bytes] of summaryRows){
   if(d!==Number(period.value))continue;
   if(key==='bytes')nums[+active]+=bytes;
   else if(key==='page.'?k.startsWith(key):k===key)nums[+active]+=n;
  }
  row([name,...[...nums,nums[0]+nums[1]].map(v=>key==='bytes'?(v/1024).toFixed(1):String(v))])
 }
 const note=document.createElement('p');
 note.textContent='По часам, включая текущий. Загрузки с обращением к Hub, включая F5. Действия считаются по запросам, без подтверждения игры. Объём ответов без служебного трафика.';
 report.replaceChildren(table,note);
}
async function loadUsage(){
 if(usage.hidden||!usage.open)return;
 const v=++summaryVersion;
 report.textContent='Загрузка…';
 try{
  const result=await auth.sync('summary','',null,true);
  if(v!==summaryVersion)return;
  if(result.status!=='summary'){resetUsage(null);return}
  summaryRows=result.rows;showUsage();
 }catch{if(v===summaryVersion)report.textContent='Не удалось загрузить статистику. Попробуй ещё раз.'}
}
usage.ontoggle=()=>{if(usage.open)loadUsage()};
period.onchange=showUsage;usage.querySelector('button').onclick=loadUsage;
function profile(user){
 resetUsage(user);
 account=user;navigation(!!user);
 document.body.classList.toggle('browsing',players&&!!user);
 document.body.classList.toggle('signed',restricted&&!!user);
 $('#guest').hidden=restricted&&!!user;
 $('#member').hidden=!user||players;
 paintAccount(user);auth.showLoginTime();
 label(user?'enter':'login');
 login.disabled=!auth.configured&&!user;
 if(user)$('.population').href='/BLTHub/?page=players';
 else $('.population').removeAttribute('href');
 if(cabinet)connect(user,expire);
 if(players){
  if(user)directory(tab,lang,words[lang][tab],expire);
  else{$('#visitor').hidden=true;$('#visitor').replaceChildren()}
 }
}
function error(e) {
 const retry=auth.canRetryLogin();
 label(retry?'retry':'login');login.disabled=false;
 if(retry){status('incomplete');return}
 status(['wrongSite','invalid','unconfigured','cancelled','expired','storage'].includes(e.message)?e.message:'network');
}
login.onclick=async()=>{
 if(account){location.assign('/BLTHub/?page=cabinet');return}
 login.disabled=true;label('busy');status();
 if(auth.canRetryLogin()){
  try{profile(await auth.finish(expire));auth.loginVisible()}catch(e){error(e)}
  return
 }
 try{await auth.begin()}catch(e){error(e)}
};
let copiedTimer;
$('#shareProfile').onclick=async()=>{
 if(!account)return;
 const url=auth.profileURL(account.login);
 try{
  await navigator.clipboard.writeText(url);
  const el=$('#shareProfile');el.textContent=words[lang].copied;
  clearTimeout(copiedTimer);copiedTimer=setTimeout(()=>el.textContent=words[lang].share,2200);
 }catch{window.prompt(words[lang].share,url)}
};
$('#logout').onclick=async()=>{
 profile(null);status();
 try{await auth.logout()}catch{if(!account)status('revoke')}
 if(!account)login.focus()
};
window.addEventListener('hubaccountchange',()=>{
 if(browse||route){navigation(auth.saved());return}
 const user=auth.restore(expire);
 profile(user);status(user||!restricted?'':'expired');
});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 if(browse||route)navigation(auth.saved());
 else auth.reconcile()
});
translate(lang);
if(browse||route){
 document.body.classList.add('signed','browsing');
 navigation(auth.saved());
 if(route)visit(route);
}else{
 if(!restricted)population();
 try{
  if(auth.isCallback())$('#startup').append(document.createTextNode(' · '+words[lang].busy));
  const user=await auth.finish(expire);
  profile(user);
  status(auth.configured?'':'unconfigured');
 }catch(e){profile(null);error(e)}
 if(!restricted){
  const scene=$('.scene');scene.src='assets/march.png';scene.hidden=false;
 }
}
document.body.classList.remove('starting');
auth.loginVisible();
if(cabinet||route||tab==='leaders'||players||!browse)auth.followChanges(()=>{
 if(cabinet){if(account)refreshView()}
 else if(route)visit(route);
 else if(tab==='leaders'||players&&account){
  if(players&&document.activeElement?.matches('input'))return;
  invalidate();directory(tab,lang,words[lang][tab],expire,true)
 }else if(!restricted)population()
});
