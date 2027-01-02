const root='/BLTHub/assets/catalog/',cache=new Map();
const worldOK=w=>/^(taom|native|rot|swsc|mod-[a-z0-9-]{1,39})$/.test(w);
const title=w=>({taom:'TAOM',native:'Native',rot:'ROT',swsc:'SW: SC'})[w]||w;
const ru={Infantry:'Пехота',Ranged:'Стрелки',Cavalry:'Кавалерия',HorseArcher:'Конные стрелки',Soldier:'Солдат',Bandit:'Разбойник',Gangster:'Бандит',CaravanGuard:'Охрана каравана',Mercenary:'Наёмник',HeadArmor:'Шлемы',BodyArmor:'Броня',LegArmor:'Обувь',HandArmor:'Перчатки',Cape:'Плащи',OneHandedWeapon:'Одноручное',TwoHandedWeapon:'Двуручное',Polearm:'Древковое',Shield:'Щиты',Crossbow:'Арбалеты',Bow:'Луки',Thrown:'Метательное',Arrows:'Стрелы',Bolts:'Болты',Sling:'Пращи',SlingStones:'Камни',Horse:'Маунты',HorseHarness:'Сбруя',Banner:'Знамёна'};
function el(tag,cls,...nodes){
 const e=document.createElement(tag);e.className=cls;e.append(...nodes.filter(v=>v!=null));return e;
}
async function get(path){
 const r=await fetch(root+path,{credentials:'omit',cache:'no-cache'});
 if(!r.ok)throw Error('catalog '+r.status);
 return r.json();
}
export function loadBook(kind,world){
 if(!worldOK(world)||!['items','troops'].includes(kind))return Promise.reject(Error('catalog'));
 const key=kind+'/'+world+'.json';
 if(!cache.has(key))cache.set(key,get(key).then(d=>{
  if(d.schema!=='blt-catalog-v1'||d.profile!==world||d.troops!==(kind==='troops')||!Array.isArray(d.rows))throw Error('format');
  return {...d,byId:new Map(d.rows.map(r=>[r.id,r]))};
 }).catch(e=>{cache.delete(key);throw e}));
 return cache.get(key);
}
export function icon(row,world){
 if(!/^[a-f0-9]{64}$/.test(row?.icon))return null;
 const img=el('img','atlasIcon');img.loading='lazy';img.decoding='async';img.alt=row.name;
 if(img.style&&Array.isArray(row.center)){
  const [x,y]=row.center;
  if(Number.isFinite(x)&&Number.isFinite(y))img.style.setProperty('--item-center','translate('+x+'%, '+y+'%)');
 }
 img.onerror=()=>img.remove();img.src=root+'icons/'+world+'/'+row.icon+'.png';return img;
}
function link(kind,world,row,label){
 const a=el('a','atlasLink',label||row.name||row.id);
 a.href='/BLTHub/?'+new URLSearchParams({page:kind,world,id:row.id});return a;
}
export function equipIcons(inv,world,slots){
 if(!worldOK(world))return;
 const load=async()=>{
  if(!inv.open)return;
  try{
   const book=await loadBook('items',world);
   for(const [cell,id] of slots){
    const row=book.byId.get(id);
    if(!row)continue;
    const a=link('items',world,row,cell.textContent),img=icon(row,world);
    if(img)a.prepend(img);
    cell.replaceChildren(a);
   }
   inv.removeEventListener('toggle',load);
  }catch{/* Old snapshots and unavailable catalogs keep their inventory names. */}
 };
 inv.addEventListener('toggle',load);if(inv.open)load();
}
export function queryRows(rows,filters,lang){
 const norm=s=>String(s??'').toLowerCase().replace(/ё/g,'е');
 const q=norm(filters.q).trim().split(/\s+/).filter(Boolean);
 const result=rows.filter(r=>['kind','culture','role','tier','slot'].every(k=>!filters[k]||String(r[k])===filters[k])&&
  (!filters.icons||r.icon)&&(!q.length||q.every(s=>norm([r.name,r.id,r.kind,ru[r.kind],r.culture,r.role,ru[r.role]].join(' ')).includes(s))));
 const names=(a,b)=>String(a.name||a.id).localeCompare(b.name||b.id,lang);
 return result.sort((a,b)=>filters.sort==='name'?names(a,b):filters.sort==='value'?b.value-a.value||names(a,b):
  (filters.sort==='asc'?1:-1)*(a.tier-b.tier)||names(a,b));
}
function stats(r,t){
 const labels={'1H':'Одноручное','2H':'Двуручное',Pole:'Древковое',Bow:'Лук',Xbow:'Арбалет',Throw:'Метание',Ride:'Верховая езда',Ath:'Атлетика',H:'Голова',B:'Корпус',A:'Руки',L:'Ноги',spd:'Скорость',man:'Манёвренность',charge:'Натиск',hp:'HP',dmg:'Урон',stack:'Запас',mspd:'Скорость',len:'Длина',bannerLvl:'Уровень',value:'Цена'};
 const out=el('div','atlasStats');
 for(const part of String(r.stats||'').replace(/^(armor|mount|missile|ammo) /,'').replace(/(swing|thrust) /g,'$1=').split(/\s+/)){
  const [k,v]=part.split('=');
  if(v!=null)out.append(el('span','',t(labels[k]||({swing:'Взмах',thrust:'Укол'})[k]||k,k),el('b','',v)));
  else if(part&&part!=='|')out.append(part+' ');
 }
 return out;
}
export async function renderAtlas(host,kind,lang){
 const t=(a,b)=>lang==='ru'?a:b, troops=kind==='troops';
 const params=new URLSearchParams(location.search);
 const page=el('section','atlas'),bar=el('div','atlasBar'),body=el('div','');
 host.replaceChildren(page);page.append(bar,body);
 const worlds=el('select','');worlds.setAttribute('aria-label',t('Кампания','Campaign'));
 let world=params.get('world')||'taom',turn=0;
 function selector(name,values,label){
  const s=el('select','');s.setAttribute('aria-label',label);
  for(const [key,text] of values){const o=el('option','',text);o.value=key;s.append(o)}
  s.name=name;return s;
 }
 function status(msg,retry){
  body.replaceChildren(el('p','atlasHint',msg));
  if(retry){const b=el('button','bkButton',t('Повторить','Retry'));b.onclick=retry;body.append(b)}
 }
 async function start(){
  status(t('Загрузка…','Loading…'));
  try{
   const available=(await get('worlds.json'))[kind].filter(worldOK);
   worlds.replaceChildren();
   for(const w of new Set([...available,...['taom','native','rot','swsc']])){
    const o=el('option','',title(w)+(available.includes(w)?'':t(' · нет выгрузки',' · pending')));o.value=w;worlds.append(o);
   }
   if(!worldOK(world)||![...worlds.children].some(o=>o.value===world))world=available[0]||'taom';
   worlds.value=world;bar.replaceChildren(worlds);
   worlds.onchange=()=>{world=worlds.value;params.delete('id');const u=new URL(location.href);u.searchParams.set('world',world);u.searchParams.delete('id');history.replaceState(null,'',u);draw(available)};
   await draw(available);
  }catch{status(t('Не удалось получить список кампаний.','Campaign list unavailable.'),start)}
 }
 async function draw(available){
  const seq=++turn;
  bar.replaceChildren(worlds);
  if(!available.includes(world))return status(t('Для этой кампании пока нет выгрузки.','No catalog for this campaign yet.'),start);
  status(t('Загрузка…','Loading…'));
  let book;
  try{book=await loadBook(kind,world)}catch{if(seq===turn)status(t('Каталог недоступен.','Catalog unavailable.'),start);return}
  if(seq!==turn)return;
  const rows=book.rows,label=v=>t(ru[v]||v,v);
  const search=el('input','');search.type='search';search.placeholder=t('Название или ID','Name or ID');search.setAttribute('aria-label',search.placeholder);
  const controls=[],filters={};
  for(const [key,name] of [['kind',t('Все типы','All types')],['culture',t('Все культуры','All cultures')],['tier',t('Все ранги','All tiers')],...(troops?[['role',t('Все роли','All roles')]]:[])]){
   const keys=[...new Set(rows.map(r=>r[key]).filter(k=>k!==null&&k!==undefined&&k!==''))].sort((a,b)=>String(label(a)).localeCompare(String(label(b)),lang,{numeric:true}));
   controls.push(selector(key,[['',name],...keys.map(k=>[k,label(k)])],name));
  }
  controls.push(selector('sort',[['desc',t('Сначала старшие','Tier ↓')],['asc',t('Сначала младшие','Tier ↑')],['name',t('По имени','By name')],['value',troops?'HP ↓':t('Цена ↓','Value ↓')]],t('Сортировка','Sort')));
  if(!troops && rows.some(r=>r.slot&&r.slot!=='None')){
   const keys=[...new Set(rows.map(r=>r.slot).filter(x=>x&&x!=='None'))].sort();
   const types=selector('slot',[['',t('Все слоты','All slots')],...keys.map(k=>[k,k])],t('Тип слота','Slot type'));
   if(keys.includes(params.get('slot')))types.value=params.get('slot');
   controls.push(types);
  }
  if(params.get('slot')&&!rows.some(r=>r.slot)){
   const map={Bow:'Bow',Arrows:'Arrows',Shield:'Shield',Crossbow:'Crossbow',Bolts:'Bolts'};
   if(map[params.get('slot')])controls[0].value=map[params.get('slot')];
  }
  bar.append(search,...controls);
  if(!troops){
   const only=el('input','');only.type='checkbox';only.onchange=()=>{filters.icons=only.checked;update()};
   bar.append(el('label','atlasOnly',only,t('С изображением','With image')));
  }
  const info=el('p','atlasHint'),grid=el('div','atlasGrid'),more=el('button','bkButton',t('Показать ещё','Show more'));
  body.replaceChildren(info,grid,more);
  let found=[],pos=0;
  function card(row){
   const d=el('details','atlasCard'),summary=el('summary',''),name=el('strong','',row.name||row.id);
   const img=icon(row,world);
   summary.append(el('div','atlasPortrait',img||el('b','',String(row.tier))),el('div','',el('small','',label(row.kind)+' · '+t('Ранг ','Tier ')+row.tier),name,el('span','',row.culture||'—','  ·  ',troops?row.value+' HP':row.value.toLocaleString(lang)+' ⦷')));
   d.append(summary);
   d.ontoggle=()=>{
    if(!d.open||d.children.length>1)return;
    d.append(el('p','atlasId',row.id),el('p','atlasRole',label(row.role),troops?t(' · Уровень ',' · Level ')+row.level:' · '+row.weight+' kg'),stats(row,t));
    if(!troops&&img){const a=el('a','atlasLink',t('Открыть изображение','Open image'));a.href=img.src;a.target='_blank';a.rel='noopener';d.append(a)}
    if(troops){
     for(const [heading,ids] of [[t('Повышается из','From'),before.get(row.id)],[t('Развитие','Upgrades'),row.upgrades]]){
      if(!ids?.length)continue;
      d.append(el('small','',heading));
      for(const id of ids){const next=book.byId.get(id);d.append(next?link(kind,world,next):el('span','',id))}
     }
     if(row.equipment?.length){
      d.append(el('small','',t('Пример оснащения','Sample equipment')));
      const target=world;
      loadBook('items',target).then(items=>{for(const id of row.equipment){
       const item=items.byId.get(id);
       if(item){const a=link('items',target,item),pic=icon(item,target);if(pic)a.prepend(pic);d.append(a)}
      }}).catch(()=>d.append(t('Нет каталога предметов','Equipment catalog unavailable')));
     }
    }
   };
   return d;
  }
  const before=new Map();
  if(troops)for(const r of rows)for(const id of r.upgrades||[]){if(!before.has(id))before.set(id,[]);before.get(id).push(r.id)}
  function show(){
   for(const row of found.slice(pos,pos+36))grid.append(card(row));
   pos+=36;more.hidden=pos>=found.length;
  }
  function update(){
   for(const c of controls)filters[c.name]=c.value;
   filters.q=search.value;found=queryRows(rows,filters,lang);pos=0;
   info.textContent=[title(world),found.length+' / '+rows.length,book.snapshot, troops?t('Справочник войск. Найм зависит от правил кампании.','Recruitment depends on campaign rules.'):t('С изображением ','With image ')+rows.filter(r=>r.icon).length].filter(Boolean).join('   ·   ');
   grid.replaceChildren();show();
  }
  for(const c of controls)c.onchange=update;
  more.onclick=show;search.oninput=update;
  const selected=book.byId.get(params.get('id'));
  if(selected){search.value=selected.id;update();const d=card(selected);grid.replaceChildren(d);d.open=true;more.hidden=true;info.textContent=title(world)+' · '+selected.name}
  else update();
 }
 await start();
}
