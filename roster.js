// Shared by the signed-in TAOM calculator and the local catalog viewer.
const kinds=['infantry','archer','cavalry','crossbow','skirmisher'];
const validIndex=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
const money=x=>Number.isInteger(x)&&x>=0&&x<=2147483647;
const idOrder=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const isSoldier=r=>r.role==='Soldier'||r.role==='Bandit';
export async function rosterBook(catalog,terms){
 const rows=catalog.rows.filter(isSoldier).sort(idOrder);
 const canonical=rows.map(r=>r.id+'|'+r.tier+'|'+(r.upgrades||[]).join(',')+'\n').join('');
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(canonical)));
 if(Array.from(hash.slice(0,16),n=>n.toString(16).padStart(2,'0')).join('')!==terms.hash)throw Error('catalog revision');
 const bits=atob(terms.flags);
 if(bits.length!==rows.length||![terms.hire,terms.prices].every(a=>a?.length===22&&a.every(v=>v===-1||money(v))))throw Error('terms');
 const units=rows.map((r,i)=>{
  const flags=bits.charCodeAt(i),elite=!!(flags&8),tier=r.tier;
  const k=tier+(elite?11:0);
  return {...r,i,elite,blocked:!!(flags&16),specialty:kinds[flags&7],
   type:r.role==='Bandit'?'bandit':flags&32?'militia':elite?'elite':'basic',
   price:validIndex(tier,11)?terms.hire[k]:-1,base:validIndex(tier,11)?terms.prices[k]:-1,parents:[],next:[]};
 });
 const byId=new Map(units.map(r=>[r.id,r]));
 if(byId.size!==units.length)throw Error('duplicate');
 for(const u of units)for(const id of u.upgrades||[]){
  const v=byId.get(id);
  if(!v||v===u||u.base<0||v.tier<u.tier||v.base<u.base)continue;
  u.next.push(v);v.parents.push(u);
 }
 return units;
}
function stepsFrom(unit){
 const seen=new Map([[unit,0]]);
 for(const [u,level] of seen)for(const child of u.next)if(!seen.has(child))seen.set(child,level+1);
 return seen;
}
function encode(p,order,total){
 const bytes=p.book.revision.match(/../g).map(x=>parseInt(x,16));
 function add(n){
  if(!money(n))throw Error('plan number');
  while(n>=128){bytes.push(128+n%128);n=Math.floor(n/128)}
  bytes.push(n);
 }
 add(total);add(order.mode);
 for(let g=0;g<2;g++){
  const changes=order.up[g].flatMap((v,i)=>v<0?[]:[[i,v]]);
  add(changes.length);
  for(const [i,v] of changes){add(i);add(v)}
  add(order.buy[g].length);
  order.buy[g].forEach(add);
 }
 const text=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 return '!'+p.command+' план 4_'+text;
}
export function rosterModel(d,units,saved){
 const p=d.squadPlan,b=p.book,live=!!b.revision;
 const sizes=[d.retinue,d.reserve];
 const known=i=>i===-1||validIndex(i,units.length);
 if(!sizes.every(money)||!Array.isArray(p.limits)||p.limits.length!==2||!p.limits.every(money)||
    b.version!==1||!Array.isArray(b.members)||b.members.length!==sizes[0]+sizes[1]||!b.members.every(known)||
    !Array.isArray(b.goals)||b.goals.length!==2||!b.goals.every(a=>a===null||Array.isArray(a)&&a.every(known))||
    live&&(!/^[a-f0-9]{32}$/.test(b.revision)||!money(d.gold)||!/^([^!\s]+)$/.test(p.command)))throw Error('snapshot');
 const have=[b.members.slice(0,d.retinue),b.members.slice(d.retinue)];
 const paths=have.map(row=>row.map(i=>i<0?new Map():stepsFrom(units[i])));
 const order={buy:[[],[]],up:have.map(row=>row.map(()=>-1)),mode:0};
 if(live&&saved?.revision===b.revision&&validIndex(saved.mode,3)&&[0,1].every(g=>
    Array.isArray(saved.buy?.[g])&&saved.buy[g].length<=450&&saved.buy[g].every(i=>validIndex(i,units.length))&&
    Array.isArray(saved.up?.[g])&&saved.up[g].length===sizes[g]&&saved.up[g].every(known))){
  order.buy=saved.buy;order.up=saved.up;order.mode=saved.mode;
 }
 const canHire=u=>u&&!u.blocked&&money(u.price);
 function refill(g){
  const survived=have[g].filter(i=>i>=0),add=[];
  let unavailable=0;
  for(const id of b.goals[g]||[]){
   const at=survived.indexOf(id);
   if(at>=0)survived.splice(at,1);
   else if(canHire(units[id]))add.push(id);
   else unavailable++;
  }
  return {add,unavailable};
 }
 function quote(){
  let hire=0,upgrade=0,changed=false,error='';
  for(let g=0;g<2;g++){
   if(order.buy[g].length>Math.max(0,p.limits[g]-sizes[g]))error='full';
   for(const i of order.buy[g]){
    if(!canHire(units[i]))error='blocked';else hire+=units[i].price;
    changed=true;
   }
   order.up[g].forEach((i,j)=>{
    if(i===-1)return;
    const u=units[i];
    if(!u||u.blocked||!paths[g][j].get(u))error='blocked';
    else upgrade+=u.base-units[have[g][j]].base;
    changed=true;
   });
  }
  const separate=order.mode?order.mode===2:d.siegeEnabled||order.buy[1].length>0;
  if(separate&&!d.siegeEnabled&&!sizes[1]&&!order.buy[1].length)error='siege';
  const total=hire+upgrade;
  if(!money(total)||live&&total>d.gold)error=error||'gold';
  if(!changed&&separate===d.siegeEnabled)error=error||'empty';
  const line=live&&!error?encode(p,order,total):null;
  if(line&&line.length>450)error='length';
  return {line:error?null:line,total,hire,upgrade,separate,error};
 }
 return {have,paths,order,canHire,refill,quote,live};
}

export function rosterPage(d,key,units,items,{node,withKids,button,t,num,commandRow,icon}){
 const p=d.squadPlan,b=p.book;
 const storage='blt.retinue.exact.'+JSON.stringify(key);
 let saved,local=true;
 if(b.revision)try{saved=JSON.parse(localStorage.getItem(storage))}catch{local=false}
 const {have,paths,order,canHire,refill,quote,live}=rosterModel(d,units,saved);
 const root=node('section','squadPlanner squadLive exactRoster');
 const left=node('aside','squadNav'),center=node('div','squadBody'),right=node('aside','squadCheckout');
 const labels=[t('Полевая','Field'),t('Осадная','Siege')];
 const roles=[t('Пехота','Infantry'),t('Лучники','Archers'),t('Кавалерия','Cavalry'),t('Арбалетчики','Crossbows'),t('Застрельщики','Skirmishers')];
 const types={basic:t('Обычные','Regular'),elite:t('Элитные','Elite'),militia:t('Ополчение','Militia'),bandit:t('Бандиты','Bandits')};
 const gold=n=>money(n)?num(n)+' '+t('зол.','gold'):'—';
 const short=u=>'T'+u.tier+' '+u.name+(u.elite?' ★':'');
 const note=text=>node('p','note',text);
 const alert=text=>node('p','squadAlert',text);
 let g=0,task=0,picked=null,slot=0,qty=1;
 const filters={available:'yes'};
 const groups=labels.map((label,i)=>button(label,()=>{g=i;slot=0;qty=1;draw()}));
 const tasks=[t('Найм','Hire'),t('Улучшения','Upgrades'),t('Команды','Commands')].map((s,i)=>button(s,()=>{if(task!==i){picked=null;task=i;qty=1;draw()}}));
 root.append(withKids('div','squadModes',...groups),withKids('div','squadModes squadTasks',...tasks),left,center,right);
 const free=k=>Math.max(0,p.limits[k]-have[k].length-order.buy[k].length);
 function persist(){
  if(live)try{saved=null;localStorage.setItem(storage,JSON.stringify({...order,revision:b.revision}));local=true}catch{local=false}
  qty=1;draw();
 }
 function mode(){
  if(!g)return;
  const separate=quote().separate;
  const choices=[t('Полевая пешком','Field on foot'),t('Отдельная свита','Dedicated squad')].map((name,i)=>{
   const btn=button(name,()=>{order.mode=i+1;persist()});
   btn.setAttribute('aria-pressed',String(separate===!!i));
   btn.disabled=i===1&&!d.siegeEnabled&&!have[1].length&&!order.buy[1].length;
   return btn;
  });
  left.append(node('h4','',t('В осаду','Deploy in sieges')),withKids('div','squadModes',...choices));
 }
 function browse(){
  const input=node('input','unitSearch');input.type='search';input.placeholder=t('Поиск бойца','Find troops');input.value=filters.name||'';
  input.setAttribute('aria-label',input.placeholder);
  const fields=node('div','unitFilters'),results=node('div','unitList'),summary=node('p','note');
  function filter(k,title,entries){
   const el=node('select','');
   el.setAttribute('aria-label',title);
   for(const [value,name] of entries){
    const option=node('option','',name);option.value=value;el.append(option);
   }
   el.value=filters[k]||'';
   el.onchange=()=>{filters[k]=el.value;list(true)};
   fields.append(el);
  }
  input.oninput=()=>{filters.name=input.value;list(true)};
  const cultures=new Map(units.filter(u=>u.cid).map(u=>[u.cid,u.culture||u.cid]));
  filter('cid',t('Культура','Culture'),[['',t('Все культуры','All cultures')],...[...cultures].sort((a,b)=>a[1].localeCompare(b[1]))]);
  filter('specialty',t('Роль','Role'),[['',t('Все роли','All roles')],...kinds.map((k,i)=>[k,roles[i]])]);
  filter('tier',t('Ранг','Tier'),[['',t('Все ранги','All tiers')],...[...new Set(units.map(u=>u.tier))].sort((a,b)=>a-b).map(i=>[String(i),'T'+i])]);
  filter('type',t('Тип','Type'),[['',t('Все типы','All types')],...Object.entries(types)]);
  filter('available',t('Доступность','Availability'),[['yes',t('Доступны','Available')],['',t('Все бойцы','All troops')],...(live?[['gold',t('По средствам','Affordable')]]:[])]);
  const clear=button(t('Сбросить','Reset'),()=>{for(const k of Object.keys(filters))delete filters[k];filters.available='yes';picked=null;draw()});
  fields.append(clear);
  left.append(input,fields,summary,results);
  function list(reset){
   const words=(filters.name||'').toLowerCase().trim().split(/\s+/);
   const planned=quote().total;
   const found=units.filter(u=>['cid','specialty','tier','type'].every(k=>!filters[k]||String(u[k])===filters[k])&&
    (!filters.available||canHire(u))&&(filters.available!=='gold'||u.price+planned<=d.gold)&&
    words.every(w=>[u.id,u.name,u.culture].join(' ').toLowerCase().includes(w)))
    .sort((a,b)=>a.name.localeCompare(b.name)||a.tier-b.tier||a.i-b.i);
   summary.textContent=t('Найдено','Results')+' · '+num(found.length);
   if(reset||!picked||!found.length)picked=found[0]||null;
   if(reset)qty=1;
   let end=0;
   results.replaceChildren();
   const more=button(t('Ещё бойцы','More troops'),()=>{more.remove();append()});
   function append(){
    for(const u of found.slice(end,end+40)){
     const pick=button('',()=>{
      picked=u;qty=1;
      for(const row of results.children)row.setAttribute('aria-pressed',String(row===pick));
      details();
     },'squadPick');
     pick.append(node('span','',short(u)),node('small','',roles[kinds.indexOf(u.specialty)]+' · '+(canHire(u)?gold(u.price):t('Запрещено','Blocked'))));
     pick.setAttribute('aria-pressed',String(u===picked));
     if(!canHire(u))pick.className+=' unavailable';
     results.append(pick);
    }
    end+=40;
    if(end<found.length)results.append(more);
   }
   append();
   const active=found.indexOf(picked);
   while(active>=end&&end<found.length){more.remove();append()}
   if(active>0)results.scrollTop=results.children[active].offsetTop-results.children[0].offsetTop;
   details();
  }
  list(false);
 }
 function details(){
  center.replaceChildren();
  const original=task===1?units[have[g][slot]]:null;
  if(!picked||task===1&&!original){center.append(note(task===1?t('Нет доступного бойца.','No fighter available.'):t('Ничего не найдено.','No matches.')));return}
  const u=picked;
  const charge=v=>original?v.base-original.base:v.price;
  const permitted=v=>original?!v.blocked&&paths[g][slot].get(v)>0:canHire(v);
  center.append(node('small','squadEyebrow',u.culture+' · '+types[u.type]+' · '+roles[kinds.indexOf(u.specialty)]),node('h3','',short(u)),
   node('p','unitSkills',u.value+' HP · '+t('Уровень ','Level ')+u.level+' · '+(u.stats||'').replace(/([a-z0-9]+)=/gi,(_,s)=>(t({'1H':'Одноручное','2H':'Двуручное',Pole:'Древковое',Bow:'Лук',Xbow:'Арбалет',Throw:'Метание',Ride:'Верховая езда',Ath:'Атлетика'}, {})[s]||s)+' ')));
  const gear=node('div','unitGear');
  for(const id of u.equipment||[]){
   const item=items.byId.get(id);if(!item)continue;
   const cell=node('div','');cell.title=item.name;
   const image=icon(item,'taom');
   if(image)cell.append(image);cell.append(node('span','',item.name));
   gear.append(cell);
  }
  if(gear.children.length)center.append(gear);
  if(original)center.append(note(t('Сейчас в строю — ','Currently deployed — ')+short(original)));
  const controls=node('div','unitBuy');
  if(permitted(u)){
   const remaining=free(g);
   if(!original){
    const count=node('output','',String(qty));
    const less=button('−',()=>{qty--;refresh()}),more=button('+',()=>{qty++;refresh()});
    const add=button('',()=>{for(let i=0;i<qty;i++)order.buy[g].push(u.i);persist()},'unitPrimary');
    function refresh(){
     count.textContent=String(qty);less.disabled=qty<=1;more.disabled=qty>=remaining;
     add.textContent=remaining?t('Добавить за ','Add for ')+gold(qty*u.price):t('Нет мест','Squad full');add.disabled=qty>remaining;
    }
    refresh();controls.append(less,count,more,add);
   }else controls.append(button(t('Повысить за ','Upgrade for ')+gold(charge(u)),()=>{order.up[g][slot]=u.i;persist()},'unitPrimary'));
  }else if(u.blocked)controls.append(alert(t('Запрещён для найма. Можно пройти к следующему рангу.','Blocked for hire. Higher ranks may still be available.')));
  else if(!original)controls.append(alert(t('Нет допустимой цены.','Invalid price.')));
  if(original&&order.up[g][slot]>=0)controls.append(button(t('Отменить повышение','Undo upgrade'),()=>{order.up[g][slot]=-1;persist()}));
  center.append(controls,node('h4','',t('Дерево развития','Upgrade tree')));
  const tree=node('div','squadTree'),seen=new Set();
  function branch(v,parent){
   if(seen.has(v))return;
   seen.add(v);
   const card=button('',()=>{picked=v;qty=1;details()},'squadStep');
   card.setAttribute('aria-pressed',String(v===u));
   card.append(node('small','',roles[kinds.indexOf(v.specialty)]),node('span','',short(v)),node('b','',v===original?t('Сейчас','Current'):permitted(v)?gold(charge(v)):t('Запрещено','Blocked')));
   if(v.blocked)card.className+=' unavailable';
   const children=node('div','squadChildren');
   parent.append(withKids('div','squadBranch',card,children));
   for(const child of v.next)branch(child,children);
  }
  if(original)branch(original,tree);
  else{
   const parents=new Set([u]);
   for(const ancestor of parents)for(const prev of ancestor.parents)parents.add(prev);
   for(const ancestor of parents)if(!ancestor.parents.length)branch(ancestor,tree);
   if(!seen.has(u))branch(u,tree);
  }
  center.append(tree);
 }
 function bill(){
  const q=quote(),heading=t('Оба состава','Both squads');
  right.replaceChildren(node('h3','',heading));
  const price=(title,amount,extra='')=>right.append(withKids('div','squadPrice '+extra,node('span','',title),node('b','',gold(amount))));
  if(live)price(t('Баланс','Balance'),d.gold);
  if(q.hire)price(t('Найм','Hire'),q.hire);
  if(q.upgrade)price(t('Улучшения','Upgrades'),q.upgrade);
  price(t('Итого','Total'),q.total,'squadDue');
  if(live&&q.total)price(d.gold>=q.total?t('Останется','Remaining'):t('Не хватает','Short by'),Math.abs(d.gold-q.total));
  const hints={full:t('Превышен лимит мест.','Too many troops.'),blocked:t('Проверь доступность бойцов.','Review unavailable troops.'),
   length:t('План длиннее сообщения Twitch. Уменьши число изменений.','Too many changes for a Twitch message.'),
   siege:t('Для отдельной осадной свиты нужен боец.','Recruit a siege fighter first.'),gold:t('Недостаточно золота.','Not enough gold.')};
  if(hints[q.error])right.append(alert(hints[q.error]));
  if(!local)right.append(alert(t('Черновик доступен до обновления страницы.','Draft available until reload.')));
  if(saved&&saved.revision!==b.revision)right.append(note(t('Снимок изменился. Старый черновик не применяется.','Snapshot changed. Previous draft not applied.')));
  if(q.line)right.append(commandRow(q.line),note(t('Одна команда в Twitch для обеих групп.','One Twitch command for both squads.')));
  if(!live)right.append(note(t('Для команды с ценой и проверки баланса нужен синхронизированный герой.','Sync a hero to check funds and create a command.')));
  if(order.buy[1].length||order.mode)right.append(note(q.separate?t('В осады пойдёт осадная свита.','Dedicated siege squad selected.'):t('В осады пойдёт полевая свита пешком.','Field squad on foot in sieges.')));
  const counts=ids=>{const out=new Map();for(const id of ids)out.set(id,1+(out.get(id)||0));return out};
  for(let k=0;k<2;k++){
   if(!have[k].length&&!order.buy[k].length&&k!==g)continue;
   right.append(node('h4','',labels[k]+' · '+(have[k].length+order.buy[k].length)+' / '+p.limits[k]));
   const label=id=>units[id]?short(units[id]):t('Вне каталога','Outside catalog');
   const row=(text,undo)=>{
    const line=withKids('div','unitLine',node('span','',text));
    if(undo){const cancel=button('−',()=>{undo();persist()});cancel.setAttribute('aria-label',t('Отменить ','Undo ')+text);line.append(cancel)}
    right.append(line);
   };
   for(const [id,n] of counts(have[k].filter((_,j)=>order.up[k][j]===-1)))row(n+' × '+label(id));
   order.up[k].forEach((id,j)=>{if(id>=0)row(label(have[k][j])+' → '+label(id),()=>order.up[k][j]=-1)});
   for(const [id,n] of counts(order.buy[k]))row('+ '+n+' × '+label(id),()=>order.buy[k].splice(order.buy[k].lastIndexOf(id),1));
   if(!have[k].length&&!order.buy[k].length)right.append(note(t('Выбери бойца и добавь в состав.','Choose a troop to add.')));
  }
  if(q.error!=='empty'||order.mode)right.append(button(t('Сбросить оба плана','Reset both plans'),()=>{order.buy=[[],[]];order.up.forEach(a=>a.fill(-1));order.mode=0;persist()}));
 }
 function draw(){
  groups.forEach((tab,k)=>{tab.setAttribute('aria-pressed',String(k===g));tab.textContent=labels[k]+' · '+(have[k].length+order.buy[k].length)+'/'+p.limits[k]});
  tasks.forEach((tab,k)=>{tab.setAttribute('aria-pressed',String(k===task));tab.disabled=!live&&k===1});
  left.replaceChildren();center.replaceChildren();
  if(task===0)browse();
  if(task===1){
   const list=node('div','unitList');
   have[g].forEach((id,i)=>{
    const pick=button((i+1)+'. '+(units[id]?short(units[id]):t('Вне каталога','Outside catalog')),()=>{slot=i;draw()},'squadPick');
    pick.setAttribute('aria-pressed',String(i===slot));list.append(pick);
   });
   left.append(list);
   picked=units[order.up[g][slot]]||units[have[g][slot]];details();
  }
  if(task===2){
   const prefix='!'+p.command+(g?' осада ':' ');
   left.append(node('h3','',labels[g]),note(t('Отправляй команды по одной в чат Twitch.','Send commands individually in Twitch chat.')));
   for(const [cmd,label] of [['инфо',t('Состав и потери','Roster and losses')],['сохранить',t('Запомнить текущих бойцов вместо прежней цели','Replace saved target with current troops')],['купить',t('Восполнить потери в пределах бюджета и мест','Refill within budget and capacity')],['улучшить 1',t('Автоматическое повышение','Automatic promotion')]])
    center.append(node('h4','',label),commandRow(prefix+cmd));
  }
  mode();
  if(b.goals[g]?.length&&task!==2){
   const {add,unavailable}=refill(g);
   left.append(node('h4','',t('Потери','Missing troops')+' · '+(add.length+unavailable)));
   if(unavailable)left.append(alert(t('Недоступно','Unavailable')+' · '+unavailable));
   if(add.length){
    const fill=button(t('Восполнить за ','Refill for ')+gold(add.reduce((n,i)=>n+units[i].price,0)),()=>{
     order.buy[g]=add;persist();
    });
    fill.disabled=add.length>free(g)||order.buy[g].length>0||order.up[g].some(i=>i>=0);
    left.append(fill,note(t('Для частичной покупки используй «Команды».','Use Commands for a partial refill.')));
   }
  }
  bill();
 }
 draw();return root;
}
