import {connect,localize,visit,refreshView} from './panel.js?v=taom4';
import * as auth from './auth.js?v=calculator1';
const $ = s => document.querySelector(s);
const each = (s,f) => document.querySelectorAll(s).forEach(f);
const words = {
  ru:{incomplete:'Соединение с BLT Hub прервалось. Повтори запрос в этой вкладке.',share:'Поделиться профилем',copied:'Ссылка скопирована',diagnostics:'Диагностика связи',guide:'Гайды',classes:'Классы',troops:'Войска',items:'Предметы',perks:'Калькулятор перков',retinue:'Калькулятор свиты',leaders:'Лидерборды',population:'Героев в кампании',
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
  en:{incomplete:'BLT Hub did not respond. Retry in this tab.',share:'Share profile',copied:'Link copied',diagnostics:'Connection diagnostics',guide:'Guides',classes:'Classes',troops:'Troops',items:'Items',perks:'Perk calculator',retinue:'Retinue calculator',leaders:'Leaderboards',population:'Campaign heroes',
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
import {directory,population,invalidate} from './directory.js?v=taom4';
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
const browse=['guide','classes','troops','items','leaders'].includes(tab);
let account, message = '';
const modal = $('dialog');
function status(key='') {
  message = key;
  $('#status').textContent = key ? words[lang][key] || words[lang].network : '';
}
function translate(value) {
  lang = value === 'ru' ? 'ru' : 'en';
  document.documentElement.lang = lang;
  document.title = (retinue?words[lang].retinue+' · ':'')+words[lang].title;
  if(retinue){
    $('h1').textContent=words[lang].retinue;
    document.body.classList.add('retinuePage');
    $('.motto').textContent=lang==='ru'?'Подбери состав для поля и осады. Войди через Twitch, чтобы загрузить своего героя.':'Plan your field and siege squads. Sign in with Twitch to load your hero.';
  }
  each('[data-text]',n=>{if(!retinue||n.dataset.text!=='motto')n.textContent=words[lang][n.dataset.text]});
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
const cabinet=tab==='cabinet',retinue=tab==='retinue',players=tab==='players',restricted=cabinet||players||retinue;
function navigation(active){
 $('.library [data-text=players]').hidden=!active;
 $('.library [data-text=cabinet]').hidden=!active;
 if(cabinet||retinue)document.querySelector('.library [data-text='+tab+']').setAttribute('aria-current','page');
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
const feed=$('#activityLog'), filters=$('#activityFilters'), more=$('#activityMore'), indicator=$('#activityCount');
let summaryRows, summaryVersion=0, activityVersion=0, cursor=0;
function resetUsage(user){
 summaryVersion++;activityVersion++;summaryRows=null;cursor=0;
 usage.open=false;usage.hidden=!cabinet||user?.login!=='sup_stark';
 report.replaceChildren();feed.replaceChildren();indicator.textContent='';filters.reset();more.hidden=true;
}
function make(tag,text,cls){
 const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el
}
const sections={home:'Главная',profile:'Профили',leaders:'Лидерборды',cabinet:'Кабинет',players:'Игроки',guide:'Гайды',classes:'Классы',troops:'Войска',items:'Предметы',perks:'Калькулятор перков',retinue:'Калькулятор свиты'};
const events19={create:'Вход через Twitch',sync:'Запрос синхронизации',equip:'Применение оформления',pick:'Выбор рамки',publish:'Публикация баннера',hide:'Снятие баннера'};
function showUsage(){
 if(!summaryRows)return;
 const table=document.createElement('table');
 function row(cells,header=false){
  const tr=table.insertRow();
  for(const s of cells)tr.append(make(header?'th':'td',s));
 }
 row(['Событие','Без кампании','В кампании','Всего'],true);
 const labels=[
 ['page.','Загрузки страниц'],['entry.guest','Визиты гостей'],['entry.member','Визиты с авторизацией'],
 ['audience.guest','Просмотры гостей'],['audience.member','Просмотры с авторизацией'],['unclassified','Просмотры без данных о входе'],
 ...Object.entries(sections).map(([k,v])=>['page.'+k,v]),['create','Входы Twitch'],['sync','Запросы синхронизации'],['equip','Применение оформления'],['pick','Выбор рамки'],['publish','Публикация'],['hide','Снятие с публикации'],['failed','Ошибки запросов'],['bytes','Ответы Hub, КиБ']];
 for(const [key,name] of labels){
  const nums=[0,0];
  for(const [d,active,k,n,bytes] of summaryRows){
   if(d!==Number(period.value))continue;
   if(key==='bytes')nums[+active]+=bytes;
   else if(key==='unclassified')nums[+active]+=k.startsWith('page.')?n:['audience.member','audience.guest'].includes(k)?-n:0;
   else if(key==='page.'?k.startsWith(key):k===key)nums[+active]+=n;
  }
  row([name,...[...nums,nums[0]+nums[1]].map(v=>key==='bytes'?(v/1024).toFixed(1):String(v))])
 }
 report.replaceChildren(table,make('p','Сводка по часам, включая текущий. Новый визит начинается после 30 минут без загрузки страниц или при входе через Twitch. F5 добавляет просмотр. Гостевые визиты не равны числу людей. Действия отражают запросы, а не подтверждение игры.'));
}
const dateMSK=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
async function historyRows(append=false){
 if(usage.hidden||!usage.open)return;
 const version=++activityVersion;
 more.hidden=true;
 if(!append){feed.replaceChildren();cursor=0}
 const nick=filters.elements.nick.value.trim().replace(/^@/,'').toLowerCase();
 if(!/^[a-z0-9_]{0,25}$/.test(nick)){indicator.textContent='Введи ник Twitch целиком.';return}
 const options={days:+filters.elements.days.value,mode:filters.elements.mode.value,nick,seek:cursor};
 indicator.textContent='Загрузка…';
 try{
  const result=await auth.ownerReport('activity',options);
  if(version!==activityVersion)return;
  if(result.status==='denied'){resetUsage(null);return}
  if(result.status!=='activity'||!Array.isArray(result.list))throw Error();
  indicator.textContent='Разных ников за период до фильтрации — '+result.viewers;
  if(!result.list.length&&!append)feed.append(make('p','Нет событий по выбранным условиям.'));
  for(const [id,ms,login,group,kind,page,online] of result.list.slice(0,50)){
   const item=make('div',null,'activityRow');
   const who=login?'@'+login:group==='guest'?'Гость':'Сеанс не подтверждён';
   const what=kind==='entry'?'Визит · '+sections[page]:kind==='page'?sections[page]:events19[kind];
   const actor=make(login?'button':'span',who,'actor19');
   if(login){actor.type='button';actor.title='Показать события @'+login;actor.onclick=()=>{filters.elements.nick.value=login;filters.elements.mode.value='all';historyRows()}}
   const stamp=make('time',dateMSK.format(ms));stamp.dateTime=new Date(ms).toISOString();
   item.append(stamp,actor,make('span',what),make('small',online?'В кампании':'Без кампании'));
   feed.append(item);cursor=id;
  }
  more.hidden=result.list.length<=50;
 }catch{if(version===activityVersion){indicator.textContent='Не удалось загрузить журнал. Повтори запрос.';more.hidden=!append}}
}
async function loadUsage(){
 if(usage.hidden||!usage.open)return;
 const v=++summaryVersion;
 report.textContent='Загрузка…';
 historyRows();
 try{
  const result=await auth.ownerReport('summary');
  if(v!==summaryVersion)return;
  if(result.status!=='summary'){resetUsage(null);return}
  summaryRows=result.rows;showUsage();
 }catch{if(v===summaryVersion)report.textContent='Не удалось загрузить статистику. Попробуй ещё раз.'}
}
filters.onsubmit=e=>{e.preventDefault();historyRows()};
filters.onchange=e=>{if(e.target.tagName==='SELECT')historyRows()};
filters.elements.nick.oninput=()=>{activityVersion++;more.hidden=true};
more.onclick=()=>historyRows(true);
usage.ontoggle=()=>{
 if(usage.open)loadUsage();
 else{activityVersion++;summaryVersion++;feed.replaceChildren();report.replaceChildren();indicator.textContent='';more.hidden=true}
};
period.onchange=showUsage;usage.querySelector('.usageTools button').onclick=loadUsage;
window.addEventListener('pagehide',()=>resetUsage(account));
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
 if(cabinet||retinue)connect(user,expire,retinue);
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
if(retinue||['guide','classes','items','troops'].includes(tab)){
 document.body.classList.add('hubLibrary');
 const scene=$('.scene');scene.src='/BLTHub/assets/march.png';scene.hidden=false;
}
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
auth.completeView();
auth.loginVisible();
if(cabinet||route||tab==='leaders'||players||!browse)auth.followChanges(()=>{
 if(cabinet||retinue){if(account)refreshView()}
 else if(route)visit(route);
 else if(tab==='leaders'||players&&account){
  if(players&&document.activeElement?.matches('input'))return;
  invalidate();directory(tab,lang,words[lang][tab],expire,true)
 }else if(!restricted)population()
});
