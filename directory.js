import {BASE,API_KEY} from './config.js?v=hall9';
const $=q=>document.querySelector(q);
function el(tag,cls='',text){
 const n=document.createElement(tag);n.className=cls;if(text!=null)n.textContent=text;return n;
}
let pending;
function rankings(){
 if(!pending)pending=fetch(BASE+'/rest/v1/rpc/hub_board',{
  headers:{apikey:API_KEY,'Content-Type':'application/json'},method:'POST',body:'{}',
  credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000)
 }).then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{pending=null;throw e});
 return pending;
}
export async function population(){
 const box=$('.population');
 try{const data=await rankings();box.querySelector('b').textContent=Number(data.count).toLocaleString(document.documentElement.lang);box.hidden=false}
 catch{box.querySelector('b').textContent='—';box.hidden=false}
}
const boards={
 TotalKills:['Убийства','Kills'],Battles:['Сражения','Battles'],TotalHeroKills:['Победы над героями','Hero kills'],
 TotalTournamentFinalWins:['Чемпионства','Tournament wins'],TotalViewerKills:['Победы над зрителями','Viewer kills'],
 TotalBowKills:['Убийства из лука','Bow kills'],awards:['Достижения','Achievements'],unlocked:['Коллекция','Collection']
};
let run=0,category='commands';
export async function directory(tab,lang,title){
 const ticket=++run,host=$('#visitor'),ru=lang==='ru',t=(a,b)=>ru?a:b;
 document.title=title+' · BLT Hub';host.hidden=false;
 const page=el('div','pageBody libraryPage'),head=el('div','lookHead');
 head.append(el('h2','',title));
 const body=el('div','book');
 page.append(head,body);host.replaceChildren(page);
 $('.library a[href$="='+tab+'"]')?.setAttribute('aria-current','page');
 try{
  if(tab==='leaders'){
   body.textContent=t('Загрузка…','Loading…');
   const data=await rankings();if(ticket!==run)return;
   head.append(el('small','',data.slot||''));
   const wrap=el('div','tiles');
   for(const [key,names] of Object.entries(boards)){
    const card=el('section','record ladder');
    card.append(el('h3','',t(...names)),el('small','','TOP 10'));
    const entries=data.boards[key]||[];
    if(!entries.length)card.append(el('p','note',t('Пока нет результатов','No results yet')));
    entries.forEach((v,i)=>{
     const link=el('a','rank'),name=el('span','',v.hero);
     name.append(el('small','','@'+v.login));
     link.append(el('b','',i+1),name,el('strong','',Number(v.score).toLocaleString(lang)));
     link.href='/BLTHub/@'+encodeURIComponent(v.login);card.append(link);
    });
    wrap.append(card);
   }
   body.replaceChildren(wrap);return;
  }
  const {default:content}=await import('./guide.js?v=hall9');
  if(ticket!==run)return;
  head.append(el('small','','TAOM'));
  if(tab==='classes'){
   const grid=el('div','classGrid');
   const ids=['infantry','archer','heavyarcher','crossbow','heavycrossbow','cavalry','camelry','horsearcher','camelarcher','skirmisher','berserker','looter'];
   const english=['Infantry','Archer','Heavy Archer','Crossbowman','Heavy Crossbowman','Cavalry','Camel Cavalry','Horse Archer','Camel Archer','Skirmisher','Berserker','Looter'];
   const labels={'Формирование':'Formation','Снаряжение':'Equipment','Верховое':'Mount','Пассивная сила':'Passive powers','Активная сила':'Active power'};
   content.classes.forEach(([name,rows],i)=>{
    const card=el('details','classCard'),summary=el('summary'),img=el('img');
    img.src='assets/collection/small/'+ids[i]+'.webp';img.alt='';
    summary.append(img,el('strong','',t(name[0].toUpperCase()+name.slice(1),english[i])));card.append(summary);
    for(const [key,...values] of rows){
     card.append(el('h4','',t(key,labels[key]||key)));
     for(const line of values)card.append(el('p','',line));
    }
    grid.append(card);
   });
   body.append(grid);return;
  }
  const nav=el('div','bookTools'),list=el('div','manual'),input=el('input');
  input.type='search';input.placeholder=t('Поиск по названию или описанию','Search names or descriptions');
  input.setAttribute('aria-label',input.placeholder);
  const buttons=['commands','rewards'].map((key,i)=>{
   const b=el('button','choose',t(['Команды','Награды'][i],['Commands','Rewards'][i])+' · '+content[key].length);
   b.onclick=()=>{category=key;input.value='';show()};return b;
  });
  function show(){
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String((category==='commands')===(i===0))));
   const q=input.value.trim().toLowerCase().replace(/^!/,'');
   const results=content[category].filter(row=>row.join(' ').toLowerCase().includes(q));
   list.replaceChildren();
   for(const [name,info] of results){
    const row=el('article');
    row.append(el('strong','',(category==='commands'?'!':'')+name),el('span','',info));list.append(row);
   }
   if(!results.length)list.append(el('p','note',t('Ничего не найдено','No matches')));
  }
  input.oninput=show;nav.append(...buttons,input);body.append(nav,list);show();
 }catch{
  const retry=el('button','choose',t('Повторить загрузку','Retry'));
  retry.onclick=()=>directory(tab,lang,title);body.replaceChildren(retry);
 }
}
