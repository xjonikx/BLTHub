// Public, versioned class definitions and the private campaign snapshot meet only by class GUID.
const books=new Map();
const profiles={taom:'TAOM',native:'Native',rot:'ROT',swsc:'SW: SC',p2:'P2',p3:'P3'};
const words={
 Infantry:'Пехота|Infantry',Skirmisher:'Застрельщики|Skirmishers',HorseArcher:'Конные стрелки|Mounted archers',Ranged:'Стрелки|Ranged',Cavalry:'Кавалерия|Cavalry',
 OneHandedSword:'Одноручный меч|One-handed sword',TwoHandedSword:'Двуручный меч|Greatsword',TwoHandedGlaive:'Глефа|Glaive',OneHandedMace:'Булава|Mace',OneHandedAxe:'Одноручный топор|Axe',TwoHandedAxe:'Двуручный топор|Great axe',OneHandedLance:'Копьё|Lance',Bow:'Лук|Bow',Arrows:'Стрелы|Arrows',Crossbow:'Арбалет|Crossbow',Bolts:'Болты|Bolts',ThrowingJavelins:'Дротики|Javelins',Shield:'Щит|Shield',Stone:'Камни|Stones',None:'Пусто|Empty',
 Health:'Здоровье|Health',Leech:'Вампиризм|Life steal',HealLimit:'Предел лечения|Healing cap',Mount:'Маунт|Mount',Scale:'Размер|Size',MountSpeed:'Скорость маунта|Mount speed',MountChargeDamage:'Урон наезда|Charge damage',MountManeuver:'Манёвренность|Maneuverability',TopSpeedReachDuration:'Время разгона|Acceleration time',ArmorTorso:'Броня корпуса|Torso armor',MaxSpeedMultiplier:'Скорость бега|Run speed',ReloadSpeed:'Скорость перезарядки|Reload speed',SwingSpeedMultiplier:'Скорость удара|Swing speed',Athletics:'Атлетика|Athletics',AiShootFreq:'Частота стрельбы ИИ|AI shot frequency',AiWaitBeforeShootFactor:'Ожидание перед выстрелом|Aim delay',Melee:'Навыки ближнего боя|Melee skills',Throwing:'Метание|Throwing',Damage:'Наносимый урон|Damage dealt',Incoming:'Получаемый урон|Damage taken',Pierce:'Игнорирование брони|Armor bypass',LostArmor:'Потеря защиты|Armor loss',CutThrough:'Сквозной удар|Cut through',Unblockable:'Пробитие блока|Crush through',Stagger:'Ошеломление|Stagger',KnockBack:'Отбрасывание|Knockback',KnockDown:'Сбивание с ног|Knockdown',ShrugOff:'Сопротивление удару|Shrug off',Rear:'Поднять на дыбы|Rear',Dismount:'Выбивание из седла|Dismount',Radius:'Радиус|Radius',Center:'Урон в центре|Damage at center',Targets:'Максимум целей|Target cap',Reflect:'Отражение урона|Reflected damage',Reduce:'Отражённый урон вычитается|Reflected damage deducted',HitOnly:'Только при попадании|On hit only',NoMelee:'Кроме ближнего боя|Excludes melee',NoRanged:'Кроме дальнего боя|Excludes ranged',NoCharge:'Кроме наезда|Excludes charges',NoPlayer:'Кроме игрока|Excludes player',NoTroops:'Кроме солдат|Excludes troops',NoHeroes:'Кроме героев|Excludes heroes',NoViewers:'Кроме зрителей|Excludes viewers',Area:'Область|Area',Remove:'Отмена|Negate',Blunt:'Дробящий|Blunt',PierceType:'Колющий|Piercing',Cut:'Рубящий|Cut'
};
const titles={infantry:'Infantry',archer:'Archer',heavyarcher:'Heavy Archer',crossbow:'Crossbowman',heavycrossbow:'Heavy Crossbowman',cavalry:'Cavalry',camelry:'Camel Cavalry',horsearcher:'Horse Archer',camelarcher:'Camel Archer',skirmisher:'Skirmisher',berserker:'Berserker',looter:'Looter'};
const shapes={
 Sword:'M3 21l6-6m-5-2 7 7M7 13 17 3l5-1-1 5-10 10M2 19l3 3',
 Axe:'M4 22 18 2M8 4q6 1 11 7l2 5Q12 15 8 4Z',
 Lance:'M3 22 16 9m-2-1 8-6-5 9zM8 14l2 2',
 Glaive:'M3 22 14 11Q12 6 22 2q-1 6-8 9',
 Mace:'M4 21l11-11M11 7l6-5 5 5-5 6-6-6zM14 4l6 6',
 Bow:'M3 5q16-2 16 16L3 5Zm1 15L20 4m-5 0h5v5',
 Crossbow:'M4 5q9-1 15 15L8 16 4 5Zm-1 16L21 3m-6 0h6v6M4 17l3 3',
 Bolts:'M4 17 17 4m-6 0h6v6m-8 11L21 9m-5 0h5v5M3 14v4h4m1 0v4h4',
 Arrows:'M5 19 18 6m-6 1 9-4-4 9M9 15l-1 5-6 2 2-6 5-1',
 Javelins:'M3 18 18 3m-4 1 5-2-2 5M8 22l13-13m-4 1 5-2-2 5',
 Stone:'M2 15l4-7 6-1 5 4-1 8-7 2-7-6Zm11-8 3-4 5 1 1 6-5 1',
 Shield:'M12 2 3 6l1 8q1 5 8 8 7-3 8-8l1-8-9-4ZM12 3v18',
 None:'M6 12h12',Fire:'M9 22C1 18 5 10 8 8l2 4Q15 7 12 2c10 6 10 18 3 20l-3-7-3 7Z',
 Heart:'M12 21 3 12C-2 4 8 1 12 7c4-6 14-3 9 5Z',Star:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z'
};
function el(tag,cls,...kids){
 const e=document.createElement(tag);if(cls)e.className=cls;
 e.append(...kids.filter(k=>k!==undefined&&k!==null));return e;
}
function icon(weapon){
 const key=Object.keys(shapes).find(k=>weapon.endsWith(k))||'Star',ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 p.setAttribute('d',shapes[key]);svg.append(p);return svg;
}
function button(label,call,style='bkButton',selected){
 const b=el('button',style,label);b.type='button';b.onclick=call;
 if(selected!==undefined)b.setAttribute('aria-pressed',String(selected));return b;
}
function art(entry,full=false){
 const image=el('img','bkArt');image.alt='';image.decoding='async';
 const name=/^[a-z]{2,30}$/.test(entry.art)?entry.art:'vista';
 const local=typeof previewArt!=='undefined';
 if(local && !previewArt[name])return el('span','bkArt');
 image.src=local?previewArt[name]:'/BLTHub/assets/collection/'+(full?'':'small/')+name+'.webp';
 image.onerror=()=>image.remove();return image;
}
function tools(lang){
 const i=lang==='ru'?0:1;
 return {t:(ru,en)=>i?en:ru, label:key=>words[key]?.split('|')[i]||key,txt:pair=>i&&Object.hasOwn(titles,pair?.[1])?titles[pair[1]]:pair?.[i]||pair?.[1]||''};
}
function load(slot,revision){
 if(!Object.hasOwn(profiles,slot))return Promise.reject(new Error('profile'));
 const key=slot+':'+(revision||'public');
 if(!books.has(key)){
  const url='/BLTHub/assets/classes/'+slot+'.json'+(/^[0-9A-F]{16}$/.test(revision)?'?v='+revision:'');
  books.set(key,fetch(url,{credentials:'omit',cache:'no-cache'}).then(async response=>{
   if(!response.ok)throw Error('catalog');
   const b=await response.json();
   if(b.schema!=='blt-classes-v1'||b.profile!==slot||!Array.isArray(b.entries)||!b.entries.length||!Array.isArray(b.thresholds))throw Error('schema');
   return b;
  }).catch(e=>{books.delete(key);throw e}));
 }
 return books.get(key);
}
const roman=n=>['—','I','II','III','IV','V','VI'][n]||String(n);
function gear(tier,t){
 if(tier==null)return el('span','bkFaint',t('Нет комплекта','No loadout'));
 const bar=el('span','bkSteps');
 for(let i=0;i<6;i++)bar.append(el('i',i<tier?'filled':''));
 return el('span','bkGear',bar,tier+'/6');
}
function progress(row,book,t){
 const goal=book.thresholds[row.level],b=row.battles;
 const left=goal-b, noun=left%10===1 && left%100!==11?'битва':left%10>=2 && left%10<=4 && !(left%100>=12&&left%100<=14)?'битвы':'битв';
 const bar=el('progress','bkBar');bar.max=goal||book.thresholds.at(-1)||1;bar.value=b;
 return el('div','bkTrack',el('span','',t('Битвы','Battles'),el('b','',String(b)+(goal?' / '+goal:''))),bar,
  el('small','',goal?t('До ранга '+roman(row.level+1)+' · '+left+' '+noun,left+(left===1?' battle to rank ':' battles to rank ')+roman(row.level+1)):t('Высший ранг','Maximum rank')));
}
function stats(power,tr){
 const {t,label,txt}=tr;
 const card=el('div','bkPower',el('div','bkPowerName',icon(({AddHealthPower:'Heart',AbsorbHealthPower:'Heart',AddDamagePower:'Fire',TakeDamagePower:'Shield',ReflectDamagePower:'Shield'})[power.kind]||'Star'),el('strong','',txt(power.name)),
   power.seconds>0?el('small','',power.seconds+t(' с',' s')):null));
 const flags=[];
 for(const r of power.rows){
  if(r.unit==='flag'){flags.push(label(r.key));continue}
  let key=r.key==='Shield'?t('Разрушение щита','Shatter shield'):r.key==='Ranged'?t('Стрелковые навыки','Ranged skills'):label(r.key);
  if(r.target)key=label(r.target==='Pierce'?'PierceType':r.target)+' · '+key;
  const chance=['Shield','CutThrough','Stagger','KnockBack','KnockDown','Rear','Dismount','Unblockable','ShrugOff'].includes(r.key);
  if(chance)key+=t(' (шанс)',' (chance)');
  const delta=['Health','Incoming','Damage','Scale','Melee','Ranged','Athletics','Throwing','ArmorTorso','MaxSpeedMultiplier','MountChargeDamage','MountManeuver','MountSpeed','TopSpeedReachDuration','AiShootFreq','AiWaitBeforeShootFactor','ReloadSpeed','SwingSpeedMultiplier'].includes(r.key);
  const negative=delta && (['TopSpeedReachDuration','AiWaitBeforeShootFactor','Incoming'].includes(r.key)?r.amount>0:r.amount<0);
  card.append(el('div','bkRow',el('span','',key),el('b',negative?'bkLoss':'',(delta&&r.amount>0?'+':'')+Number(r.amount.toFixed(3))+(r.unit==='m'?t(' м',' m'):r.unit))));
 }
 if(flags.length)card.append(el('small','bkNote',flags.join(' · ')));
 return card;
}
function command(entry,tr){
 if(!entry.select)return null;
 const {t}=tr,code=el('code','',entry.select);
 const b=button(t('Скопировать','Copy'),async()=>{
  try{await navigator.clipboard.writeText(code.textContent);b.textContent=t('Скопировано ✓','Copied ✓')}
  catch{const range=document.createRange();range.selectNodeContents(code);getSelection()?.removeAllRanges();getSelection()?.addRange(range);b.textContent=t('Копировать вручную','Copy manually')}
 });
 return el('div','bkCommand',code,b);
}
function details(entry,book,tr,row,active=false,world=book.profile){
 const {t,txt,label}=tr;
 const root=el('div','bkDetails');
 const hero=el('div','bkHero',art(entry,true),el('div','bkBio',el('small','bkEyebrow',label(entry.formation)+(active?t('  ·  Активен','  ·  Active'):'')),el('h2','',txt(entry.name)),el('p','',txt(entry.description)),active?null:command(entry,tr)));
 root.append(hero);
 if(row){
  const summary=el('div','bkPersonal',progress(row,book,t),el('div','',t('Снаряжение','Equipment'),gear(row.tier,t)));
  for(const [key,name] of [['kills',t('Убийства','Kills')],['deaths',t('Смерти','Deaths')],['summons',t('Призывы','Summons')],['attacks',t('Атаки','Attacks')]])summary.append(el('div','',name,el('b','',row[key])));
  root.append(summary);
  if(row.tier!=null){
   const inv=el('details','bkInventory',el('summary','',t('Боевой комплект','Battle loadout')+' · '+row.tier+'/6'));
   const labels=t(['Оружие 1','Оружие 2','Оружие 3','Оружие 4','Знамя','Голова','Корпус','Обувь','Перчатки','Плечи','Маунт','Сбруя'],['Weapon 1','Weapon 2','Weapon 3','Weapon 4','Banner','Head','Body','Legs','Gloves','Shoulders','Mount','Harness']);
   const slots=[];
   for(const [slot,name] of Object.entries(row.items||{})){
    const cell=el('b','',name);
    const hidden=slot==='5'&&row.hiddenHelmet;
    inv.append(el('div','bkRow',el('span','',(labels[slot]||slot)+(hidden?t(' · скрыт',' · hidden'):'')),cell));
    if(row.visuals?.[slot])slots.push([cell,row.visuals[slot]]);
   }
   if(slots.length)import('./catalog.js?v=taom4').then(m=>m.equipIcons(inv,world,slots)).catch(()=>{});
   if(Object.values(row.items||{}).some(v=>v.endsWith(' ✦')))inv.append(el('small','',t('✦ Особый предмет','✦ Custom item')));
   root.append(inv);
  }
 }
 const slots=el('div','bkSlots');
 entry.slots.forEach((s,i)=>{
  const name=el('b','',label(s));
  if(s!=='None' && typeof previewArt==='undefined' && !['p2','p3'].includes(world)){
   const a=el('a','atlasLink',label(s));
   a.href='/BLTHub/?'+new URLSearchParams({page:'items',world,slot:s});
   name.replaceChildren(a);
  }
  slots.append(el('div',s==='None'?'bkFaint':'',icon(s),el('div','',el('small','',t('Слот ','Slot ')+(i+1)),name)));
 });
 root.append(el('h3','',t('Вооружение класса','Class weapons')),slots);
 const traits=[entry.horse?t('Верховое животное','Mount'):null,entry.camel?t('Верблюд','Camel'):null,entry.banner?t('Знамя','Banner'):null].filter(Boolean);
 if(traits.length)root.append(el('small','bkNote',traits.join('  ·  ')));
 const tabs=el('div','bkTabs'),body=el('div','bkRanks');
 const ranks=book.thresholds.map((_,i)=>i+1);
 if(!ranks.length||[...entry.passive,...entry.active].some(x=>!x.min))ranks.unshift(0);
 function draw(rank){
  tabs.replaceChildren();body.replaceChildren();body.classList.toggle('bkCompare',rank===-1);
  for(const n of ranks){
   const b=button(el('span','',el('b','',n?t('Ранг ','Rank ')+roman(n):t('Старт','Start')),el('small','',(book.thresholds[n-1]||0)+t(' битв',' battles')+(row&&row.level>=n?' ✓':''))),()=>draw(n),'bkButton',rank===n);
   tabs.append(b);
  }
  if(ranks.length>1)tabs.append(button(t('Сравнить ранги','Compare ranks'),()=>draw(-1),'bkButton',rank===-1));
  for(const n of rank===-1?ranks:[rank]){
   const col=el('section','bkColumn');
   if(rank===-1)col.append(el('h3','',roman(n)+' · '+(book.thresholds[n-1]||0)+t(' битв',' battles')));
   if(row&&row.level<n)col.append(el('small','bkNote',t('Ещё не открыт','Not yet unlocked')));
   for(const [type,heading] of [['active',t('Активные способности','Active abilities')],['passive',t('Пассивные способности','Passive abilities')]]){
    const hits=entry[type].filter(x=>x.min<=n&&x.max>=n);
    if(!hits.length)continue;
    col.append(el('h4','',heading),el('div','bkEffects '+type,...hits.map(p=>stats(p,tr))));
   }
   body.append(col);
  }
 }
 draw(row&&ranks.includes(row.level)?row.level:ranks[0]);
 root.append(el('h3','',t('Развитие класса','Class progression')),tabs,body);
 if(!book.tournaments)root.append(el('small','bkNote',t('В турнирах способности отключены.','Abilities are disabled in tournaments.')));
 return root;
}
function tile(entry,tr,choose,row,active,compact,max){
 const {t,txt,label}=tr;
 const face=el('span','bkFace',art(entry),el('span','bkSigil',icon(entry.slots[0])));
 const title=el('span','bkTitle',txt(entry.name));
 const b=button(face,choose,'bkTile'+(active?' bkActive':'')+(compact&&!row?' bkDim':''));
 b.append(title);
 if(compact){
  b.append(el('span','bkCaption',active?t('Активен','Active'):!row?t('Не освоен','Unplayed'):row.tier==null?t('История','History'):t('Комплект','Saved'),
   row?el('b',row.level===max?'bkGold':'',roman(row.level)+(row.level===max?' ◆':'')):null));
  if(row?.tier!=null)b.append(gear(row.tier,t));
 }else{
  b.append(el('span','bkCaption',label(entry.formation),el('span','bkIcons',...entry.slots.filter(s=>s!=='None').map(icon))));
 }
 return b;
}
export async function renderCatalog(host,lang,preview=null){
 const tr=tools(lang),{t,txt,label}=tr;
 const params=new URLSearchParams(location.search);
 const profile=preview?.profile||(Object.hasOwn(profiles,params.get('world'))?params.get('world'):'taom');
 const root=el('section','bkRoot');
 host.replaceChildren(root);root.textContent=t('Читаем каталог…','Loading classes…');
 try{
  const book=preview||await load(profile);
  let group='all';
  function overview(){
   const tabs=el('div','bkTabs'),grid=el('div','bkGrid');
   const filters=['all','Infantry','Ranged','Cavalry'];
   function filter(f){
    group=f;
    tabs.replaceChildren(...filters.map(k=>button(k==='all'?t('Все','All'):label(k),()=>filter(k),'bkButton',k===group)));
    const visible=book.entries.filter(e=>group==='all'||group===(e.horse||e.camel?'Cavalry':e.formation==='Ranged'?'Ranged':'Infantry'));
    grid.replaceChildren(...visible.map(entry=>tile(entry,tr,()=>show(entry))));
   }
   filter(group);
   if(!preview){
    const select=el('select','bkWorld');
    select.setAttribute('aria-label',t('Профиль','Profile'));
    for(const [key,name] of Object.entries(profiles)){

     const o=el('option','',name);o.value=key;o.selected=profile===key;select.append(o);
    }
    select.onchange=()=>{location.href='/BLTHub/?page=classes&world='+select.value};
    root.replaceChildren(el('div','bkControls',tabs,select),grid);
   }else root.replaceChildren(tabs,grid);
   root.append(el('small','bkNote',profiles[profile]+'  ·  '+book.entries.length+t(' классов',' classes')+'  ·  '+book.revision));
  }
  function show(entry){
   const back=button('←  '+t('Все классы','All classes'),()=>{
    if(!preview){const u=new URL(location.href);u.searchParams.delete('id');history.replaceState(null,'',u)}
    overview();root.querySelector('button')?.focus({preventScroll:true});root.scrollIntoView?.({block:'start'});
   });
   if(!preview){const u=new URL(location.href);u.searchParams.set('id',entry.id);history.replaceState(null,'',u)}
   root.replaceChildren(back,details(entry,book,tr));
   back.focus({preventScroll:true});root.scrollIntoView?.({block:'start'});
  }
  const picked=book.entries.find(e=>e.id===params.get('id'));
  if(picked)show(picked);else overview();
 }catch{
  root.replaceChildren(el('p','',t('Каталог пока недоступен.','Catalog unavailable.')),button(t('Повторить','Retry'),()=>renderCatalog(host,lang,preview)));
 }
}
export function mastery(snapshot,book){
 const byId=new Map(snapshot.entries.map(r=>[r.id,r]));
 const played=book.entries.map(d=>byId.get(d.id)).filter(Boolean);
 const max=book.thresholds.length;
 return {byId,played:played.length,completed:played.filter(r=>max>0&&r.level===max).length,ranks:played.reduce((n,r)=>n+r.level,0),max};
}
export function characterClasses(data,lang){
 const root=el('section','bkRoot bkCabinet'),tr=tools(lang),{t}=tr;
 const snapshot=data.classes;
 const title=el('h3','',t('Мастерство классов','Class mastery'));
 const note=el('p','bkNote',t('Загрузка…','Loading…'));
 root.append(title,note);
 if(!snapshot?.entries){
  note.textContent=t('Прогресс классов появится при следующем обновлении героя.','Class progress will appear after the next hero update.');
  return root;
 }
 load(snapshot.profile,snapshot.revision).then(book=>{
  if(book.revision!==snapshot.revision){
   note.textContent=t('Версии профиля и каталога различаются. Показаны последние данные игры.','Catalog revision differs. Showing the last game data.');
   for(const r of snapshot.entries){
    const def=book.entries.find(e=>e.id===r.id);
    root.append(el('div','bkRow',def?tr.txt(def.name):t('Архивный класс','Archived class'),el('b','',roman(r.level)+' · '+r.battles+t(' битв',' battles')+(r.tier==null?'':' · '+r.tier+'/6'))));
   }
   return;
  }
  const {byId,played,completed,ranks,max}=mastery(snapshot,book);
  const count=book.entries.length,score=(name,n,total)=>el('div','',el('small','',name),el('strong','',n+' / '+total));
  const summary=el('div','bkScores',score(t('Освоено','Played'),played,count),score(t('Высший ранг','Max rank'),completed,count),score(t('Ранги','Ranks'),ranks,count*max));
  const focus=el('div','bkFocus'),grid=el('div','bkGrid bkCompact');
  const current=book.entries.find(e=>e.id===data.classId);
  if(current&&byId.has(current.id)){
   const r=byId.get(current.id);
   focus.append(el('div','',el('small','bkEyebrow',t('Активный класс','Active class')),el('h3','',tr.txt(current.name)+' · '+roman(r.level))),progress(r,book,t),
    el('div','',el('small','',t('Снаряжение','Equipment')),gear(r.tier,t)));
  }
  const detail=el('div','bkSelected');
  function choose(entry,card){
   const close=()=>{detail.replaceChildren();card.focus();card.setAttribute('aria-expanded','false')};
   if(card.getAttribute('aria-expanded')==='true'){close();return}
   for(const other of grid.children)other.setAttribute('aria-expanded',String(card===other));
   const b=button('↑  '+t('К списку классов','Back to classes'),close);
   detail.replaceChildren(b,details(entry,book,tr,byId.get(entry.id),entry===current,snapshot.world||book.profile));
   b.focus({preventScroll:true});detail.scrollIntoView?.({block:'start'});
  }
  for(const entry of book.entries){
   const card=tile(entry,tr,()=>choose(entry,card),byId.get(entry.id),entry===current,true,max);
   card.setAttribute('aria-expanded','false');grid.append(card);
  }
  root.replaceChildren(title,summary,...(current?[focus]:[]),grid,detail);
 }).catch(()=>{
  note.replaceChildren(t('Не удалось загрузить описания классов. ','Class descriptions unavailable. '),
    button(t('Повторить','Retry'),()=>root.replaceWith(characterClasses(data,lang))));
 });
 return root;
}
