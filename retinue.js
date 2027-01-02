// TAOM chat commands. A draft never buys units or changes the live roster.
const roles=[
 ['пехота','Пехота','Infantry'],
 ['лучник','Лучники','Archers'],
 ['кавалерия','Конница','Cavalry'],
 ['арбалетчик','Арбалетчики','Crossbowmen'],
 ['застрельщик','Застрельщики','Skirmishers']
];
const valid=n=>Number.isInteger(n)&&n>=0&&n<2147483647;
const prefix=siege=>siege?'!свита осада':'!свита';
export function commands(counts,siege){
 return roles.flatMap(([role],i)=>valid(counts[i])&&counts[i]>0?
  [prefix(siege)+' '+counts[i]+' '+role]:[]);
}

export function squadPlanner(d,identity,{node,withKids,button,t,num}){
 function commandRow(text){
  const code=node('code','',text);
  const copy=button(t('Копировать','Copy'),async()=>{
   try{
    await navigator.clipboard.writeText(text);
    copy.textContent=t('Скопировано','Copied');
   }catch{
    copy.textContent=t('Выдели текст','Select text');
    const selection=window.getSelection?.();
    if(selection)selection.selectAllChildren(code);
   }
  });
  copy.setAttribute('aria-label',t('Копировать ','Copy ')+text);
  return withKids('div','squadCommand',code,copy);
 }
 if(supportedPlan(d))return campaignPlanner(d,JSON.stringify(identity),{node,withKids,button,t,num},commandRow);
 if(Object.hasOwn(d,'squadPlan'))return node('p','note',t('Обнови снимок героя для конструктора свиты.','Refresh the hero snapshot to use the retinue planner.'));
 const key='blt.retinue.v1.'+JSON.stringify(identity);
 const panel=node('details','record squadPlanner');
 const summary=node('summary','',t('Команды свиты · старый снимок','Retinue chat commands · old snapshot'));
 const field=button(t('Полевая','Field'),()=>{show(false);store()});
 const siege=button(t('Осадная','Siege'),()=>{show(true);store()});
 const tabs=withKids('div','squadModes',field,siege);
 const content=node('div','squadBody');
 const status=node('p','note');
 status.setAttribute('role','status');
 panel.append(summary,node('p','squadAlert',t(
  'В снимке нет цен и рангов. Синхронизируй героя для конструктора. Здесь каждая команда покупает бойцов отдельно, пока хватает золота и мест.',
  'No prices or ranks in this snapshot. Sync your hero for the planner. Each command here buys separately, subject to gold and capacity.')),tabs,content,status);
 let saved,local=true;
 try{saved=JSON.parse(localStorage.getItem(key))}catch{local=false}
 const plans=[0,1].map(s=>roles.map((_,i)=>{
  const value=saved?.plans?.[s]?.[i];
  return valid(value)?value:0;
 }));
 let selected=saved?.siege===true;
 panel.open=saved?.open===true;
 function store(){
  try{
   localStorage.setItem(key,JSON.stringify({plans,siege:selected,open:panel.open}));
   local=true;
  }catch{local=false}
  announce();
 }
 function announce(){
  status.textContent=local?
   t('Черновик хранится на этом устройстве. Игра проверит цену, золото и свободные места при найме.',
     'Draft saved on this device. The game checks the price, gold and available slots when you recruit.'):
   t('Хранилище недоступно. Черновик действует до обновления страницы.',
     'Storage unavailable. This draft lasts until the page reloads.');
 }
 panel.ontoggle=store;
 function show(isSiege){
  selected=isSiege;
  field.setAttribute('aria-pressed',String(!selected));
  siege.setAttribute('aria-pressed',String(selected));
  const counts=plans[Number(selected)];
  const current=selected?d.reserve:d.retinue;
  const mode=d.siegeEnabled?t('В осады идёт отдельная свита.','The dedicated squad serves in sieges.'):
   t('В осады идёт полевая свита пешком.','The field squad fights on foot in sieges.');
  const roster=node('p','note',t('Сейчас в составе — ','Current size — ')+num(current)+' · '+mode);
  const list=node('div','squadRoles');
  const output=node('div','squadCommands');
  const total=node('strong','');
  const reset=button(t('Сбросить черновик','Reset draft'),()=>{
   counts.fill(0);show(selected);store();
  });
  const header=withKids('div','squadTotal',total,reset);
  function render(){
   const rows=commands(counts,selected);
   total.textContent=t('К найму — ','To recruit — ')+num(counts.reduce((a,b)=>a+b,0));
   reset.disabled=rows.length===0;
   output.replaceChildren();
   if(!rows.length)return;
   output.append(node('p','note',t('Отправляй команды в чат по одной. Если не хватит золота или мест, игра наймёт только часть бойцов.',
    'Send commands one at a time. If gold or slots run out, only some fighters will be hired.')));
   if(selected&&!d.siegeEnabled)output.append(node('p','note',t(
    'После успешного найма в осады пойдёт отдельная свита.',
    'Recruiting siege troops successfully switches sieges to the dedicated squad.')));
   for(const text of rows)output.append(commandRow(text));
  }
  roles.forEach(([,ru,en],i)=>{
   const name=t(ru,en);
   const input=node('input','');
   input.type='number';input.inputMode='numeric';input.min='0';input.max='2147483646';input.step='1';
   input.setAttribute('aria-label',name);
   const less=button('−',()=>change(counts[i]-1));
   const more=button('+',()=>change(counts[i]+1));
   less.setAttribute('aria-label',t('Уменьшить','Decrease')+' · '+name);
   more.setAttribute('aria-label',t('Увеличить','Increase')+' · '+name);
   function paint(){
    input.value=String(counts[i]);less.disabled=!counts[i];more.disabled=!valid(counts[i]+1);
   }
   function change(n){
    counts[i]=valid(n)?n:0;paint();render();store();
   }
   input.oninput=()=>{
    const n=Number(input.value);
    counts[i]=valid(n)?n:0;less.disabled=!counts[i];more.disabled=!valid(counts[i]+1);
    render();store();
   };
   input.onblur=paint;
   paint();
   list.append(withKids('div','squadRole',node('span','',name),withKids('div','squadCount',less,input,more)));
  });
  const tools=withKids('details','squadTools',node('summary','',t('Проверить и улучшить состав','Check and upgrade')));
  tools.append(node('p','note',t('Состав и цены вне боя','Roster and prices outside battle')),
   commandRow(selected?'!свита осада':'!свита инфо'),commandRow('!свита'));
  tools.append(node('p','note',t('Улучшить одного бойца за золото','Upgrade one fighter for gold')),commandRow(prefix(selected)+' улучшить 1'));
  if(selected&&(d.siegeEnabled||current>0))tools.append(node('p','note',d.siegeEnabled?
   t('Использовать в осадах полевую свиту, сохранив осадную','Use the field squad in sieges and keep the siege roster'):
   t('Использовать отдельную осадную свиту','Use the dedicated siege squad')),
   commandRow(prefix(true)+(d.siegeEnabled?' общая':' отдельно')));
  content.replaceChildren(roster,header,list,output,tools);
  render();announce();
 }
 show(selected);
 return panel;
}

// The game supplies the actual routes and costs for the current campaign.
// A role target is a minimum. A promotion is tied to an ordered snapshot.
const roleKeys=['infantry','archer','cavalry','crossbow','skirmisher'];
const money=x=>Number.isInteger(x)&&x>=0&&x<=2147483647;
function supportedPlan(d){
 const p=d.squadPlan;
 if(!p||![1,2,3].includes(p.version)||typeof p.command!=='string'||!/^[^\s!]+$/u.test(p.command)||typeof p.revision!=='string'||!/^[a-f0-9]{32}$/.test(p.revision)
  ||![p.units,p.slots,p.offers,p.limits,p.routes].every(Array.isArray)
  ||p.limits.length!==2||!p.limits.every(money)||p.offers.length!==roles.length
  ||p.slots.length!==d.retinue+d.reserve||!money(d.gold))return false;
 const route=i=>valid(i)&&i<p.routes.length;
 return p.units.every(u=>u&&typeof u.name==='string'&&Number.isInteger(u.rank)&&typeof u.role==='string')
  &&p.routes.every(path=>Array.isArray(path)&&path.length&&path.every((step,i)=>{
   if(!Array.isArray(step)||!valid(step[0])||step[0]>=p.units.length||!money(step[1])||(!i&&step[1]!==0))return false;
   if(p.version===1)return step.length===2;
   const [unit,cost,parent,depth]=step;
   if(step.length!==4)return false;
   if(!i)return parent===-1&&depth===0;
   if(!valid(parent)||parent>=i)return false;
   const [previous,paid,,level]=path[parent];
   return depth===level+1&&cost>=paid&&p.units[previous].role===p.units[unit].role&&p.units[previous].rank<=p.units[unit].rank;
  }))
  &&p.slots.every(i=>i===-1||route(i))
  &&p.offers.every((o,i)=>o===null||(o&&route(o.path)&&money(o.cost)&&p.units[p.routes[o.path][0][0]].role===roleKeys[i]));
}

function rosterModel(d,saved){
 const p=d.squadPlan;
 // v1 snapshots stored a chain of incremental prices. Read them without changing the saved snapshot.
 const routes=p.version>=2?p.routes:p.routes.map(path=>{
  let cost=0;
  return path.map(([unit,delta],index)=>[unit,cost+=delta,index-1,index]);
 });
 const owned=[d.retinue,d.reserve];
 const current=owned.map(()=>roles.map(()=>0));
 p.slots.forEach((route,slot)=>{
  if(route<0)return;
  const role=roleKeys.indexOf(p.units[p.routes[route][0][0]].role);
  if(role>=0)current[Number(slot>=d.retinue)][role]++;
 });
 const targets=current.map((row,g)=>row.map((n,i)=>{
  const desired=saved?.targets?.[g]?.[i];
  return valid(desired)&&desired<=n+999?desired:0;
 }));
 const changed=saved?.revision!==p.revision;
 const steps=p.slots.map((route,i)=>{
  const n=saved?.steps?.[i];
  return !changed&&valid(n)&&n<p.routes[route]?.length?n:0;
 });
 const batches=targets.flatMap((row,g)=>row.map((n,i)=>{
  const depth=saved?.batches?.[g*roles.length+i];
  const route=p.offers[i]?.path;
  return !changed&&n>current[g][i]&&valid(depth)&&depth<p.routes[route]?.length?depth:0;
 }));
 const mode={separate:!changed&&p.version>=3&&typeof saved?.separate==='boolean'?saved.separate:null};
 const splits=batches.map((_,b)=>{
  const choices=saved?.splits?.[b],i=b%roles.length,g=Math.floor(b/roles.length);
  const path=routes[p.offers[i]?.path];
  return !changed&&p.version>=3&&Array.isArray(choices)&&choices.length===targets[g][i]-current[g][i]
   &&choices.every(n=>valid(n)&&n<path?.length)?choices.slice():null;
 });
 function quote(){
  const additions=targets.map((row,g)=>row.map((target,i)=>Math.max(0,target-current[g][i])));
  const sizes=additions.map(row=>row.reduce((a,b)=>a+b,0));
  let hire=0,upgrade=0,promotions=0,unavailable=false,full=false;
  additions.forEach((row,g)=>{
   if(sizes[g]>Math.max(0,p.limits[g]-owned[g]))full=true;
   row.forEach((n,i)=>{
    if(!n)return;
    const offer=p.offers[i];
    if(!offer||n>999)unavailable=true;
    else hire+=n*offer.cost;
   });
  });
  const selected=[];
  steps.forEach((n,slot)=>{
   if(!n)return;
   selected.push(slot+':'+n);
   const target=routes[p.slots[slot]][n];
   upgrade+=target[1];
   promotions+=target[3];
  });
  batches.forEach((choice,batch)=>{
   const i=batch%roles.length,n=additions[Math.floor(batch/roles.length)][i];
   if(!n||!p.offers[i])return;
   const path=routes[p.offers[i].path],group=splits[batch]??[choice];
   const mixed=group.some(x=>x!==group[0]);
   if(mixed||group[0])selected.push('n'+batch+':'+(mixed?group.join('.'):group[0]));
   for(const node of group){
    const count=splits[batch]?1:n;
    upgrade+=count*path[node][1];
    promotions+=count*path[node][3];
   }
  });
  const automatic=d.siegeEnabled||sizes[1]>0;
  const separate=mode.separate??automatic;
  if(separate!==automatic)selected.push(separate?'s1':'s0');
  const total=hire+upgrade;
  const args=['!'+p.command,'план',p.revision,total,...additions.map(row=>row.join(','))];
  if(selected.length)args.push(selected.join(','));
  const line=args.join(' ');
  const error=unavailable?'offer':full?'slots':separate&&!d.siegeEnabled&&!sizes[1]&&!owned[1]?'siege':!money(total)||total>d.gold?'gold':
   !selected.length&&!sizes.some(Boolean)?'empty':line.length>450?'length':null;
  return {sizes,hire,upgrade,total,separate,selected:promotions,error,line:error?'':line};
 }
 return {routes,owned,current,targets,steps,batches,splits,mode,quote,cleared:changed&&
  ([saved?.steps,saved?.batches].some(row=>Array.isArray(row)&&row.some(n=>n>0))||
   (Array.isArray(saved?.splits)&&saved.splits.some(row=>Array.isArray(row)&&row.length)))};
}

function campaignPlanner(d,key,{node,withKids,button,t,num},commandRow){
 const p=d.squadPlan;
 const gold=n=>num(n)+' '+t('зол.','gold');
 const panel=node('details','record squadPlanner squadLive');
 const storageKey='blt.retinue.v2.'+key;
 let saved,local=true;
 try{saved=JSON.parse(localStorage.getItem(storageKey))}catch{local=false}
 const {routes,owned,current,targets,steps,batches,splits,mode,quote,cleared}=rosterModel(d,saved);
 let reviewRanks=cleared||saved?.reviewRanks===true;
 let review=saved?.revision===p.revision&&typeof saved?.review==='string'?saved.review:'';
 let g=saved?.siege===true?1:0;
 panel.open=saved?.open===true;
 const status=node('p','note');
 const tabLabels=[t('Полевая','Field'),t('Осадная','Siege')];
 const tabs=tabLabels.map((label,i)=>button(label,()=>{g=i;show();save()}));
 const body=node('div','squadBody');
 const bill=node('div','squadBill');
 bill.setAttribute('aria-live','polite');
 const actions=node('div','squadActions');
 const reset=button(t('Сбросить оба плана','Reset both plans'),()=>{
  targets.forEach(row=>row.fill(0));
  steps.fill(0);batches.fill(0);splits.fill(null);mode.separate=null;reviewRanks=false;review='';show();save();
 });
 panel.append(node('summary','',t('Конструктор свиты','Retinue planner')+' · '+t('Поле','Field')+' '+owned[0]+'/'+p.limits[0]+' · '+t('Осада','Siege')+' '+owned[1]+'/'+p.limits[1]));
 if(Array.isArray(p.saved)&&p.saved.length===2&&p.saved.every(row=>Array.isArray(row)&&row.length===roles.length&&row.every(valid))){
  const restore=button(t('Взять последний состав из игры','Use last applied roster'),()=>{
   reviewRanks=false;steps.fill(0);batches.fill(0);splits.fill(null);
   mode.separate=typeof p.savedSeparate==='boolean'?p.savedSeparate:null;
   const unmatched=[];
   p.saved.forEach((row,group)=>row.forEach((goal,i)=>{
    targets[group][i]=goal;
    if(goal<=current[group][i])return;
    const level=p.savedSteps?.[group]?.[i],route=p.offers[i]?.path;
    const missing=p.refill?.[group]?.[i],b=group*roles.length+i;
    if(Array.isArray(missing)&&missing.length===goal-current[group][i]&&missing.every(n=>valid(n)&&n<routes[route]?.length)){
     batches[b]=missing[0];
     if(missing.some(n=>n!==missing[0]))splits[b]=missing.slice();
    }else if(valid(level)&&level<routes[route]?.length)batches[b]=level;
    else{
     targets[group][i]=0;
     unmatched.push(tabLabels[group]+' · '+t(roles[i][1],roles[i][2])+' ×'+(goal-current[group][i]));
    }
   }));
   review=unmatched.length?t('Подбери пополнение вручную для следующих групп — ','Choose replacements manually for ')+unmatched.join(', '):'';
   show();save();
  });
  panel.append(restore,node('p','note',t('Заполнит план после потерь. Недоступные типы и изменённый состав требуют ручного выбора. Лишних бойцов никто не уволит.',
   'Plan replacements after losses. Unavailable types or changed rosters require manual selection. No troops will be dismissed.')));
 }
 panel.append(withKids('div','squadModes',...tabs),body,bill,actions,reset,status);
 function note(){
  status.textContent=local?t('Цели хранятся на этом устройстве. После потерь обнови данные и скопируй новую команду.',
   'Targets are saved on this device. After losses, use a fresh command from the updated plan.'):
   t('Хранилище недоступно. Изменения действуют до обновления страницы.','Storage unavailable. Changes last until the page reloads.');
 }
 function save(){
  try{
   localStorage.setItem(storageKey,JSON.stringify({revision:p.revision,open:panel.open,siege:!!g,targets,steps,batches,splits,separate:mode.separate,reviewRanks,review}));
   local=true;
  }catch{local=false}
  note();
 }
 panel.ontoggle=save;
 const roleName=k=>{const role=roles[roleKeys.indexOf(k)];return role?t(role[1],role[2]):t('Боец','Fighter')};
 const rank=u=>'T'+u.rank+(u.elite?' ★':'');
 function pathFor(id,slot,batch){
  const path=routes[id];
  const fork=path.some((step,i)=>step[2]!==i-1);
  const track=node('div',fork?'squadTree':'squadPath');
  const isNew=batch!=null;
  const values=isNew?batches:steps;
  const pos=isNew?batch:slot;
  const choices=[];
  const children=[];
  function highlight(){
   const ancestors=new Set();
   for(let n=values[pos];n>=0;n=path[n][2])ancestors.add(n);
   choices.forEach((card,i)=>{
    card.setAttribute('aria-pressed',String(i===values[pos]));
    card.setAttribute('data-route',String(ancestors.has(i)));
   });
  }
  path.forEach(([unit,cost,parent,depth],index)=>{
   const troop=p.units[unit];
   const clickable=path.length>1;
   const card=clickable?button('',()=>{
    values[pos]=index;
    if(isNew)splits[batch]=null;
    highlight();save();renderBill();
   },'squadStep'):node('div','squadStep');
   const fee=isNew?gold(p.offers[batch%roles.length].cost+cost):index?gold(cost):t('Сейчас','Current');
   card.append(node('small','',t('Шаг ','Step ')+depth+' · '+rank(troop)),node('span','',troop.name),node('b','',fee));
   if(clickable){
    choices.push(card);
    if(isNew)controls.push(()=>{card.disabled=targets[g][batch%roles.length]<=current[g][batch%roles.length]});
   }
   if(!fork){track.append(card);return}
   const group=node('div','squadChildren');
   children.push(group);
   (parent===-1?track:children[parent]).append(withKids('div','squadBranch',card,group));
  });
  highlight();
  return track;
 }
 const hints={
  siege:t('Для отдельной осадной свиты добавь хотя бы одного бойца.','Add at least one fighter to enable a dedicated siege squad.'),
  empty:t('Добавь бойцов или выбери улучшение.','Add troops or choose an upgrade.'),
  slots:t('План превышает лимит. Уменьши количество бойцов.','Plan exceeds capacity. Reduce recruitment.'),
  gold:t('Для всего плана не хватает золота.','Not enough gold for the entire plan.'),
  offer:t('В плане есть недоступная роль или слишком большое количество. Уменьши цель.','A role is unavailable or the count is too high. Reduce the target.'),
  length:t('План длиннее сообщения Twitch. Выбери меньше улучшений.','Plan exceeds chat length. Select fewer upgrades.')
 };
 let controls=[];
 function summaryOfChanges(q){
  const rows=[];
  for(let group=0;group<2;group++){
   const additions=new Map(),upgrades=new Map();
   const add=(map,unit,n)=>map.set(unit,(map.get(unit)||0)+n);
   targets[group].forEach((total,i)=>{
    const n=total-current[group][i],b=group*roles.length+i;
    if(n<=0||!p.offers[i])return;
    const path=routes[p.offers[i].path];
    if(splits[b])splits[b].forEach(index=>add(additions,path[index][0],1));
    else add(additions,path[batches[b]][0],n);
   });
   steps.forEach((index,slot)=>{
    if(index&&Number(slot>=d.retinue)===group)add(upgrades,routes[p.slots[slot]][index][0],1);
   });
   for(const [kind,map] of [[t('Найм','Hire'),additions],[t('Повышение','Upgrade'),upgrades]]){
    for(const [index,n] of map){
     const u=p.units[index];
     rows.push(node('li','',tabLabels[group]+' · '+kind+' · '+n+' × '+rank(u)+' '+u.name));
    }
   }
  }
  if(q.separate!==d.siegeEnabled)rows.push(node('li','',q.separate?t('Осада · отдельная свита','Siege · dedicated squad'):t('Осада · полевая пешком','Siege · field squad on foot')));
  return withKids('div','squadReview',node('b','',t('Изменения в игре','Changes in game')),withKids('ul','',...rows));
 }
 function renderBill(){
  const q=quote();
  const taken=q.sizes[g]+owned[g];
  tabs.forEach((tab,i)=>{
   tab.setAttribute('aria-pressed',String(i===g));
   tab.textContent=tabLabels[i]+' · '+owned[i]+'/'+p.limits[i]+(q.sizes[i]?' +'+q.sizes[i]:'');
  });
  for(const control of controls)control(taken,q);
  bill.replaceChildren(node('strong','',t('Оба состава','Both squads')),
   node('span','',t('Найм','Recruitment')+' · '+num(q.sizes[0]+q.sizes[1])+' / '+(q.error==='offer'?'—':gold(q.hire))),
   node('span','',t('Улучшения','Upgrades')+' · '+num(q.selected)+' / '+gold(q.upgrade)));
  if(q.error!=='offer'){
   bill.append(node('b','',t('Итого','Total')+' · '+gold(q.total)),
    node('span','',(q.total>d.gold?t('Не хватает','Short by'):t('Останется','Remaining'))+' · '+gold(Math.abs(d.gold-q.total))));
  }
  actions.replaceChildren();
  if(reviewRanks&&!q.error){
   actions.append(node('p','squadAlert',t(
    'Состав или цены изменились. Количество сохранилось, прежние ступени сброшены. Проверь ранги в обеих группах.',
    'Your roster or prices changed. Counts were kept but previous upgrade steps were cleared. Review both squads.')),
    button(t('Ранги проверены','Ranks reviewed'),()=>{reviewRanks=false;save();renderBill()}));
   return;
  }
  if(q.error){
   actions.append(node('p',q.error==='empty'?'note':'squadAlert',hints[q.error]));
   if(q.error==='empty'&&p.version>=3&&owned.some(Boolean)){
    const remember=button(t('Сохранить текущие составы для пополнения','Save current rosters for replenishment'),()=>{
     actions.replaceChildren(node('p','note',t('Команда заменит сохранённый план текущими составами. Бесплатно.','Replace the saved target with the current rosters for free.')),
      commandRow('!'+p.command+' план '+p.revision+' 0 0,0,0,0,0 0,0,0,0,0 save'));
    });
    actions.append(remember);
   }
  }
  else{
   actions.append(summaryOfChanges(q));
   if(review)actions.append(node('p','squadAlert',review));
   if(q.sizes[1]||q.separate!==d.siegeEnabled)actions.append(node('p','note',q.separate?
    t('В осады пойдёт отдельная свита.','The dedicated siege squad will deploy.'):
    t('В осады пойдёт полевая свита пешком. Осадный состав сохранится.','The field squad will deploy on foot. The siege roster stays intact.')));
   actions.append(commandRow(q.line),node('p','note',t(
    'Одна команда в чат для обоих составов. Игра проверит цену и места. Никто не будет уволен.',
    'Send once in chat for both squads. The game checks prices and slots. No troops will be dismissed.')));
  }
 }
 function show(){
  controls=[];
  const capacity=node('p','note');
  controls.push((taken,q)=>{
   capacity.textContent=t('Свободно после найма','Free after hiring')+' · '+Math.max(0,p.limits[g]-taken)+' / '+p.limits[g]+' · '+
    (q.separate?t('В осадах отдельный состав','Dedicated siege squad'):t('В осадах полевая свита пешком','Field squad on foot in sieges'));
  });
  const selected=node('div','squadMembers');
  const first=g?d.retinue:0;
  for(let i=0;i<owned[g];i++){
   const slot=first+i,id=p.slots[slot];
   if(id<0){
    selected.append(node('p','note','#'+(i+1)+' · '+t('Нет данных о бойце','Troop unavailable')));
    continue;
   }
   const path=p.routes[id],troop=p.units[path[0][0]];
   const row=node('details','squadMember');
   const title=node('summary','');
   controls.push(()=>{
    const target=p.units[path[steps[slot]][0]];
    title.textContent='#'+(i+1)+' · '+rank(troop)+' '+troop.name+' · '+roleName(troop.role)+
     (steps[slot]?' → '+rank(target)+' '+target.name:'');
   });
   row.open=steps[slot]>0;
   row.append(title,pathFor(id,slot));
   if(path.length===1)row.append(node('p','note',t('Доступных улучшений нет.','No upgrades available.')));
   selected.append(row);
  }
  const recruits=node('div','squadRoles');
  roles.forEach(([,ru,en],i)=>{
   const name=t(ru,en),offer=p.offers[i],have=current[g][i],batch=g*roles.length+i;
   const tile=node('div','squadOffer');
   const label=node('b','',name);
   const count=node('output','');
   const change=by=>{
    const next=Math.max(have,targets[g][i])+by;
    targets[g][i]=next>have?next:0;
    if(splits[batch]){
     if(by>0)splits[batch].push(batches[batch]);
     else splits[batch].pop();
     if(splits[batch].length<2){
      batches[batch]=splits[batch][0]??0;splits[batch]=null;
      show();save();return;
     }
    }
    if(next<=have){
     batches[batch]=0;
     show();save();return;
    }
    renderBill();save();
   };
   const less=button('−',()=>change(-1)),more=button('+',()=>change(1));
   less.setAttribute('aria-label',t('Уменьшить','Decrease')+' · '+name);
   more.setAttribute('aria-label',t('Увеличить','Increase')+' · '+name);
   controls.push(taken=>{
    const goal=Math.max(targets[g][i],have);
    count.textContent=String(goal);
    less.disabled=goal===have;
    more.disabled=!offer||taken>=p.limits[g]||goal-have>=999;
   });
   tile.append(withKids('div','squadRole',label,withKids('div','squadCount',less,count,more)));
   if(offer){
    const line=node('summary','');
    const path=routes[offer.path];
    const shared=pathFor(offer.path,null,batch);
    const branch=withKids('details','squadPreview',line,shared);
    const individual=node('div','squadIndividual');
    const split=button('',()=>{
     if(splits[batch]){
      splits[batch]=null;
     }else splits[batch]=Array(targets[g][i]-have).fill(batches[batch]);
     renderBill();save();
    });
    if(p.version>=3&&path.length>1)branch.append(split,individual);
    let rendered=null;
    controls.push(()=>{
     const depth=batches[batch],troop=p.units[path[depth][0]];
     const price=offer.cost+path[depth][1];
     const choices=splits[batch];
     split.hidden=targets[g][i]-have<2;
     split.textContent=choices?t('Вернуть общую ветку','Use one branch'):t('Выбрать каждому отдельно','Choose per recruit');
     shared.hidden=!!choices;
     if(!choices){
      line.textContent=rank(troop)+' '+troop.name+' · '+gold(price);
      if(rendered!==null){individual.replaceChildren();rendered=null}
      return;
     }
     line.textContent=t('По отдельности','Individual picks')+' ×'+choices.length+' · '+
      gold(choices.reduce((sum,k)=>sum+offer.cost+path[k][1],0));
     if(rendered===choices.length)return;
     rendered=choices.length;
     individual.replaceChildren();
     choices.forEach((value,j)=>{
      const select=node('select','');
      select.setAttribute('aria-label',name+' · '+t('Новобранец ','Recruit ')+(j+1));
      path.forEach(([unit,cost],index)=>{
       const u=p.units[unit],option=node('option','',rank(u)+' '+u.name+' · '+gold(offer.cost+cost));
       option.value=String(index);select.append(option);
      });
      select.value=String(value);
      select.onchange=()=>{choices[j]=Number(select.value);renderBill();save()};
      individual.append(withKids('label','',node('small','','#'+(j+1)),select));
     });
    });
    tile.append(branch);
   }else tile.append(node('p','note',t('Найм недоступен','Recruitment unavailable')));
   recruits.append(tile);
  });
  body.replaceChildren(capacity);
  if(g&&p.version>=3){
   const choose=value=>{mode.separate=value;renderBill();save()};
   const field=button(t('Полевая пешком','Field on foot'),()=>choose(false));
   const siege=button(t('Отдельная свита','Dedicated squad'),()=>choose(true));
   controls.push((taken,q)=>{
    field.setAttribute('aria-pressed',String(!q.separate));
    siege.setAttribute('aria-pressed',String(q.separate));
    siege.disabled=!taken&&!d.siegeEnabled;
   });
   body.append(node('h3','',t('Кто участвует в осаде','Siege deployment')),withKids('div','squadModes',field,siege));
  }
  if(d.siegeEnabled&&!owned[1]){
   const warning=node('p','squadAlert',t(
   'Осадный состав пуст. В осаде свита не выйдет. Набери бойцов или верни полевую свиту через управление в чате.',
   'Your dedicated siege squad is empty. Recruit fighters or select the field squad in chat controls before a siege.'));
   controls.push((_,q)=>{warning.hidden=!!q.sizes[1]||!q.separate});
   body.append(warning);
  }
  if(review)body.append(node('p','note',review));
  if(owned[g])body.append(node('h3','',t('В строю','Current troops')),node('p','note',t(
   'Открой бойца и выбери цель в любой ветке своей роли. Цена включает весь путь от текущего ранга. ★ — элита.',
   'Open a troop and pick a target in any branch of its role. Prices cover the entire path. ★ indicates elite troops.')),selected);
  body.append(node('h3','',t('Желаемый состав','Target roster')),node('p','note',t(
   'Числа включают нанятых бойцов. После «+» нажми на название под ролью и выбери цель. Для нескольких новичков можно задать разные ветки. Цена за одного.',
   'Counts include current troops. After +, open the troop name below the role to choose a target. Multiple recruits can take different branches. Prices are per fighter.')),recruits);
  const tools=withKids('details','squadTools',node('summary','',t('Управление через чат','Chat controls')),
   commandRow('!'+p.command+(g?' осада':' инфо')),commandRow('!'+p.command+(g?' осада':'')+' улучшить 1'));
  if(g&&(d.siegeEnabled||owned[1]))tools.append(commandRow('!'+p.command+' осада '+(d.siegeEnabled?'общая':'отдельно')));
  body.append(tools);
  renderBill();note();
 }
 show();
 return panel;
}
