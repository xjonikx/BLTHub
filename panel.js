import {characterClasses} from './classes.js?v=taom4';
import {squadPlanner} from './retinue.js?v=taom4';
import {wardrobe,dress,clearDraft,publicItems,describeItem,rewardPreview} from './wardrobe.js?v=calculator1';
import {tracePanel,temporary,sync,design,lookup,watch,cachedPanel,rememberPanel,fittingSnapshot} from './auth.js?v=calculator1';
const $=q=>document.querySelector(q);
const root=$('#dashboard');
let lang='ru',session=0,user=null,state={},busy=false,page=0,error='',cooldown=0;
let pulse,collection=0,phase='';
let retryCount=0,seenTimer,link='unknown',pickId=null,lastPick=null;
function received(reply){
  if(reply.online==null)return;
  clearTimeout(seenTimer);
  const age=Math.max(0,Number(reply.age)||0);
  link=!reply.online?'offline':age>=25?'delayed':'live';
  if(reply.online){
    seenTimer=setTimeout(()=>{
      link='unchecked';
      if(user)display(false);
    },Math.max(1,45-age)*1000);
  }
}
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
const baseKeys=Object.keys(stats);
const squadStats={
 "Hired": [
  "Нанято",
  "Hired"
 ],
 "Elite": [
  "Нанято элиты",
  "Elite hired"
 ],
 "Upgraded": [
  "Улучшено",
  "Promotions"
 ],
 "Dismissed": [
  "Уволено",
  "Dismissals"
 ],
 "HireGold": [
  "Золото на найм",
  "Recruitment cost"
 ],
 "UpgradeGold": [
  "Золото на улучшения",
  "Promotion cost"
 ],
 "Gold": [
  "Заработано золота",
  "Gold earned"
 ],
 "XP": [
  "Опыт владельцу",
  "Owner XP"
 ],
 "Kills": [
  "Выведено противников",
  "Enemy takedowns"
 ],
 "Heroes": [
  "Из них героев",
  "Hero takedowns"
 ],
 "Damage": [
  "Нанесено урона",
  "Damage dealt"
 ],
 "Received": [
  "Получено урона",
  "Damage taken"
 ],
 "Lost": [
  "Погибло навсегда",
  "Permanent losses"
 ],
 "Wounded": [
  "Ранено",
  "Wounded"
 ],
 "Battles": [
  "Сражения",
  "Battles"
 ],
 "Sieges": [
  "Из них осад",
  "Siege battles"
 ],
 "Survived": [
  "Бои без выбываний",
  "Battles without casualties"
 ],
 "BestKills": [
  "Рекорд за бой по противникам",
  "Best battle takedowns"
 ],
 "BattleDeaths":["Убито в бою","Killed in battle"],
 "Routed":["Отступило","Routed"],
 "Standing":["Осталось в строю за все бои","Standing across all battles"],
 "Healed":["Восстановлено здоровья","HP restored"],
 "BestDamage": [
  "Рекорд урона за бой",
  "Best battle damage"
 ]
};
const battleStats={
 "Deployed": [
  "Бойцов вышло в бой",
  "Fighters deployed"
 ],
 "Wins": [
  "Побед",
  "Victories"
 ],
 "Defeats": [
  "Поражений",
  "Defeats"
 ],
 "Unresolved": [
  "Боёв без итогового решения",
  "Battles without a result"
 ],
 "WinsIntact": [
  "Побед без выбываний",
  "Wins with everyone standing"
 ],
 "WinsNoLoss": [
  "Побед без безвозвратных потерь",
  "Wins without permanent losses"
 ],
 "EnemyDeaths": [
  "Противников убито",
  "Enemies killed"
 ],
 "EnemyWounded": [
  "Противников оглушено",
  "Enemies knocked unconscious"
 ]
};
const orderStats={
 "OrdersIssued": [
  "Заданий выдано бойцам",
  "Individual assignments issued"
 ],
 "OrdersConfirmed": [
  "Заданий с подтверждённым результатом",
  "Assignments with observed results"
 ],
 "WeaponChanges": [
  "Смен оружия по приказу",
  "Weapon switches on order"
 ],
 "Mounted": [
  "Посадок по приказу",
  "Mounts on order"
 ],
 "Dismounted": [
  "Спешиваний по приказу",
  "Dismounts on order"
 ],
 "Interceptions": [
  "Перехватов с уроном при защите",
  "Guard interceptions with damage"
 ],
 "BannerBattles": [
  "Боёв с измеренным эффектом личного знамени",
  "Battles with a measured personal banner effect"
 ]
};
Object.assign(squadStats,battleStats,orderStats);
const squadGroups={Retinue:['Вся свита','All troops'],FieldRetinue:['Полевая','Field'],SiegeRetinue:['Осадная','Siege']};
for(const [prefix,title] of Object.entries(squadGroups)){
 for(const [suffix,labels] of Object.entries(squadStats))
  stats[prefix+suffix]=labels.map((v,i)=>title[i]+' · '+v);
}
function retinueReport(d){
 const card=withKids('details','record retinueReport',
  node('summary','',t('Свита','Retinue')+' · '+t('Полевая','Field')+' '+num(d.retinue??0)+' · '+t('Осадная','Siege')+' '+num(d.reserve??0)));
 if(typeof d.siegeEnabled!=='boolean'){
  card.append(node('p','note',t('Статистика свиты появится после обновления снимка кампании.','Squad statistics will appear after the campaign snapshot updates.')));
  return card;
 }
 card.append(node('p','note',d.siegeEnabled?
   t('В осадах участвует отдельный состав.','The dedicated squad serves in sieges.'):
   t('Полевая свита участвует в осадах пешком.','The field squad fights on foot in sieges.')));
 if(d.retinueStatsVersion>=3)card.append(node('p','note',t(
  'Приказ пяти бойцам даёт пять заданий. В защите учитывается удар по цели рядом с командиром. Один результат на бойца за приказ.',
  'An order to five fighters gives five assignments. Guard requires a hit on the target near the leader. Each assignment counts once.')));
 const table=node('table','squadStats');
 const header=withKids('tr','',node('th','',t('С начала учёта','Since tracking began')));
 Object.values(squadGroups).forEach(label=>header.append(node('th','',t(...label))));
 table.append(withKids('thead','',header));
 const body=node('tbody');
 for(const [key,labels] of Object.entries(squadStats)){
  if(!(d.retinueStatsVersion>=3) && Object.hasOwn(orderStats,key))continue;
  if(!(d.retinueStatsVersion>=2) && Object.hasOwn(battleStats,key))continue;
  const row=withKids('tr','',node('th','',t(...labels)));
  for(const prefix of Object.keys(squadGroups))row.append(node('td','',num(d.stats?.[prefix+key]??0)));
  body.append(row);
 }
 table.append(body);
 card.append(withKids('div','squadScroll',table));
 return card;
}
function skin(id){
 if(id==null||id<0)return t('По настройкам ведущего','Streamer settings');
 return t(['Золото','Лёд','Угли','Нефрит','Аметист','Янтарь','Случайно'],
  ['Gold','Ice','Ember','Jade','Amethyst','Amber','Random'])[id]||'—';
}
function pair(label,value){return withKids('div','pair',node('span','',label),node('b','',value))}
function describe(d,personal=true){
 const summary=node('div','numbers');
 for(const k of ['TotalKills','Battles','TotalHeroKills','TotalTournamentFinalWins'])
   summary.append(pair(t(...stats[k]),num(d.stats[k]??0)));
 const groups=node('div','statGrid');
 const table=(title,keys)=>{
  const box=withKids('section','record',node('h3','',title));
  keys.forEach(k=>box.append(pair(t(...stats[k]),num(d.stats[k]??0))));
  groups.append(box);
 };
 const keys=baseKeys;
 table(t('Кампания','Campaign'),['Battles','Summons','Attacks','ConsecutiveSummons','ConsecutiveAttacks']);
 table(t('Победы в бою','Combat victories'),['TotalKills',...keys.slice(7,11)]);
 table(t('Потери','Losses'),['TotalDeaths',...keys.slice(11,15)]);
 table(t('Турниры','Tournaments'),keys.slice(15,18));
 table(t('Ближний бой','Melee'),keys.slice(18,28));
 table(t('Дальний бой','Ranged'),keys.slice(28));
 if(personal){
   groups.append(retinueReport(d));
   const support=withKids('section','record',node('h3','',t('Донаты','Donations')));
   if(d.support){
    const money=d.support.kopecks;
    support.append(pair('DonationAlerts',Number.isSafeInteger(money)?new Intl.NumberFormat(lang,{style:'currency',currency:'RUB'}).format(money/100):'—'),
     pair(t('Прямые начисления','Direct credits'),num(d.support.count)),
     pair(t('Получено золота','Gold received'),num(d.support.gold)),
     node('small','',money==null?t('Обнови данные героя','Sync your character'):t('С начала учёта в кампании','Since tracking began in this campaign')));
   }
   else support.append(node('p','note',t('Синхронизируй героя для обновления.','Sync your hero to update.')));
   groups.append(support);
 }
 return [summary,groups];
}
function ruleName(r){
 const op={Greater:'>',GreaterOrEqual:'≥',Less:'<',LessOrEqual:'≤'}[r.op];
 return op&&stats[r.stat]?t(...stats[r.stat])+' '+op+' '+num(r.goal):r.text;
}
const prefix=/^(?:Фон|Рамка|Эмблема|Эффект|Background|Frame|Emblem|Effect)\s*·\s*/i;
const cleanTitle=name=>String(name||'').replace(prefix,'');
const normal=name=>name.replaceAll('’',"'").toLowerCase();
function matches(name,i){
 return ['ru','en'].some(locale=>normal(describeItem(i,locale))===normal(name));
}
let awardView;
function awards(d,visit=false){
 const labels=lang==='ru'?['Фоны','Рамки','Эмблемы','Эффекты','Кампания']:['Backgrounds','Frames','Emblems','Effects','Campaign'];
 const groups=labels.map(()=>[]);
 const source=visit?d.awards.map((name,k)=>({name,item:d.awardItems?.[k],done:true})):d.achievements;
 for(const a of source){
  if(!a.done && a.enabled===false)continue;
  const name=cleanTitle(a.name);
  let item=visit?a.item:d.library?.findIndex(x=>x.id===a.id);
  if(visit && item==null && prefix.test(a.name))item=d.unlocked.find(i=>i>=0 && i<44 && matches(name,i));
  if(!Number.isInteger(item)||item<0||item>=44)item=-1;
  const title=item>=0 && matches(name,item)?describeItem(item,lang):name;
  const category=item<0?(a.unlocked>=0?1:4):item<26?0:item<29||item>=38&&item<42?1:item<33?2:3;
  groups[category].push({...a,item,title});
 }
 const root=node('section','awards exhibit'),bar=node('div','awardTabs'),grid=node('div','tiles'),pager=node('div','switcher');
 const options=node('div','awardOptions');
 const key=JSON.stringify([visit,d.heroId,d.login,d.profile,d.hero]);
 const saved=awardView?.key===key?awardView:null;
 let category=groups[saved?.category]?.length?saved.category:groups.findIndex(g=>g.length),offset=saved?.offset||0;
 if(category<0)return empty(t('Пока нет достижений','No achievements yet'));
 const filter=node('select');
 filter.setAttribute('aria-label',t('Показать достижения','Show achievements'));
 filter.add(new Option(t('Все','All'),'all'));
 filter.add(new Option(t('Получены','Earned'),'yes'));
 filter.add(new Option(t('В процессе','In progress'),'no'));
 if(saved)filter.value=saved.filter;
 filter.onchange=()=>{offset=0;show()};
 function turn(step){
  const b=button(step<0?'‹':'›',()=>{offset+=step;show()},'turn');
  b.setAttribute('aria-label',step<0?t('Назад','Back'):t('Далее','Next'));return b;
 }
 const prev=turn(-1),next=turn(1),pos=node('span');
 pager.append(prev,pos,next);
 groups.forEach((g,i)=>{
  if(!g.length)return;
  const earned=g.filter(a=>a.done).length;
  const b=button(labels[i]+' '+(visit?earned:earned+'/'+g.length),()=>{category=i;offset=0;show()},'choose');
  b.dataset.group=i;bar.append(b);
 });
 function show(){
  for(const b of bar.children)b.setAttribute('aria-pressed',String(+b.dataset.group===category));
  const rows=groups[category].filter(a=>filter.value==='all'||a.done===(filter.value==='yes'));
  const size=matchMedia("(max-width:740px)").matches?2:4,pages=Math.ceil(rows.length/size);
  offset=Math.max(0,Math.min(offset,pages-1));awardView={key,category,offset,filter:filter.value};
  prev.disabled=offset===0;next.disabled=offset>=pages-1;pager.hidden=pages<=1;
  pos.textContent=(offset+1)+' / '+pages;
  grid.replaceChildren();
  if(!rows.length)grid.append(node('p','note',t('Нет достижений с таким статусом','No achievements with this status')));
  for(const a of rows.slice(offset*size,offset*size+size)){
   const tile=node('article','record'+(a.done?' completed':'')),copy=node('div','awardCopy');
   if(a.item>=0)tile.append(rewardPreview(a.item,lang));
   else if(a.unlocked>=0){
    const frame=node('img','exhibitSample');frame.src='assets/skin-'+a.unlocked+'.png';frame.alt=skin(a.unlocked);tile.append(frame);
   }
   const head=withKids('div','awardHead',node('h3','',a.title));
   if(!visit)head.append(node('small','',a.done?t('Получено','Earned'):t('В процессе','In progress')));
   copy.append(head);
   if(a.item>=0 && a.title!==describeItem(a.item,lang))copy.append(pair(t('Награда','Reward'),describeItem(a.item,lang)));
   if(a.before){
    const prior=source.find(x=>x.id===a.before);
    copy.append(pair(t('Сначала','Requires'),(d.history.includes(a.before)?'✓ ':'')+cleanTitle(prior?.name||'—')));
   }
   for(const r of a.rules||[]){
    const goal=r.goal+(r.op==='Greater'?1:0);
    if(goal>0 && ['Greater','GreaterOrEqual'].includes(r.op)){
     copy.append(pair(stats[r.stat]?t(...stats[r.stat]):ruleName(r),num(Math.min(r.now,goal))+' / '+num(goal)));
     const meter=node('progress');meter.max=goal;meter.value=Math.max(0,r.now);meter.setAttribute('aria-label',ruleName(r));copy.append(meter);
    }else copy.append(pair(ruleName(r),num(r.now)));
   }
   if(a.unlocked>=0)copy.append(pair(t('Открывает рамку','Unlocks frame'),skin(a.unlocked)));
   tile.append(copy);grid.append(tile);
  }
 }
 options.append(bar);if(!visit)options.append(filter);options.append(pager);
 root.append(options,grid);show();
 const media=matchMedia('(max-width:740px)');
 const resize=()=>{if(!root.isConnected)return;offset=media.matches?offset*2:Math.floor(offset/2);show()};
 media.addEventListener('change',resize);
 const observer=new MutationObserver(()=>{if(!root.isConnected){media.removeEventListener('change',resize);observer.disconnect()}});
 observer.observe(document.querySelector('main'),{subtree:true,childList:true});
 return [root];
}
function skins(d){
 const preview=!d,catalog=state.catalog,s=d?.styles||{locked:catalog?.locked??0};
 const entries=preview?(catalog?.unlocks||[]):d.achievements;
 const grid=node('div','tiles outfits');
 const ownedMask=(~s.locked|s.earned|s.granted)&63;
 const available=i=>Number.isInteger(i)&&i>=0&&i<6&&!!(ownedMask&(1<<i));
 const usable=i=>available(i)||(i===6&&!!(s.allowed&ownedMask));
 const picked=available(s.chosen)?s.chosen:-1;
 const save=id=>load('pick',{slot:state.profile,revision:state.updated,id});
 const selectedName=t('По настройкам стрима','Stream settings');
 const events=[
   [t('Кричалки','Battle cries'),s.cry],
   [t('Серии убийств','Kill streaks'),s.streak],
   [t('Достижения','Achievements'),s.award]
 ];
 const intro=node('section','skinGuide');
 const top=node('div','skinInfo');
 const copy=node('div','guideCopy');
 copy.append(node('h3','',t('Карточки в игре','In-game cards')));
 const scope=t(['кричалок','серий убийств','достижений'],['battle cries','kill streaks','achievements'])
   .filter((_,i)=>!usable(events[i][1]));
 const text=preview
   ?t('Здесь можно примерить рамку для игровых уведомлений. Выбор откроется после подтверждения из игры.','Preview frames for in-game notifications. Choose one once the game confirms your hero.')
   :scope.length===3
     ?t('Выбери одну рамку для своих кричалок, серий убийств и достижений. Она появится на карточках с твоим именем в игре.','Choose one frame for your battle cries, kill streaks and achievements. It will appear on cards with your name in the game.')
     :scope.length
       ?t('Выбранная рамка появится на карточках '+scope.join(' и ')+'. Для остальных событий ведущий выбрал оформление отдельно.','Your frame will appear on cards for '+scope.join(' and ')+'. The streamer set the other event frames separately.')
       :t('Для всех трёх событий ведущий задал отдельные рамки. Твой выбор сохранится для остальных карточек.','The streamer set all three event frames separately. Your choice will apply to other cards.');
 copy.append(node('p','note',text));
 if(d?.look>=0){
   copy.replaceChildren(node('h3','',t('Активно оформление коллекции','Collection design active')),node('p','note',t('Твой набор применяется к трём уведомлениям и карточке в бою. Выбор готовой рамки заменит набор.','Your design covers the three events and battle overlay. Picking a preset replaces it.')));
 }
 top.append(copy);
 if(!preview&&state.canPick&&s.chosen>=0){
   const reset=button(busy&&pickId===-1?t('Возвращаем…','Restoring…'):t('Вернуть настройки ведущего','Use streamer settings'),()=>save(-1),'choose restore');
   reset.disabled=busy;top.append(reset);
 }
 intro.append(top);
 if(!preview){
   if(!(d.look>=0)&&picked<0&&!usable(s.preferred)&&scope.length&&usable(s.fallback)){
     const explanation=s.fallback===6?t('По умолчанию игра выбирает рамку случайно.','By default, the game picks a random frame.')
       :t('Рамка по умолчанию — «'+skin(s.fallback)+'».','Default frame — '+skin(s.fallback)+'.');
     copy.append(node('p','note',explanation));
   }
   const applied=node('div','applies');
   for(const [name,id] of events){
     const specific=usable(id);
     const value=specific?skin(id):picked>=0?skin(picked):usable(s.preferred)?skin(s.preferred):selectedName;
     const item=withKids('div','eventStyle',node('small','',name),node('b','',value));
     if(specific)item.append(node('span','',t('Задано ведущим отдельно','Set separately by streamer')));
     applied.append(item);
   }
   if(!(d?.look>=0))intro.append(applied);
 }
 const count=node('div','collectionCount');
 const total=Array.from({length:6},(_,i)=>i).filter(available).length;
 count.append(node('h3','',preview?t('Все рамки','All frames'):t('Мои рамки','My frames')));
 if(!preview){
   const label=t('Открыто ','Unlocked ')+total+' / 6';
   const bar=node('progress');bar.max=6;bar.value=total;bar.setAttribute('aria-label',label);
   count.append(node('span','',label),bar);
 }else if(state.catalogSlot)count.append(node('span','',state.catalogSlot));
 const result=[intro,count];
 if(!preview&&!state.canPick){
   result.push(node('p','catalogNote',state.online===false
     ?t('Сейчас доступен просмотр. Смена рамки доступна при подключённой кампании.','Preview only. Campaign connection required to change frames.')
     :t('Смена рамки доступна для подтверждённого героя активной кампании.','The active campaign must confirm the hero before changing frames.')));
 }
 for(let i=0;i<6;i++){
   const bit=1<<i,locked=!available(i),selected=i===picked,applying=busy&&pickId===i;
   const box=node('article','record'+(!preview&&locked?' locked':'')+(selected?' equipped':''));
   const frame=node('img');frame.src='assets/skin-'+i+'.png';frame.alt='';frame.width=840;frame.height=268;
   const cardArt=withKids('div','frame',frame,node('b','',d?.hero||user.name));
   const how=preview?(!catalog?t('Пример','Preview'):locked?t('За достижение','Achievement required'):t('Базовая','Standard')):
     selected?t('Мой выбор','Selected'):locked?t('Закрыта','Locked'):(s.earned&bit)?t('За достижение','Earned'):(s.granted&bit)?t('От ведущего','Streamer gift'):t('Доступна','Available');
   box.append(withKids('div','skinLabel',node('h3','',skin(i)),node('span','',how)),cardArt);
   const goals=entries.filter(a=>a.unlocked===i);
   if(locked){
     if(!goals.length)box.append(node('p','note',t('Условия уточни у ведущего.','Ask the streamer how to unlock this frame.')));
     for(const a of goals){
       const rules=(a.rules||[]).map(r=>typeof r==='string'?r:r.text).filter(Boolean);
       box.append(node('p','unlock',t('Открой достижение «','Earn “')+cleanTitle(a.name)+t('»','”')));
       if(rules.length)box.append(node('p','note',rules.join(' · ')));
     }
   }
   if(!preview&&state.canPick&&!locked){
     const label=applying?t('Ждём подтверждения игры…','Waiting for the game…'):
       selected?t('✓ Выбрана для карточек','✓ Selected for cards'):t('Выбрать для карточек','Use on my cards');
     const pick=button(label,()=>save(i),'choose');
     pick.disabled=selected||busy;
     pick.setAttribute('aria-label',label+' · '+skin(i));box.append(pick);
   }
   grid.append(box);
 }
 return [...result,grid];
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
 card.append(node('p','note',d?t('Титул зависит от положения героя в кампании.','Your title reflects your position in the campaign.'):t('Титул появится после получения данных героя.','The title will appear when hero data arrives.')));
 return [card];
}
function empty(text){
 return [node('p','empty',text)];
}
const armorIndex=()=>{
 return fetch('https://blthub-taom.pages.dev/sets.json?v=gift1',{credentials:'omit',referrerPolicy:'no-referrer'})
  .then(r=>{if(!r.ok)throw Error();return r.json()});
};
const unearnedWornLabel=()=>t('Надето, облик не получен','Equipped, appearance not unlocked');
function armorItems(d){
 const f=d?.fitting;
 if(!f?.earned)return empty(t('Коллекция появится после получения данных TAOM с включённой совместимостью экипировки.','Waiting for TAOM data with equipment compatibility enabled.'));
 const box=node('div','armorSets');
 box.append(node('p','total',t('Загружаю облики…','Loading looks…')));
 armorIndex().then(({sets,names,parts})=>{
   const counts=new Map();
   for(const s of sets)for(const id of Object.values(s.parts))counts.set(id,(counts.get(id)||0)+1);
   for(const s of f.personal||[])for(const id of Object.values(s.parts))counts.set(id,(counts.get(id)||0)+1);
   const slots={HeadArmor:'head',BodyArmor:'body',Cape:'cape',HandArmor:'gloves',LegArmor:'legs'};
   const labels=t({head:'Шлем',body:'Доспех',cape:'Плечи',gloves:'Перчатки',legs:'Обувь'},
                  {head:'Head',body:'Body',cape:'Shoulders',gloves:'Hands',legs:'Feet'});
   const owned=new Set(f.earned);
   const equipped=new Map(Object.keys(labels).filter(k=>f.worn?.[k]).map(k=>[f.worn[k],k]));
   const rows=[...new Set([...owned,...equipped.keys()])].map(id=>{
     const [kind,family]=parts[id]||[],slot=equipped.get(id)||slots[kind];
     const worn=equipped.has(id),earned=owned.has(id),available=!!slot&&slots[kind]===slot;
     const ready=earned&&available&&/^S[A-F0-9]{10}$/.test(f.codes?.[id]);
     return {id,name:names[id]||id,slot,worn,earned,available,ready,family,count:counts.get(id)||0};
   }).sort((a,b)=>a.earned-b.earned||b.ready-a.ready||a.worn-b.worn||a.name.localeCompare(b.name,lang));
   const summary=node('p','total',t('Открыто','Unlocked')+' · '+owned.size+'   /   '+t('Вне комплектов','Standalone')+' · '+rows.filter(x=>x.earned&&!x.count).length);
   const q=node('input');q.type='search';q.placeholder=t('Поиск по названию или ID','Search by name or ID');q.setAttribute('aria-label',q.placeholder);
   const filter=node('select');filter.setAttribute('aria-label',t('Показать облики','Filter looks'));
   t(['Все облики','Вне комплектов','Можно заменить','Надето','Пока недоступны','Только открытые'],['All looks','Standalone','Available swaps','Equipped','Unavailable','Unlocked only']).forEach((label,i)=>filter.add(new Option(label,i)));
   const list=node('div','tiles'),more=button('',()=>append(),'choose');
   box.replaceChildren(summary,withKids('div','setFilters',q,filter),list,more);
   let shown=[],index=0;
   function append(){
     for(const r of shown.slice(index,index+18)){
       const card=node('article','record');
       const group=r.count?t('В комплектах','In sets')+' · '+r.count:t('Вне комплектов','Standalone');
       card.append(node('small','',[labels[r.slot],group].filter(Boolean).join(' · ')),node('h3','',r.name));
       if(!r.earned)card.append(node('p','note',unearnedWornLabel()));
       if(r.worn&&r.available||r.ready){
         const action=!r.earned?t('Посмотреть','View'):r.worn?t('Надето · посмотреть','Equipped · view'):t('Примерить','Try on');
         card.append(button(action,()=>view(4,{[r.slot]:r.id}),'choose'));
       }else{
         const note=!r.available?t('Отсутствует в 3D-каталоге','Missing from 3D catalog'):
           r.family==='Dwarf'&&f.race!=='dwarf'?t('Только для гномов','Dwarves only'):
           r.family==='Human'&&f.race==='dwarf'?t('Не подходит гномам','Does not fit dwarves'):
           t('Недоступно для текущего героя или экипировки','Unavailable for this hero or equipment');
         card.append(node('p','note',note));
       }
       list.append(card);index++;
     }
     more.hidden=index>=shown.length;
     more.textContent=t('Показать ещё','Load more')+' · '+index+' / '+shown.length;
   }
   function refresh(){
     const text=q.value.trim().toLowerCase();
     shown=rows.filter(r=>[true,!r.count,r.ready&&!r.worn,r.worn,!r.ready&&!r.worn,r.earned][+filter.value]&&
       (r.name+' '+r.id).toLowerCase().includes(text));
     index=0;list.replaceChildren();append();
     if(!shown.length)list.append(node('p','total',t('Нет подходящих обликов.','No matching looks.')));
   }
   filter.onchange=q.oninput=refresh;refresh();
 }).catch(()=>box.replaceChildren(node('p','total',t('Не удалось загрузить облики.','Could not load looks.')),button(t('Повторить','Retry'),()=>box.replaceWith(...armorItems(d)),'choose')));
 return [box];
}
function armorSets(d){
 const box=node('div','armorSets'),f=d?.fitting;
 box.append(node('p','total',t('Загружаю комплекты…','Loading outfits…')));
 armorIndex().then(({sets,names})=>{
   const owned=new Set(f?.earned||[]),ready=i=>!!f?.codes?.[i];
   const rows=sets.map(s=>{
     const items=Object.values(s.parts),count=items.filter(i=>owned.has(i)).length;
     const can=count===5&&Object.entries(s.parts).every(([k,i])=>ready(i)||f.worn[k]===i);
     return {...s,items,count,can};
   }).sort((a,b)=>b.can-a.can||b.count-a.count||a.name.localeCompare(b.name,lang));
   const summary=node('p','total',f?t('Собрано полностью','Complete')+' · '+rows.filter(s=>s.count===5).length+' / '+rows.length:
     t('Прогресс появится после получения данных героя TAOM.','Progress will appear once the TAOM hero data arrives.'));
   const search=node('input');search.type='search';search.placeholder=t('Найти по имени или предмету','Search by name or armor');search.setAttribute('aria-label',search.placeholder);
   const filter=node('select');filter.setAttribute('aria-label',t('Показать','Show'));
   t(['Все комплекты','Доступны для примерки','Собраны частично','Воины','Лорды'],['All outfits','Available','In progress','Troops','Lords']).forEach((v,i)=>filter.add(new Option(v,i)));
   const list=node('div','tiles'),more=button('',()=>append(),'choose');
   box.replaceChildren(summary,withKids('div','setFilters',search,filter),list,more);
   let shown=[],index=0;
   function append(){
     for(const s of shown.slice(index,index+12)){
       const card=node('article','record');
       card.append(node('small','',(s.lord?t('Лорд','Lord'):t('Воин','Troop'))+' · '+s.count+'/5'),node('h3','',s.name));
       const parts=node('ul');
       for(const [slot,item] of Object.entries(s.parts)){
         const earned=owned.has(item);
         const status=!earned&&f?.worn?.[slot]===item?' · '+unearnedWornLabel():'';
         parts.append(node('li',earned?'earned':'',(earned?'✓ ':'○ ')+names[item]+status));
       }
       card.append(parts);
       if(s.can)card.append(button(t('Примерить комплект','Try on'),()=>view(4,s.parts),'choose'));
       else if(s.count===5)card.append(node('small','',t('Несовместимо с текущим снаряжением','Not compatible with current gear')));
       list.append(card);index++;
     }
     more.hidden=index>=shown.length;
     more.textContent=t('Показать ещё','Load more')+' · '+index+' / '+shown.length;
   }
   function refresh(){
     const q=search.value.trim().toLowerCase();
     shown=rows.filter(s=>[true,s.can,s.count>0&&s.count<5,!s.lord,s.lord][+filter.value]&&
       (!q||[s.name,...s.items.map(i=>names[i])].some(v=>v.toLowerCase().includes(q))));
     list.replaceChildren();index=0;append();
     if(!shown.length)list.append(node('p','total',t('Нет подходящих комплектов.','No outfits found.')));
   }
   filter.onchange=search.oninput=refresh;refresh();
 }).catch(()=>box.replaceChildren(node('p','total',t('Не удалось загрузить комплекты.','Could not load outfits.'))));
 return [box];
}
function personalArmor(d){
 const f=d.fitting,slots=['head','body','cape','gloves','legs'];
 const list=node('div','tiles'),earned=new Set(f.earned);
 for(const set of f.personal){
   const card=node('article','record'),ids=slots.map(k=>set.parts[k]);
   if(!ids.every(id=>earned.has(id)))continue;
   const codes=ids.map(id=>f.codes?.[id]);
   const ready=set.compatible&&codes.every(code=>/^S[A-F0-9]{10}$/.test(code));
   card.append(node('small','',t('Персональная награда','Personal reward')+' · 5/5'),
     node('h3','',t(set.name,set.english||set.name)),node('p','',t('Меняет только внешний вид.','Appearance only.')));
   if(ready){
     const cmd='!скин '+codes.join('-'),field=node('input');
     field.readOnly=true;field.value=cmd;field.hidden=true;field.setAttribute('aria-label',t('Команда','Command'));
     const copy=button(t('Скопировать !скин','Copy !скин'),async()=>{
       try{await navigator.clipboard.writeText(cmd);copy.textContent=t('Скопировано','Copied')}
       catch{field.hidden=false;field.focus();field.select()}
     },'choose');
     card.append(button(t('Примерить комплект','Try on'),()=>view(4,set.parts),'choose'),copy,field);
   }else card.append(node('p','note',set.compatible?
    t('Для полного комплекта нужны пять совместимых предметов. Отдельные части доступны в разделе «Мои облики».','Equip five compatible items for the full set. Check My looks for individual pieces.'):
    t('Облик сохранён, но сейчас несовместим с персонажем.','Saved, but incompatible with your current character.')));
   list.append(card);
 }
 return [list];
}

function collections(d){
 const menu=node('div','subnav'), body=node('div','collectionBody');
 const sections=[skins,hero=>hero?cries(hero):empty(t('Личные кричалки пока не загружены.','No battle cries loaded yet.')),titles,hero=>wardrobe(hero,user,lang,{
   ruleName,slot:state.profile,sharing:state.sharing,busy,enabled:!busy&&state.canPick,
   equip:id=>load('equip',{slot:state.profile,revision:state.updated,id}),
   share:async(action,id)=>{
     const stamp=session;
     const reply=await design(action,state.profile,state.updated,id);
     if(session!==stamp||!['published','hidden'].includes(reply?.status))throw Error();
     state.sharing=action==='hide'?null:{login:user.login,slot:state.profile,here:true,banner:id};
     rememberPanel(state);
     view();
   }
 })];
 function choose(i){
   collection=i;routeValue('group',i);
   Array.from(menu.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
   body.replaceChildren(...sections[i](d));
   if(i===0){
    const cta=button(t('Собрать набор для игры →','Build an in-game design →'),()=>choose(3),'choose buildLook');
    body.querySelector('.skinGuide')?.prepend(cta);
   }
 }
 const groups=t(['Рамки в игре','Кричалки','Титулы','Личный HUD'],['In-game frames','Battle cries','Titles','Personal HUD']);
 if((state.profile||state.active||requestedSlot)==='TAOM'||(!d&&!state.profile&&!state.active&&!requestedSlot)){sections.push(armorSets,armorItems);groups.push(t('Комплекты брони','Armor sets'),t('Мои облики','My looks'))}
 if(sections.length===6&&d?.fitting?.personal?.length){sections.push(personalArmor);groups.push(t('Персональные награды','Personal rewards'))}
 if(collection>=sections.length)collection=0;
 groups.forEach((v,i)=>menu.append(button(v,()=>choose(i))));
 choose(collection);
 return [menu,body];
}
function character(d){
 if(!d)return empty(t('Персонаж появится здесь после подтверждения из игры.','Your character will appear once the game confirms ownership.'));
 const records=node('div','tiles');
 const role=node('section','record'),battle=node('section','record');
 role.append(node('h3','',t('Персонаж','Character')),pair(t('Класс','Class'),d.role||'—'),pair(t('Титул','Title'),d.title||'—'),pair(t('Клан','Clan'),d.clan||'—'),pair(t('Королевство','Kingdom'),d.kingdom||'—'));
 battle.append(node('h3','',t('Боевой путь','Campaign')),pair(t('Сражения','Battles'),num(d.stats.Battles??0)),pair(t('Победы в турнирах','Tournament wins'),num(d.stats.TotalTournamentFinalWins??0)),pair(t('Полевая свита','Field squad'),num(d.retinue)),pair(t('Осадная свита','Siege squad'),num(d.reserve)));
 records.append(role,battle);
 const parts=[records];
 parts.push(characterClasses(d,lang));
 return parts;
}
let fittingRequest,renderedRoom;
let calculator=false;
function retinueCalculator(d){
 const body=node('div','pageBody retinueCalculator');
 const profile=state.profile||state.active||requestedSlot;
 if(profile&&profile!=='TAOM'){
  body.append(node('p','note',t('Калькулятор пока доступен только в TAOM. Выбери профиль TAOM.','The calculator is currently available for TAOM. Select your TAOM profile.')));
 }else if(!d||!user?.uid||!d.heroId||typeof d.siegeEnabled!=='boolean'||!Number.isInteger(d.retinue)||!Number.isInteger(d.reserve)){
  body.append(node('p','note',t('Для расчёта нужен снимок героя TAOM с данными о свите.','A TAOM hero snapshot with retinue data is required.')));
 }else{
  body.append(node('p','squadIdentity',d.hero+' · '+profile),squadPlanner(d,[user.uid,state.profile,state.scope,d.heroId],{node,withKids,button,t,num}));
 }
 return body;
}
function roomKey(d){
 return JSON.stringify([lang,state.profile,state.scope,d?.heroId,d?.hero,d?.fitting]);
}
function fittingRoom(d,editing=false,outfit=null){
 const box=node('section','fittingRoom');
 renderedRoom=roomKey(d);
 const status=node('p','',t('Открываю примерочную…','Opening the fitting room…'));
 status.setAttribute('role','status');
 box.append(status);
 if(!d||!d.fitting&&(editing||state.ownerVerified===false)){
   status.textContent=t('В сохранённом профиле нет внешности. Она появится после выгрузки подтверждённого героя из TAOM.','The model will be available after receiving the TAOM hero data.');
   return [box];
 }
 const start=()=>{
   fittingRequest?.abort();
   const controller=fittingRequest=new AbortController();
   const {signal}=controller;
   const origin='https://blthub-taom.pages.dev';
   status.textContent=t('Открываю примерочную…','Opening the fitting room…');
   box.replaceChildren(status);
   const frame=node('iframe');
   frame.allow='clipboard-write';
   frame.title=editing?t('Внешность','Appearance'):t('Примерочная TAOM','TAOM fitting room');
   frame.referrerPolicy='no-referrer';
   frame.allowFullscreen=true;
   frame.setAttribute('sandbox','allow-scripts allow-same-origin');
   const fail=()=>{
     if(!box.isConnected||signal.aborted)return;
     controller.abort();
     status.textContent=t('Не удалось загрузить героя.','Could not load the hero.');
     box.replaceChildren(status,button(t('Повторить','Retry'),start,'choose'));
   };
   const timeout=setTimeout(fail,30000);
   signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
   const snapshotRequest=d.fitting?Promise.resolve(null):fittingSnapshot(signal).catch(()=>{fail();return null});
   let sent=false;
   window.addEventListener('message',async event=>{
     if(sent||event.origin!==origin||event.source!==frame.contentWindow||event.data?.type!=='blt-ready')return;
     sent=true;
     try{
       const snapshot=await snapshotRequest;
       if(signal.aborted||!box.isConnected)return;
       clearTimeout(timeout);
       if(!snapshot&&!d.fitting){
         status.textContent=t('Для этого героя ещё нет 3D-снимка в текущем экспорте TAOM.','No snapshot for this hero in the current TAOM export.');
         box.replaceChildren(status);return;
       }
       frame.contentWindow.postMessage({type:'blt-avatar',snapshot,name:d.hero,fitting:d.fitting,editing,outfit},origin);
       status.remove();
     }catch{fail()}
   },{signal});
   frame.src=origin+'/?v=gift1';
   box.append(frame);
 };
 start();
 return [box];
}
function view(openTab,outfit){
 if(openTab===4)page=4;
 const out=$('#content');
 // Keep the frame connected while a job is pending or the only change
 // is e.g. gold. Removing and reinserting it resets WebGL and the draft.
 const keep=!outfit&&page>=4&&out.querySelector('.fittingRoom iframe')&&renderedRoom===roomKey(state.data);
 if(!keep){fittingRequest?.abort();out.replaceChildren()}
 const d=state.data;
 if(d&&!calculator){
 const heading=withKids('div','identity',node('small','',state.profile+'  /  '+d.role),node('h2','',d.hero),
   node('span','',[d.title,d.clan,d.kingdom].filter(Boolean).join('  ·  ')));
 const right=withKids('div','assets',pair(t('Уровень класса','Class level'),num(d.level)),pair(t('Золото','Gold'),num(d.gold)));
 const banner=withKids('section','hero',heading,right);
 if(state.sharing?.here)dress(banner,state.sharing.banner,d);
 if(keep){out.querySelector('.hero')?.replaceWith(banner);return}
 out.append(banner);
 }
 if(calculator){out.append(retinueCalculator(d));return}
 const tabs=node('div','tabs');
 const body=node('div','pageBody');
 const sections=[character,hero=>hero?describe(hero):empty(t('Статистика пока не загружена.','No statistics loaded yet.')),hero=>hero?awards(hero):empty(t('Достижения пока не загружены.','No achievements loaded yet.')),collections];
 const labels=t(['Персонаж','Статистика','Достижения','Коллекции'],['Character','Statistics','Achievements','Collections']);
 if((state.profile||state.active||requestedSlot)==='TAOM'||(!d&&!state.profile&&!state.active&&!requestedSlot)){
   labels.push(t('Примерочная','Fitting room'));
   labels.push(t('Внешность','Appearance'));
   sections.push(hero=>fittingRoom(hero,false,outfit),hero=>fittingRoom(hero,true));
 }
 if(page>=sections.length)page=3;
 const go=i=>{
   if(page===i&&body.querySelector('.fittingRoom'))return;
   fittingRequest?.abort();
   page=i;routeValue('tab',i);
   body.classList.toggle('fittingBody',i===4||i===5);
   Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(j===page)));
   body.replaceChildren(...sections[page](state.data));
   outfit=null;
 };
 labels.forEach((name,i)=>tabs.append(button(name,()=>go(i))));
 out.append(tabs,body);go(page);
}
function updateButton(){
 const b=$('#refresh');if(!b)return;
 const left=Math.max(0,Math.ceil((cooldown-Date.now())/1000));
 b.disabled=busy||left>0;
 if(!left)clearInterval(pulse);
 const retry=$('#retryRead');retry.hidden=!readError||busy;
 retry.textContent=t('Повторить загрузку','Retry loading');
 b.textContent=busy?t('Обновление…','Updating…'):t('Синхронизировать','Sync')+(left?' · '+left+t(' с','s'):'');
 if(!left)clearInterval(pulse);
}
function display(render=true){
 if(!user)return;
 const details=$('#syncInfo');
 const current=state.online;
 if(state.profile||state.active)document.querySelector('#perks').href='perks.html?lang='+lang+'&mod='+encodeURIComponent((state.profile||state.active).toLowerCase());
 const uncertain=phase==='retry'&&busy||['network','server','access','badReply','limited','timeout'].includes(error);
 const status=uncertain?t('Связь не подтверждена','Connection unconfirmed'):
  link==='offline'||link==='unknown'?t(state.data?'Сохранённый профиль':'Личный кабинет',state.data?'Saved profile':'Dashboard'):
  link==='delayed'?t('Ответ игры задерживается','Game response delayed'):
  link==='unchecked'?t('Последняя кампания','Last campaign'):t('Кампания','Campaign');
 const info=status+(state.active&&link!=='offline'?' · '+state.active:'');
 details.replaceChildren(node('span',!uncertain&&link==='live'?'online':'',info));
 if(state.updated)details.append(node('span','',t('Обновлено ','Updated ')+date(state.updated)));
 const slot=$('#profileSlot');
 slot.hidden=!(state.profiles?.length>1);
 slot.disabled=busy;slot.setAttribute('aria-label',t('Сохранённый профиль','Saved profile'));
 slot.replaceChildren(...(state.profiles||[]).map(k=>new Option(k,k,false,k===state.profile)));
 const messages={
  retry:t('Повторно проверяем ответ… Попытка ','Checking the response again… Attempt ')+retryCount,
  server:t('Сервер BLT Hub временно недоступен. Повтори синхронизацию.','BLT Hub is temporarily unavailable. Try syncing again.'),
  limited:t('Слишком много запросов. Подожди немного и повтори.','Too many requests. Wait a moment and try again.'),
  access:t('Сервер отклонил запрос. Попробуй войти снова.','The server rejected the request. Try signing in again.'),
  badReply:t('Ответ сервера получен не полностью. Повтори синхронизацию.','Incomplete server response. Try syncing again.'),
  unconfirmed:t('Получен ответ на другой запрос. Обнови данные героя.','Another request was answered. Refresh the hero data.'),
  saved:'',readFailed:t('Не удалось загрузить данные с сайта. Вход сохранён.','Profile unavailable. You are still signed in.'),
  offline:!state.data?t('Ждём подключения кампании. Герой загрузится автоматически.','Waiting for the campaign. Your hero will load automatically.'):t('Игра сейчас не на связи. Обновить данные можно, когда загружена кампания и включён BLT Hub.','Game offline. Sync is available when a campaign is running with BLT Hub enabled.'),
  ready:state.data?'':t('Кампания подключена. Нажми «Синхронизировать», чтобы загрузить героя.','Campaign connected. Click Sync to load your hero.'),
  done:t('Показаны данные последней синхронизации.','Showing the last synced data.'),
  loading:t('Загружаем данные кабинета…','Loading your profile…'),
  sending:t('Отправляем запрос…','Sending request…'),
  invalid:t('Игра прислала данные в неизвестном формате. Обнови страницу.','Unsupported game data. Reload the page.'),
  missing:t('В этой кампании не найден действующий герой с твоим логином Twitch.','No active hero matches your Twitch login in this campaign.'),
  conflict:t('Ведущему нужно проверить привязку Twitch в разделе «Зрители».','The streamer needs to check conflicting hero ownership.'),
  failed:t('Игра не смогла собрать данные героя.','The game could not collect the hero data.'),
  timeout:t('Не удалось получить подтверждение вовремя. Проверь результат кнопкой «Повторить загрузку».','Confirmation timed out. Use Retry loading to check the result.'),
  network:t('Нет связи с кабинетом. Попробуй ещё раз.','Cannot reach the hub. Please try again.'),
  stale:t('Данные героя изменились. Синхронизируй его ещё раз.','Your hero changed. Please sync again.'),
  equipped:t('Игра подтвердила оформление героя.','The game confirmed your hero design.'),
  denied:t('Этот предмет недоступен. Обнови коллекцию.','This frame is unavailable. Sync your collection again.'),
  applied:lastPick===-1?t('Снова действуют настройки ведущего.','Streamer settings restored.'):
    t('Игра применила рамку «','Game confirmed the “')+skin(lastPick)+t('».','” frame.'),
  cooldown:t('Недавно уже был запрос. Дождись конца отсчёта.','A request was just made. Wait for the countdown to finish.'),
  changed:t('Кампания сменилась. Синхронизируй героя ещё раз.','The campaign changed. Please sync again.'),
  waiting:t('Ждём ответ из игры…','Waiting for the game…'),
  archive:t('Показана последняя сохранённая копия.','Showing the last saved snapshot.'),
  old:t('На экране сохранённые данные другой кампании. Кнопка обновит активную.','Viewing another campaign. Sync updates the active campaign.'),
  success:t('Данные получены из игры.','Updated from the game.')
 };
 const notice=error||(busy?phase:reading&&!state.data?'loading':state.status);
 const notes=[messages[notice]??messages.failed];
 if(state.data&&notice==='success'){
   notes[0]=t('Синхронизация завершена','Sync complete')+' · '+state.data.hero+' · '+state.profile+' · '+date(state.updated);
 }
 if(state.data&&!busy&&!['saved','archive'].includes(notice)){
   if(current&&!state.sameWorld)notes.push(messages.old);
   else if(!current||error||['missing','conflict','failed','timeout','stale','denied','changed'].includes(notice))notes.push(messages.archive);
 }
 if(state.data&&state.online&&state.sameWorld&&state.ownerVerified===false&&!busy&&!error&&notice!=='conflict'){
   notes.push(t('Сохранённый профиль доступен. Для изменений ведущему нужно подтвердить Twitch-аккаунт в разделе «Зрители».','Saved profile available. The streamer must link your Twitch account in Viewers before changes.'));
 }
 const noticeBox=$('#notice');
 noticeBox.dataset.kind=busy?'busy':['success','applied','equipped'].includes(notice)?'ok':['ready','done','saved','archive','loading'].includes(notice)?'info':'warning';
 noticeBox.textContent=notes.filter(Boolean).join(' ');
 updateButton();if(render&&(state.data||!reading&&!readError))view();
}
function routeValue(key,value){
 const url=new URL(location);if(!['cabinet','retinue'].includes(url.searchParams.get('page')))return;
 if(value!=null)url.searchParams.set(key,String(value));else url.searchParams.delete(key);
 if(url.href!==location.href)history.replaceState(null,'',url);
}
function initialTab(key,fallback,max=3){
 const v=new URL(location).searchParams.get(key);
 return /^[0-9]$/.test(v||'')&&Number(v)<=max?Number(v):fallback;
}
let readToken=0,reading=false,readError=false,requestedSlot='';
let discoveryTimer;
function awaitHost(){
 clearTimeout(discoveryTimer);
 // No private record yet. Check for the campaign coming online while the
 // dashboard is visible. A roster update can also trigger refreshView().
 if(user&&!state.data&&!state.online){
   discoveryTimer=setTimeout(()=>{
     if(!document.hidden&&!busy&&!reading)refreshView();
     else awaitHost();
   },30000);
 }
}
function needsFirstSync(reply,slot){
 return reply.status==='ready'&&reply.online&&reply.active&&(!slot||slot===reply.active)&&
   (!reply.data||!reply.sameWorld||reply.loginChanged===true)&&!reply.cooldown;
}
async function readProfile(slot='',quiet=false){
 if(!user||busy||quiet&&reading)return;
 const token=++readToken,stamp=session;
 requestedSlot=slot;reading=true;readError=false;
 if(!quiet){
  error='';
  const saved=cachedPanel(slot);
  if(saved&&(!state.data||state.profile!==saved.profile)){state=saved;link='unknown';display();awaitHost()}
  else display(false);
 }
 try{
  const next=await sync('read',slot,undefined,true,10000);
  if(stamp!==session||token!==readToken||busy)return;
  reading=false;
  if(needsFirstSync(next,slot)){
   received(next);
   // Keep the last snapshot visible while a missing or renamed profile is refreshed.
   if(next.data){state=next;state.status='saved';display()}
   return load('sync');
  }
  if(quiet&&!error&&next.updated===state.updated&&next.active===state.active&&next.online===state.online&&next.canPick===state.canPick&&next.ownerVerified===state.ownerVerified&&next.sameWorld===state.sameWorld&&next.loginChanged===state.loginChanged&&next.status!=='pending'&&JSON.stringify(next.sharing)===JSON.stringify(state.sharing)){
   received(next);display(false);awaitHost();return
  }
  load('read',slot,next,true);
 }catch(e){
  if(stamp!==session||token!==readToken)return;
  reading=false;
  if(e.message==='expired')return onExpiry();
  if(!quiet||!state.data){
   readError=true;error='readFailed';state.canPick=false;link='unknown';display();awaitHost()
  }
 }
}
export function refreshView(){
 if(!user||busy||reading||document.hidden)return;
 clearTimeout(discoveryTimer);
 readProfile(state.profile||requestedSlot,!readError);
}
let onExpiry,channel;
async function load(op,chosen='',initial,once=false){
 if(busy||!user)return;
 ++readToken;reading=false;readError=false;
 const stamp=session,started=performance.now();
 let correlation;
 pickId=op==='pick'?chosen.id:null;
 const again=n=>{
   if(stamp!==session)return;
   phase='retry';retryCount=n;
   display(false);
 };
 busy=true;error='';phase=op==='read'?'loading':'sending';if(!initial)display(page<4);
 try{
   let result=initial??await sync(op,chosen,again,once);
   if(stamp!==session)return;
   received(result);
   const left=Number.isFinite(result.remaining)?Math.max(0,Math.min(55000,result.remaining)):55000;
   let deadline=Date.now()+left;
   if(result.status==='pending'){
     if(result.active)state.active=result.active;
     if(op==='read'&&result.data?.version===1)state=result;
     channel=watch(result.signal);phase='waiting';
     display(page<4||!$('#content .fittingRoom iframe'));
   }
   const requestId=result.signal;
   correlation=requestId||result.request;
   let fallbackDelay=1800,failures=0;
   while(result.status==='pending'){
     const remaining=Math.max(0,deadline-Date.now());
     if(!remaining||!channel)break;
     // A notification only accelerates the read. A dropped broadcast or
     // a disconnected subscription cannot suppress the result check.
     // A reconnect is not proof of completion. Back off after transport
     // failures even when a subscription keeps rejoining.
     const delay=failures?Math.min(4000,500*2**Math.min(3,failures-1)):fallbackDelay;
     if(failures&&remaining<=delay+250)break;
     const notified=failures?await new Promise(r=>setTimeout(()=>r(false),delay)):
       await channel.wait(Math.min(remaining,delay));
     if(!notified&&!failures)fallbackDelay=Math.min(8000,fallbackDelay*2);
     if(stamp!==session)return;
     const budget=deadline-Date.now();
     if(budget<=0)break;
     try{
       result=await sync('poll',requestId,again,true,Math.min(12000,budget));
       failures=0;
     }catch(e){
       if(stamp!==session)return;
       if(!temporary(e)||e.message==='limited')throw e;
       again(++failures);continue;
     }
     if(result.status==='pending'&&result.signal!==requestId){error='unconfirmed';return}
     if(stamp!==session)return;
     received(result);
     phase='waiting';
     if(result.status==='pending'){
       if(Number.isFinite(result.remaining))deadline=Math.min(deadline,Date.now()+result.remaining);
       if(Date.now()>=deadline)break;
       display(false);
     }
   }
   if(stamp!==session)return;
   if(result.status==='pending'){state.canPick=false;readError=true;error='timeout';return}
   if(result.status==='timeout')readError=true;
   if((op==='pick'||op==='equip')&&!result.profiles){
    state.canPick=false;
    if(result.status==='offline'){state.online=false;state.status='offline';received({online:false})}
    else error=['stale','denied'].includes(result.status)?result.status:'failed';
    return;
  }
   if(result.status==='stale'&&!result.profiles){error='unconfirmed';return}
   if(result.data&&result.data.version!==1){error='invalid';return}
   if(result.status==='done'&&!result.data){error='failed';return}
   state=result;
   if(op==='read'&&result.data&&phase!=='waiting'&&['offline','ready','done','changed'].includes(result.status))state.status='saved';
   rememberPanel(state);
   if(result.profile)routeValue('slot',result.profile);
   if((op==='pick'||op==='sync')&&result.status==='ready')state.status='changed';
   if(op==='pick'&&result.status==='done')state.status=result.data?.styles?.chosen===chosen.id&&result.profile===chosen.slot&&result.sameWorld?'applied':'stale';
   if(op==='equip'&&result.status==='done')state.status=result.data?.look===chosen.id&&result.profile===chosen.slot&&result.sameWorld?'equipped':'stale';
   if(op==='pick'&&state.status==='applied')lastPick=chosen.id;
   if((op==='sync'||phase==='waiting')&&op!=='pick'&&op!=='equip'&&result.status==='done'){
     state.status=result.sameWorld?'success':'changed';
   }
   cooldown=Date.now()+(result.cooldown||0)*1000;
   clearInterval(pulse);
   if(result.cooldown)pulse=setInterval(updateButton,500);
 }catch(e){
   if(stamp!==session)return;
   if(e.message==='expired')onExpiry();
   else{
     error=['badReply','server','limited','unconfirmed','invalid','access','timeout'].includes(e.message)?e.message:'network';
     if(error==='timeout'||error==='network')readError=true;
     state.canPick=false;
     link='unknown';
   }
 }finally{if(stamp===session){channel?.stop();channel=null;busy=false;pickId=null;display();tracePanel(op,correlation,error||state.status,started);awaitHost()}}
}
export function localize(value){lang=value;if(visitor)renderVisit();else display()}
export function connect(account,expired,openCalculator=false){
 calculator=openCalculator;
 fittingRequest?.abort();
 clearTimeout(discoveryTimer);renderedRoom=null;
 ++readToken;reading=false;readError=false;
 ++session;channel?.stop();channel=null;clearDraft();awardView=null;clearTimeout(seenTimer);link='unknown';pickId=null;lastPick=null;
 user=account;onExpiry=expired;state={};busy=false;page=initialTab('tab',3,5);collection=initialTab('group',0,6);cooldown=0;error='';
 clearInterval(pulse);
 document.body.classList.toggle('signed',!!user);
 root.hidden=!user;
 $('#content').replaceChildren();$('#notice').textContent='';$('#syncInfo').replaceChildren();
 if(!user)return;
 $('#refresh').onclick=()=>load('sync');
 $('#profileSlot').onchange=e=>readProfile(e.target.value);
 $('#retryRead').onclick=()=>readProfile(requestedSlot);
 readProfile(new URL(location).searchParams.get('slot')||'');
}
// A browser coming back online may have missed the last acknowledgement.
// Only read the result. Never replay a previous action on the user's behalf.
window.addEventListener('online',()=>{
 if(user&&!busy&&['network','server','badReply','unconfirmed','timeout','readFailed'].includes(error))readProfile(requestedSlot);
});
let visitor,visitToken=0;
export async function visit(login){
 const scope=new URLSearchParams(location.search).get('campaign');
 const token=++visitToken,key=login+(/^[a-f0-9]{32}$/.test(scope)?'~'+scope:'');
 if(!visitor?.hero){
  let cached;
  try{
   const v=JSON.parse(sessionStorage.getItem('blthub.visit15'));
   if(v?.key===key&&v.time>Date.now()-300000&&v.data?.hero)cached=v.data;
  }catch{}
  visitor=cached||{loading:true};renderVisit()
 }
 try{
  const next=await lookup(key);
  if(token!==visitToken||JSON.stringify(next)===JSON.stringify(visitor))return;
  visitor=next;
  try{sessionStorage.setItem('blthub.visit15',JSON.stringify({key,time:Date.now(),data:next}))}catch{}
 }catch{if(token!==visitToken||visitor?.hero)return;visitor={failed:true,loginKey:login}}
 renderVisit();
}
function renderVisit(){
 const section=$('#visitor'),d=visitor;
 section.hidden=false;
 const back=node('a','choose',t('На главную','Home'));back.href='/BLTHub/';
 const nav=withKids('div','syncLine',node('small','',d.login?'@'+d.login+' · '+d.profile+' · '+date(d.updated):'BLT Hub'),back);
 section.replaceChildren(nav);
 if(!d.hero){
  section.append(node('p','empty',d.loading?t('Загрузка…','Loading…'):d.failed?t('Не удалось загрузить профиль.','Could not load this profile.'):t('Персонаж пока не синхронизирован.','Character not synced yet.')));
  if(d.failed)section.append(button(t('Повторить загрузку','Retry loading'),()=>visit(d.loginKey),'choose'));
  return;
 }
 document.title=d.hero+' · @'+d.login+' · BLT Hub';
 const banner=withKids('section','hero',withKids('div','identity',node('small','',d.role+' · '+t('Уровень ','Level ')+d.level),node('h2','',d.hero),node('span','',d.title)));
 dress(banner,d.banner,d);
 const tabs=node('div','tabs'),main=node('section','pageBody');
 const sections=[
   [t('Персонаж','Character'),()=>{
     const [summary]=describe(d,false);
     const overview=node('div','statGrid overview');
     const best=baseKeys.slice(18).filter(k=>d.stats[k]>0).sort((a,b)=>d.stats[b]-d.stats[a]);
     const records=[
       [t('Боевой путь','Campaign'),['Summons','Attacks','TotalViewerKills']],
       [t('Турниры','Tournaments'),['TotalTournamentRoundWins','TotalTournamentRoundLosses','TotalTournamentFinalWins']],
       [t('Любимое оружие','Favorite weapons'),best.slice(0,3)]];
     for(const [title,keys] of records){
       const box=withKids('section','record',node('h3','',title));
       keys.forEach(k=>box.append(pair(t(...stats[k]),num(d.stats[k]??0))));
       if(!keys.length)box.append(node('p','note',t('Пока нет побед с оружием','No weapon kills yet')));
       overview.append(box);
     }
     return [summary,overview];
   }],
   [t('Статистика','Statistics'),()=>describe(d,false)],
   [t('Достижения','Achievements')+' · '+d.awards.length,()=>awards(d,true)],
   [t('Коллекция','Collection')+' · '+d.unlocked.length+' / '+(d.size||38),()=>[publicItems(d.unlocked,lang,d.size||38)]]
 ];
 const show=i=>{
   visitTab=i;
   const url=new URL(location);if(i)url.searchParams.set('tab',String(i));else url.searchParams.delete('tab');
   if(url.href!==location.href)history.replaceState(null,'',url);
   [...tabs.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
   main.replaceChildren(...sections[i][1]());
 };
 sections.forEach(([label],i)=>tabs.append(button(label,()=>show(i))));
 section.append(banner,tabs,main);show(visitTab);
}
let visitTab=initialTab('tab',0);
