import {sync,hubCall,profileURL} from './auth.js?v=calculator1';
import {renderCatalog} from './classes.js?v=taom4';
import {soon} from './guide.js?v=release19a';
const $=q=>document.querySelector(q);
function el(tag,cls='',text){
 const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n;
}
// Only public, non-personal responses go into the shared cache.
function cached(name,age=300000){
 try{
  const v=JSON.parse(localStorage.getItem('blthub.public15.'+name));
  if(v?.time>Date.now()-age)return v.data;
 }catch{}
}
function save(name,data){
 try{localStorage.setItem('blthub.public15.'+name,JSON.stringify({time:Date.now(),data}))}catch{}
}
let pending,countRequest;
export function invalidate(){pending=null}
function rankings(fresh=false){
 const previous=cached('board',20000);
 if(!fresh&&previous?.boards)return Promise.resolve(previous);
 if(!pending){
  const call=hubCall('board').then(data=>{
   if(!data?.boards||!Number.isFinite(data.count))throw Error();
   if(pending===call){
    save('board',data);
    save('population',{count:data.count,slot:data.slot})
   }
   return data
  }).finally(()=>{if(pending===call)pending=null});
  pending=call;
 }
 return pending;
}
export async function population(){
 const box=$('.population'),previous=cached('population',86400000)||cached('board',86400000);
 const show=(info,old=false)=>{
  if(info?.slot)$('#perks').href='perks.html?lang='+document.documentElement.lang+'&mod='+encodeURIComponent(info.slot.toLowerCase());
  box.querySelector('b').textContent=info?Number(info.count).toLocaleString(document.documentElement.lang):'…';
  box.title=old?(document.documentElement.lang==='ru'?'Последние полученные данные':'Last known count'):'';
  box.hidden=false
 };
 show(previous,!!previous);
 if(countRequest)return;
 try{
  countRequest=hubCall('population','','',3500);
  const info=await countRequest;
  if(!Number.isInteger(info?.count)||info.count<0)throw Error();
  save('population',info);show(info)
 }catch{if(!previous)box.querySelector('b').textContent='—'}
 finally{countRequest=null}
}
const boards={
 gold:['Самые богатые игроки','Richest players'],
 TotalKills:['Убийства','Kills'],Battles:['Сражения','Battles'],TotalHeroKills:['Победы над героями','Hero kills'],
 TotalTournamentFinalWins:['Чемпионства','Tournament wins'],TotalViewerKills:['Победы над зрителями','Viewer kills'],
 TotalBowKills:['Убийства из лука','Bow kills'],awards:['Достижения','Achievements'],unlocked:['Коллекция','Collection'],donations:['Донаты','Donations']
};
let run=0;
function arrow(step,title,go){
 const b=el('button','turn',step<0?'‹':'›');
 b.setAttribute('aria-label',title);b.onclick=()=>go(step);return b;
}
function entry(v,place,score){
 const link=el('a','rank'),name=el('span','',v.hero);
 name.append(el('small','','@'+v.login));
 link.append(el('b','',place),name,el('strong','',score));
 link.href=profileURL(v.login,v.scope);
 return link;
}
function ladder(data,lang,t){
 const box=el('section','standings'),controls=el('div','switcher');
 const keys=Object.keys(boards),sel=el('select'),list=el('div','ranking');
 sel.setAttribute('aria-label',t('Рейтинг','Leaderboard'));
 list.setAttribute('aria-live','polite');
 keys.forEach(key=>sel.add(new Option(t(...boards[key]),key)));
 const url=new URL(location),key=url.searchParams.get('metric');
 if(keys.includes(key))sel.value=key;
 function show(step=0){
  sel.selectedIndex=(sel.selectedIndex+step+keys.length)%keys.length;
  url.searchParams.set('metric',sel.value);history.replaceState(null,'',url);
  const score=sel.value==='gold'?t('Золото','Gold'):sel.value==='donations'?'DonationAlerts':t('Результат','Score');
  const money=sel.value==='donations';
  const rows=data.boards[money?'donationKopecks':sel.value]||[];
  const format=money?new Intl.NumberFormat(lang,{style:'currency',currency:'RUB'}):new Intl.NumberFormat(lang);
  list.replaceChildren();
  const head=el('div','rank columns');
  head.append(el('b','','#'),el('span','',t('Персонаж','Character')),el('strong','',score));
  list.append(head);
  rows.slice(0,10).forEach((v,i)=>list.append(entry(v,i+1,format.format(money?v.score/100:v.score))));
  if(!rows.length)list.append(el('p','empty',sel.value==='donations'?t('В кампании пока нет учтённых донатов в рублях.','No RUB donations recorded in this campaign yet.'):t('Пока нет результатов','No results yet')));
 }
 controls.append(arrow(-1,t('Предыдущий рейтинг','Previous leaderboard'),show),sel,arrow(1,t('Следующий рейтинг','Next leaderboard'),show));
 controls.onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();show(e.key==='ArrowLeft'?-1:1)}
 };
 sel.onchange=()=>show();box.append(controls,list);show();return box;
}
function roster(body,token,t,expire){
 const input=el('input'),tools=el('div','bookTools'),list=el('div','ranking'),pager=el('div','switcher');
 const url=new URL(location);
 let page=Math.max(0,Math.min(10000,parseInt(url.searchParams.get('p'),10)||0)),request=0,timer;
 input.type='search';input.maxLength=60;input.value=(url.searchParams.get('q')||'').slice(0,60);
 input.placeholder=t('Имя героя или ник Twitch','Hero name or Twitch login');
 input.setAttribute('aria-label',input.placeholder);
 const count=el('span','note'),box=el('div','standings');
 tools.append(input,count);box.append(tools,list,pager);body.append(box);
 function move(n){page+=n;load()}
 async function load(){
  const id=++request,query=input.value.trim().replace(/^@/,'');
  pager.hidden=true;list.textContent=t('Загрузка…','Loading…');count.textContent='';
  try{
   const data=await sync('players',JSON.stringify({query,page}));
   if(token!==run||id!==request)return;
   if(data.status!=='players')throw Error();
   const pages=Math.ceil(data.count/8);
   if(page>=pages && page>0){page=0;return load()}
   if(query)url.searchParams.set('q',query);else url.searchParams.delete('q');
   if(page)url.searchParams.set('p',page);else url.searchParams.delete('p');
   history.replaceState(null,'',url);
   count.textContent=t('Найдено ','Found ')+data.count;
   list.replaceChildren(...data.players.map((v,i)=>entry(v,8*page+i+1,v.role||'')));
   if(!data.count)list.append(el('p','empty',t('Герои не найдены','No characters found')));
   const prev=arrow(-1,t('Назад','Back'),move),next=arrow(1,t('Далее','Next'),move);
   prev.disabled=!page;next.disabled=page+1>=pages;
   pager.replaceChildren(prev,el('span','',page+1+' / '+pages),next);pager.hidden=pages<=1;
  }catch(e){
   if(id!==request||token!==run)return;
   if(e.message==='expired')return expire();
   const retry=el('button','choose',t('Повторить загрузку','Retry'));
   retry.onclick=load;list.replaceChildren(retry);
  }
 }
 input.oninput=()=>{clearTimeout(timer);request++;page=0;pager.hidden=true;timer=setTimeout(load,300)};
 load();
}
export async function directory(tab,lang,title,expire,fresh=false){
 const token=++run,host=$('#visitor'),t=(a,b)=>lang==='ru'?a:b;
 document.title=title+' · BLT Hub';host.hidden=false;
 const page=el('div','pageBody libraryPage'),head=el('div','lookHead'),body=el('div','book');
 head.append(el('h2','',title));
 page.append(head,body);host.replaceChildren(page);
 $('.library a[href$="='+tab+'"]')?.setAttribute('aria-current','page');
 if(tab==='troops'||tab==='items'){
  try{const atlas=await import('./catalog.js?v=taom4');if(token===run)await atlas.renderAtlas(body,tab,lang)}
  catch{body.textContent=t('Не удалось загрузить каталог.','Catalog unavailable.')}
  return;
 }
 if(tab==='classes')return renderCatalog(body,lang);
 if(tab==='players')return roster(body,token,t,expire);
 if(tab!=='leaders'){body.append(el('p','empty',soon[lang]));return}
 body.textContent=t('Загрузка…','Loading…');
 const previous=cached('board');
 if(previous?.boards)body.replaceChildren(ladder(previous,lang,t));
 try{
  const data=await rankings(fresh);if(token!==run)return;
  head.append(el('small','',[data.slot,'TOP 10'].filter(Boolean).join(' · ')));
  if(JSON.stringify(previous)!==JSON.stringify(data))body.replaceChildren(ladder(data,lang,t));
 }catch{
  if(previous?.boards){head.append(el('small','',t('Сохранённые данные','Cached data')));return}
  const retry=el('button','choose',t('Повторить загрузку','Retry'));
  retry.onclick=()=>directory(tab,lang,title,expire,true);body.replaceChildren(retry);
 }
}
