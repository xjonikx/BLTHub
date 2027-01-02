const $=s=>document.querySelector(s);
const each=(s,f)=>document.querySelectorAll(s).forEach(f);
export const words = {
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

const release='hub5';
export function hubLink(page){
 const q=new URLSearchParams();
 if(page)q.set('page',page);
 q.set('v',release);
 return '/BLTHub/?'+q;
}
export function nav(signed,page){
 $('.brand').href=hubLink('');
 each('.library a',a=>{
  const id=a.dataset.text;
  if(id==='players'||id==='cabinet')a.hidden=!signed;
  if(id!=='perks')a.href=hubLink(id);
  if(id===page)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
}
export function perksLink(lang,slot){
 const a=$('#perks'),q=new URLSearchParams({lang,v:release});
 const mod=slot||new URL(a.href).searchParams.get('mod');
 if(mod)q.set('mod',mod.toLowerCase());
 a.href='/BLTHub/perks.html?'+q;
}
export function bindDialogs(language){
 const modal=$('dialog');
each('[data-dialog]',n=>n.onclick=()=>{
  const key=n.dataset.dialog;
  $('#modal-title').textContent=words[language()][key];
  $('#copy').replaceChildren(...words[language()][key+'Body'].map(line=>{
    const p=document.createElement('p');p.textContent=line;return p;
  }));
  modal.showModal();
});
modal.onclick=e=>{
  const r=modal.getBoundingClientRect();
  if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close();
};
}
