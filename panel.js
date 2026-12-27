import {sync} from './auth.js?v=sync5';
const $=q=>document.querySelector(q);
const root=$('#dashboard');
let lang='ru',session=0,user=null,state={},busy=false,page=0,error='',cooldown=0;
let pulse,collection=0,phase='',waitStart=0;
const t=(ru,en)=>lang==='ru'?ru:en;
const num=x=>Number(x).toLocaleString(lang==='ru'?'ru-RU':'en-US');
const date=x=>new Date(x).toLocaleString(lang==='ru'?'ru-RU':'en-US',{dateStyle:'medium',timeStyle:'medium'});
function node(tag,cls='',text){
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;
}
function withKids(tag,cls,...kids){const n=node(tag,cls);n.append(...kids);return n}
function button(label,fn,cls=''){
 const b=node('button',cls,label);b.onclick=fn;return b;
}
const stats={
 TotalKills:['Убийства','Kills'],TotalDeaths:['Смерти','Deaths'],Battles:['Сражения','Battles'],
 Summons:['Призывы','Summons'],Attacks:['Атаки','Attacks'],
 ConsecutiveSummons:['Призывы подряд','Consecutive summons'],ConsecutiveAttacks:['Атаки подряд','Consecutive attacks'],
 TotalHeroKills:['Убийства героев','Hero kills'],TotalViewerKills:['Убийства зрителей','Viewer kills'],
 TotalStreamerKills:['Убийства стримера','Streamer kills'],TotalMountKills:['Убитые скакуны','Mount kills'],
 TotalHeroDeaths:['Смерти от героев','Deaths to heroes'],TotalViewerDeaths:['Смерти от зрителей','Deaths to viewers'],
 TotalStreamerDeaths:['Смерти от стримера','Deaths to streamer'],TotalMountDeaths:['Гибель скакунов','Mount deaths'],
 TotalTournamentRoundWins:['Победы в раундах','Tournament rounds won'],
 TotalTournamentRoundLosses:['Поражения в раундах','Tournament rounds lost'],
 TotalTournamentFinalWins:['Победы в турнирах','Tournament victories'],
 TotalDaggerKills:['Кинжалы','Daggers'],Total1HSwordKills:['Одноручные мечи','One-handed swords'],
 Total2HSwordKills:['Двуручные мечи','Two-handed swords'],Total1HAxeKills:['Одноручные топоры','One-handed axes'],
 Total2HAxeKills:['Двуручные топоры','Two-handed axes'],Total1HMaceKills:['Одноручные булавы','One-handed maces'],
 Total2HMaceKills:['Двуручные булавы','Two-handed maces'],TotalPickKills:['Клевцы','Picks'],
 Total1HPoleKills:['Одноручное древковое','One-handed polearms'],Total2HPoleKills:['Двуручное древковое','Two-handed polearms'],
 TotalStoneKills:['Камни','Stones'],TotalBowKills:['Луки','Bows'],TotalXBowKills:['Арбалеты','Crossbows'],
 TotalSlingKills:['Пращи','Slings'],TotalThrowAxeKills:['Метательные топоры','Throwing axes'],
 TotalThrowKnifeKills:['Метательные ножи','Throwing knives'],TotalJavelinKills:['Дротики','Javelins']
};
function skin(id){
 if(id<0)return t('Наследовать','Inherit');
 return t(['Золото','Лёд','Угли','Нефрит','Аметист','Янтарь','Случайно'],
  ['Gold','Ice','Ember','Jade','Amethyst','Amber','Random'])[id]||'—';
}
function pair(label,value){return withKids('div','pair',node('span','',label),node('b','',value))}
function describe(d){
 const summary=node('div','numbers');
 for(const k of ['TotalKills','TotalDeaths','Battles','TotalTournamentFinalWins'])
   summary.append(pair(t(...stats[k]),num(d.stats[k]??0)));
 const groups=node('div','groups');
 const keys=Object.keys(stats);
 for(const [a,b,title] of [[3,7,t('Участие в боях','Participation')],[7,15,t('В бою','Combat')],[15,18,t('Турниры','Tournaments')],[18,keys.length,t('Убийства по оружию','Weapon kills')]]){
   const list=node('section','record');list.append(node('h3','',title));
   keys.slice(a,b).forEach(k=>list.append(pair(t(...stats[k]),num(d.stats[k]??0))));
   groups.append(list);
 }
 const units=node('section','record');
 units.append(node('h3','',t('Свита','Retinue')),pair(t('В строю','Active'),num(d.retinue)),pair(t('Резерв','Reserve'),num(d.reserve)));
 groups.append(units);
 return [summary,groups];
}
function awards(d){
 const grid=node('div','tiles');
 for(const a of d.achievements){
   const tile=node('article','record'+(a.done?' completed':''));
   tile.append(node('small','',a.done?t('Получено','Earned'):t('Прогресс','Progress')),node('h3','',a.name));
   if(a.before){
     const prior=d.achievements.find(x=>x.id===a.before);
     tile.append(pair(t('Предыдущее','Requires'),(d.history.includes(a.before)?'✓ ':'')+(prior?.name||'—')));
   }
   for(const r of a.rules){
     tile.append(pair(r.text,r.goal==null?num(r.now):num(r.now)+' / '+num(r.goal)));
     if(r.goal>0 && ['Greater','GreaterOrEqual'].includes(r.op)){
       const meter=node('progress');meter.max=r.goal+(r.op==='Greater'?1:0);meter.value=Math.max(0,r.now);meter.setAttribute('aria-label',r.text);tile.append(meter);
     }
   }
   if(a.unlocked>=0)tile.append(pair(t('Открывает облик','Unlocks'),skin(a.unlocked)));
   grid.append(tile);
 }
 const won=d.achievements.filter(a=>a.done).length;
 return [node('p','total',t('Получено ','Earned ')+won+' / '+d.achievements.length),grid];
}
function skins(d){
 const preview=!d, catalog=state.catalog;
 const account=state.catalogSlot||state.active;
 const entries=preview?(catalog?.unlocks||[]):d.achievements;
 let total=0;
 const save=id=>load('pick',{slot:state.profile,revision:state.updated,id});
 const s=d?.styles||{locked:catalog?.locked??0},grid=node('div','tiles outfits');
 const summary=node('div','groups short');
 if(!preview)summary.append(pair(t('Облик профиля','Profile skin'),skin(s.fallback)),pair(t('Назначено ведущим','Streamer preset'),skin(s.preferred)),
   pair(t('Кричалки','Battle cries'),skin(s.cry)),pair(t('Серии убийств','Kill streaks'),skin(s.streak)),pair(t('Достижения','Achievements'),skin(s.award)));
 for(let i=0;i<6;i++){
   const bit=1<<i,owned=s.earned&bit,granted=s.granted&bit,locked=(s.locked&bit)&&!owned&&!granted;
   if(!locked)total++;
   const box=node('article','record'+(!preview&&locked?' locked':''));
   const frame=node('img');frame.src='assets/skin-'+i+'.png';frame.alt='';frame.width=840;frame.height=268;
   const cardArt=withKids('div','frame',frame,node('b','',d?.hero||user.name));
   const how=preview?(!catalog?t('Предпросмотр','Preview'):locked?t('За достижение','Achievement required'):t('Базовый','Standard')):owned?t('Заработан','Earned'):granted?t('Открыт ведущим','Granted by streamer'):locked?t('Закрыт','Locked'):t('Доступен','Available');
   box.append(cardArt,pair(skin(i),how));
   const needed=entries.filter(a=>a.unlocked===i).map(a=>preview?[a.name,...(a.rules||[])].filter(Boolean).join(' · '):a.name);
   if(needed.length)box.append(node('p','note',t('Достижение · ','Achievement · ')+needed.join(' · ')));
   if(!preview&&state.canPick&&!locked){
     const selected=s.chosen===i;
     if(selected)box.classList.add('equipped');
     const pick=button(selected?t('Выбрано','Selected'):t('Применить','Apply'),()=>save(i),'choose');
     pick.disabled=selected||busy;
     pick.setAttribute('aria-label',pick.textContent+' · '+skin(i));
     box.append(pick);
   }
   grid.append(box);
 }
 const label=preview?(account?t('Каталог · ','Catalogue · ')+account:t('Каталог обликов','Skin catalogue')):t('Открыто ','Unlocked ')+total+' / 6';
 const progress=node('div','collectionCount',label);
 if(!preview){
   const bar=node('progress');bar.max=6;bar.value=total;bar.setAttribute('aria-label',label);
   progress.append(bar);
 }
 if(preview){
   const tip=catalog?t('Синхронизируй героя, чтобы увидеть свои награды и выбрать облик.','Sync your hero to see your rewards and choose a skin.'):t('Здесь можно примерить все шесть обликов. Условия открытия появятся при подключении кампании.','Preview all six skins here. Unlock requirements appear when the campaign connects.');
   return [progress,node('p','catalogNote',tip),grid];
 }
 const intro=node('div','skinInfo');
 const current=(s.chosen??-1)>=0;
 const help=state.canPick?t('Выбор меняет основной облик. Для отдельных событий действуют настройки ведущего.','Your choice sets the default skin. Event settings from the streamer take priority.'):t('Для смены облика синхронизируй героя в активной кампании.','Sync your hero with the active campaign to change skins.');
 const detail=node('div','');
 detail.append(node('b','',t('Мой выбор · ','My choice · ')+(current?skin(s.chosen):t('По умолчанию','Default'))),node('p','note',help));
 intro.append(detail);
 if(current&&state.canPick){
   const reset=button(t('Сбросить','Reset'),()=>save(-1),'choose');
   reset.disabled=busy;intro.append(reset);
 }
 return [progress,intro,grid,summary];
}
function cries(d){
 if(!d.cries.length)return [node('p','total',t('У героя пока нет личных кричалок.','No personal battle cries yet.'))];
 const grid=node('div','tiles');
 for(const c of d.cries){
   grid.append(withKids('article','record',node('small','',c.active?t('Активна','Active'):t('Неактивна','Inactive')),node('h3','',c.text)));
 }
 return [grid];
}
function titles(d){
 const card=node('article','record');
 card.append(node('small','',t('Текущий титул','Current title')),node('h3','',d?.title||'—'));
 card.append(node('p','note',d?t('Титул зависит от положения героя в кампании.','Your title reflects your position in the campaign.'):t('Синхронизируй героя, чтобы увидеть его титул.','Sync your hero to see their title.')));
 return [card];
}
function empty(text){
 return [node('p','empty',text+' '+t('Нажми «Синхронизировать», когда ведущий загрузит кампанию.','Click Sync when the streamer loads the campaign.'))];
}
function collections(d){
 const menu=node('div','subnav'), body=node('div','collectionBody');
 const sections=[skins,hero=>hero?cries(hero):empty(t('Личные кричалки пока не загружены.','No battle cries loaded yet.')),titles];
 function choose(i){
   collection=i;
   Array.from(menu.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   body.replaceChildren(...sections[i](d));
 }
 t(['Облики','Кричалки','Титулы'],['Skins','Battle cries','Titles']).forEach((v,i)=>menu.append(button(v,()=>choose(i))));
 choose(collection);
 return [menu,body];
}
function character(d){
 if(!d)return empty(t('Герой пока не загружен.','No hero loaded yet.'));
 const records=node('div','tiles');
 const role=node('section','record'),battle=node('section','record');
 role.append(node('h3','',t('Персонаж','Character')),pair(t('Класс','Class'),d.role||'—'),pair(t('Титул','Title'),d.title||'—'),pair(t('Клан','Clan'),d.clan||'—'),pair(t('Королевство','Kingdom'),d.kingdom||'—'));
 battle.append(node('h3','',t('Боевой путь','Campaign')),pair(t('Сражения','Battles'),num(d.stats.Battles??0)),pair(t('Победы в турнирах','Tournament wins'),num(d.stats.TotalTournamentFinalWins??0)),pair(t('Свита в строю','Active retinue'),num(d.retinue)),pair(t('В резерве','In reserve'),num(d.reserve)));
 records.append(role,battle);
 return [records];
}
function view(){
 const out=$('#content');out.replaceChildren();
 const d=state.data;
 if(d){
 const heading=withKids('div','identity',node('small','',state.profile+'  /  '+d.role),node('h2','',d.hero),
   node('span','',[d.title,d.clan,d.kingdom].filter(Boolean).join('  ·  ')));
 const right=withKids('div','assets',pair(t('Уровень класса','Class level'),num(d.level)),pair(t('Золото','Gold'),num(d.gold)));
 out.append(withKids('section','hero',heading,right));
 }
 const tabs=node('div','tabs');
 const body=node('div','pageBody');
 const sections=[character,hero=>hero?describe(hero):empty(t('Статистика пока не загружена.','No statistics loaded yet.')),hero=>hero?awards(hero):empty(t('Достижения пока не загружены.','No achievements loaded yet.')),collections];
 const go=i=>{
   page=i;
   Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===page)));
   body.replaceChildren(...sections[page](d));
 };
 t(['Персонаж','Статистика','Достижения','Коллекции'],['Character','Statistics','Achievements','Collections']).forEach((name,i)=>tabs.append(button(name,()=>go(i))));
 out.append(tabs,body);go(page);
}
function updateButton(){
 const b=$('#refresh');if(!b)return;
 const left=Math.max(0,Math.ceil((cooldown-Date.now())/1000));
 b.disabled=busy||left>0;
 b.textContent=busy?t('Обновление…','Updating…'):t('Синхронизировать','Sync')+(left?' · '+left+t(' с','s'):'');
 if(!left)clearInterval(pulse);
}
function display(){
 if(!user)return;
 const details=$('#syncInfo');
 const current=state.online;
 const info=t('Кампания','Campaign')+' · '+(current?state.active:state.online===false?t('нет связи','offline'):'…');
 details.replaceChildren(node('span',current?'online':'',info));
 if(state.updated)details.append(node('span','',t('Обновлено ','Updated ')+date(state.updated)));
 const slot=$('#profileSlot');
 slot.hidden=!(state.profiles?.length>1);
 slot.disabled=busy;slot.setAttribute('aria-label',t('Сохранённый профиль','Saved profile'));
 slot.replaceChildren(...(state.profiles||[]).map(k=>new Option(k,k,false,k===state.profile)));
 const messages={
  offline:t('Игра сейчас не на связи. Обновить данные можно, когда загружена кампания и включён BLT Hub.','Game offline. Sync is available when a campaign is running with BLT Hub enabled.'),
  ready:t('Кампания подключена. Нажми «Синхронизировать», чтобы загрузить героя.','Campaign connected. Click Sync to load your hero.'),
  done:t('Показаны данные последней синхронизации.','Showing the last synced data.'),
  loading:t('Загружаем данные кабинета…','Loading your profile…'),
  sending:t('Отправляем запрос…','Sending request…'),
  invalid:t('Игра прислала данные в неизвестном формате. Обнови страницу.','Unsupported game data. Reload the page.'),
  missing:t('В этой кампании не найден действующий герой с твоим логином Twitch.','No active hero matches your Twitch login in this campaign.'),
  conflict:t('Есть конфликт привязки Twitch. Ведущему нужно проверить владельца героя.','The streamer needs to check conflicting hero ownership.'),
  failed:t('Игра не смогла собрать данные героя.','The game could not collect the hero data.'),
  timeout:t('Ответ игры не получен. Попробуй ещё раз.','The game did not respond. Please retry.'),
  network:t('Нет связи с кабинетом. Попробуй ещё раз.','Cannot reach the hub. Please try again.'),
  stale:t('Данные героя изменились. Синхронизируй его ещё раз.','Your hero changed. Please sync again.'),
  denied:t('Этот облик недоступен. Обнови коллекцию.','This skin is unavailable. Sync your collection again.'),
  applied:t('Игра подтвердила смену облика.','The game confirmed the skin change.'),
  cooldown:t('Недавно уже был запрос. Дождись конца отсчёта.','A request was just made. Wait for the countdown to finish.'),
  changed:t('Кампания сменилась. Синхронизируй героя ещё раз.','The campaign changed. Please sync again.'),
  waiting:t('Ждём ответ из игры…','Waiting for the game…'),
  archive:t('Показана последняя сохранённая копия.','Showing the last saved snapshot.'),
  old:t('На экране сохранённые данные другой кампании. Кнопка обновит активную.','Viewing another campaign. Sync updates the active campaign.'),
  success:t('Данные получены из игры.','Updated from the game.')
 };
 const notice=error||(busy?phase:state.status);
 const notes=[messages[notice]||messages.failed];
 if(state.data&&notice==='success'){
   notes[0]=t('Синхронизация завершена','Sync complete')+' · '+state.data.hero+' · '+state.profile+' · '+date(state.updated);
 }
 if(notice==='waiting')notes[0]+=' '+Math.floor((Date.now()-waitStart)/1000)+t(' с','s');
 if(state.data&&!busy){
   if(current&&!state.sameWorld)notes.push(messages.old);
   else if(!current||error||['missing','conflict','failed','timeout','stale','denied','changed'].includes(notice))notes.push(messages.archive);
 }
 const noticeBox=$('#notice');
 noticeBox.dataset.kind=busy?'busy':['success','applied'].includes(notice)?'ok':['ready','done'].includes(notice)?'info':'warning';
 noticeBox.textContent=notes.filter(Boolean).join(' ');

 updateButton();view();
}
let onExpiry;
async function load(op,chosen='',initial){
 if(busy||!user)return;
 const stamp=session;
 busy=true;error='';phase=op==='read'?'loading':'sending';display();
 try{
   let result=initial??await sync(op,chosen);
   if(stamp!==session)return;
   if(result.status==='pending'){
     if(op==='read'&&result.data?.version===1)state=result;
     phase='waiting';waitStart=Date.now();
     display();
   }
   for(let n=0;result.status==='pending'&&n<19;n++){
     await new Promise(resolve=>setTimeout(resolve,n<4?1800:3500));
     if(stamp!==session)return;
     result=await sync('poll');
     if(stamp!==session)return;
     if(result.status==='pending')display();
   }
   if(stamp!==session)return;
   if(result.status==='pending'){state.canPick=false;error='timeout';return}
   if(op==='pick'&&!result.profiles){
    state.canPick=false;
    if(result.status==='offline'){state.online=false;state.status='offline'}
    else error=result.status==='stale'?'stale':'failed';
    return;
  }
   if(result.data&&result.data.version!==1){error='invalid';return}
   if(result.status==='done'&&!result.data){error='failed';return}
   state=result;
   if((op==='pick'||op==='sync')&&result.status==='ready')state.status='changed';
   if(op==='pick'&&result.status==='done')state.status=result.data?.styles?.chosen===chosen.id&&result.profile===chosen.slot&&result.sameWorld?'applied':'stale';
   if((op==='sync'||phase==='waiting')&&op!=='pick'&&result.status==='done'){
     state.status=result.sameWorld?'success':'changed';
   }
   cooldown=Date.now()+(result.cooldown||0)*1000;
   clearInterval(pulse);
   if(result.cooldown)pulse=setInterval(updateButton,500);
 }catch(e){
   if(stamp!==session)return;
   if(e.message==='expired')onExpiry();
   else error='network';
 }finally{if(stamp===session){busy=false;display()}}
}
export function localize(value){lang=value;display()}
export function connect(account,expired,initial){
 ++session;
 user=account;onExpiry=expired;state={};busy=false;page=3;collection=0;cooldown=0;error='';
 clearInterval(pulse);
 document.body.classList.toggle('signed',!!user);
 root.hidden=!user;
 $('#content').replaceChildren();$('#notice').textContent='';$('#syncInfo').replaceChildren();
 if(!user)return;
 $('#refresh').onclick=()=>load('sync');
 $('#profileSlot').onchange=e=>load('read',e.target.value);
 load('read','',initial);
}
