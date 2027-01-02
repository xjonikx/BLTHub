import {profileURL} from './auth.js?v=calculator1';
// Artwork order, default accents and SVG paths from the card editor.
const art=[
  ["skins", "Золотой лев", "Golden Lion", "#edc477", 2],
  ["skins", "Лунный волк", "Moon Wolf", "#91d9ff", 3],
  ["skins", "Пепельный", "Ashen One", "#ff7654", 1],
  ["skins", "Дух леса", "Forest Spirit", "#8ce2aa", 2],
  ["skins", "Оракул", "Oracle", "#d6a5ff", 3],
  ["skins", "Дракон", "Dragon", "#ffab54", 1],
  ["scene", "На штурм", "To the Walls", "#e7c68c", 1],
  ["vista", "Северный дозор", "Northern Watch", "#75f2dc", 3],
  ["vista", "Пепельная цитадель", "Ashen Citadel", "#ff8a40", 1],
  ["vista", "Рассвет империи", "Dawn of the Empire", "#ffb8cb", 2],
  ["cavalry", "Кавалерия", "Cavalry", "#e9c586", 2],
  ["infantry", "Пехотинец", "Infantry", "#8fd5c9", 2],
  ["archer", "Лучник", "Archer", "#b8d78e", 2],
  ["heavyarcher", "Тяжёлый лучник", "Heavy Archer", "#c3dcf9", 2],
  ["crossbow", "Арбалетчик", "Crossbowman", "#efac80", 2],
  ["heavycrossbow", "Тяжёлый арбалетчик", "Heavy Crossbowman", "#a4bceb", 2],
  ["camelry", "Верблюжья кавалерия", "Camel Cavalry", "#f6b26e", 2],
  ["horsearcher", "Конный лучник", "Horse Archer", "#83d0cb", 2],
  ["camelarcher", "Верблюжий лучник", "Camel Archer", "#c8acfc", 2],
  ["skirmisher", "Штурмовик", "Skirmisher", "#f4da87", 2],
  ["berserker", "Берсерк", "Berserker", "#ff855d", 2],
  ["looter", "Мародёр", "Looter", "#c4b390", 2],
  ["minas-tirith", "Минас-Тирит", "Minas Tirith", "#f1d399", 2],
  ["helms-deep", "Хельмова Падь", "Helm’s Deep", "#9cc2da", 2],
  ["edoras", "Эдорас", "Edoras", "#e4b761", 2],
  ["rivendell", "Ривенделл", "Rivendell", "#a7dfca", 2],
];
const badges=[
  "M3 6l5 4 4-7 4 7 5-4-2 11H5zM6 20h12",
  "M12 2l8 3v7q0 5-8 10-8-5-8-10V5zM12 6v11",
  "M3 3l5 1 12 13-3 3L4 8zM21 21l-2-2m-5 2 7-7M3 21l6-6m-6-1 7 7M14 8l3-4 4-1-1 5-4 3",
  "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"];
function edging(f){
 if(f>=4 && f<=7)return '<img alt="" class="courtFrame" src="assets/collection/frame'+(34+f)+'.png">';
 if(!f)return '';
 const art=f===2?'<path d="M1 42 5 24 6 8 21 5 60 1 36 7 11 10 7 29ZM9 12 Q28 6 19 14Q14 19 11 17L10 25Q24 21 24 10L47 8 28 12Q16 32 9 29ZM5 9 13 3 6 3z"/><path d="M5 5L11 12 5 19 0 12Z" stroke="#fff6" fill="#60401d"/><path d="M5 8L8 12 5 16 2 12Z" fill="#fff2b0"/>':f===3?'<path d="M0 0H60L21 6 9 20 1 42Z M7 5V17L19 5ZM11 21 25 7 45 7 27 9Z" fill-rule="evenodd"/><path d="M12 9 24 10 11 22z" fill="#ffffff88"/>':'<path d="M0 0H46L36 5H15L4 16V35L0 40Z"/><circle cx="7" cy="7" r="2" fill="#181412"/>';
 return ['','r','b','r b'].map(pos=>'<svg class="jewel '+pos+'" viewBox="0 0 62 43" fill="var(--ink)">'+art+'</svg>').join('')+'<svg viewBox="0 0 480 150" preserveAspectRatio="none" fill="none" stroke="var(--ink)" stroke-width=".7"><path d="M6 38V112L30 144H450L474 112V38L450 6H30Z" opacity=".66"/><path fill="var(--ink)" d="M173 1H307L252 4 240 9 228 4Z M173 149H307L252 146 240 141 228 146Z"/><path d="M219 5L240 12 261 5M219 145L240 138 261 145"/></svg>';
}

const limits={art:[0,25],frame:[0,3],badge:[0,3],border:[1,8],radius:[0,40],glow:[0,60],
 opacity:[0,100],shade:[0,100],zoom:[100,300],x:[0,100],y:[0,100]};
function preset(i){
 return {art:i,color:art[i][3],frame:art[i][4],base:'#101621',badge:0,border:2,radius:8,
  glow:18,shine:i<10,sparks:i<10,pulse:false,enter:true,opacity:100,shade:85,
  zoom:100,x:50,y:i===22||i===23?0:i===24?18:50};
}
function node(tag,cls='',text){
 const el=document.createElement(tag);el.className=cls;
 if(text!=null)el.textContent=text;
 return el;
}
function btn(label,fn,cls=''){
 const b=node('button',cls,label);b.onclick=fn;return b;
}
function picture(i,small=false){
 const el=node('div','cloth');
 el.style.backgroundImage='url("assets/collection/'+(small?'small/':'')+art[i][0]+'.webp")';
 if(i<6){
  el.style.backgroundSize='201% 302%';
  el.style.backgroundPosition=(i%2?'99.8%':'0.2%')+' '+[.15,50,99.85][i>>1]+'%';
 }else if(i>=7&&i<=9){
  el.style.backgroundSize='100% 304%';
  el.style.backgroundPosition='50% '+[.35,50,99.65][i-7]+'%';
 }else el.style.backgroundPosition='50% '+preset(i).y+'%';
 return el;
}
function emblem(i){
 const el=node('span','crestIcon');
 el.innerHTML='<svg viewBox="0 0 24 24"><path d="'+badges[i]+'"/></svg>';
 return el;
}
function paint(box,s){
 box.querySelector('.regalia')?.remove();
 box.classList.toggle('personal',!!s);
 box.style.borderRadius=s?s.radius+'px':'';
 if(!s)return;
 const layers=node('div','regalia');
 layers.classList.toggle('floatHud',!!s.floatHud);
 layers.classList.toggle('beatHud',!!s.beatHud);
 layers.setAttribute('aria-hidden','true');
 if(s.enter&&box.classList.contains('hero'))layers.classList.add('arrive');
 layers.style.backgroundColor=s.base;
 layers.style.setProperty('--ink',s.color);
 const image=picture(s.art),shade=node('div','veil');
 image.style.opacity=s.opacity/100;
 shade.style.opacity=s.shade/100;
 if(s.art>=6){
  image.style.transform='scale('+s.zoom/100+')';
  image.style.transformOrigin=s.x+'% '+s.y+'%';
  if(s.art===6||s.art>=10)image.style.backgroundPosition=s.x+'% '+s.y+'%';
 }
 layers.append(image,shade);
 if(s.shine)layers.append(node('div','glint'));
 if(s.sparks){
  const sparks=node('div','embers');
  for(let j=0;j<14;j++){
   const dot=node('i');
   Object.assign(dot.style,{left:j*19%99+'%',top:j*37%100+'%',animationDelay:-j*.57+'s'});
   sparks.append(dot);
  }
  layers.append(sparks);
 }
 const rim=node('div','rim');
 if(s.frame||s.glow){
  rim.innerHTML=edging(s.frame);
  rim.style.boxShadow='inset 0 0 0 '+(s.frame?s.border:0)+'px var(--ink),inset 0 0 '+s.glow+'px '+s.color+'66';
 }
 if(s.pulse)layers.append(node('div','dangerGlow'));
 layers.append(rim);if(s.badge)layers.append(emblem(s.badge-1));
 box.prepend(layers);
}

const names=[
 ['Сталь','Steel'],['Филигрань','Filigree'],['Кристалл','Crystal'],
 ['Корона','Crown'],['Щит','Shield'],['Клинки','Blades'],['Звезда','Star'],
 ['Блик','Shine'],['Искры','Sparks'],['Пульсация','Pulse'],['Появление','Entrance'],['Свечение','Glow'],
 ['Солнечный двор','Sun Court'],['Ледяная клятва','Frostbound'],['Багровая клятва','Crimson Oath'],['Лесная корона','Verdant Crown'],
 ['Парение','Levitation'],['Ритм битвы','Battle rhythm']
];
export function describeItem(i,lang){
 const n=lang==='ru'?0:1;
 return i<26?art[i][1+n]:names[i-26][n];
}
function decode(code){
 const i=code&31;
 return {...preset(i),color:'#ffda8b',frame:((code>>5)&3)|((code>>13)&4),floatHud:!!(code&65536),beatHud:!!(code&131072),badge:(code>>7)&7,
  shine:!!(code&1024),sparks:!!(code&2048),pulse:!!(code&4096),enter:!!(code&8192),glow:code&16384?24:0};
}
function parts(code){
 const s=decode(code),ids=[s.art];
 if(s.frame)ids.push(s.frame<4?25+s.frame:34+s.frame);
 if(s.floatHud)ids.push(42);if(s.beatHud)ids.push(43);
 if(s.badge)ids.push(28+s.badge);
 for(let i=0;i<5;i++)if(code&(1024<<i))ids.push(33+i);
 return ids;
}
export function dress(box,code,hero){
 if(Number.isInteger(code)&&code>=0&&parts(code).every(i=>hero.library?.[i]?.done||hero.unlocked?.includes(i)))paint(box,decode(code));
}
export function rewardPreview(i,lang){
 const sample=node('div','exhibitSample');
   if(i<26)sample.append(picture(i,true));
   else if(i<29||(i>=38&&i<42)){
    const rim=node('div','rim');rim.innerHTML=edging(i<29?i-25:i-34);sample.append(rim);
   }else if(i<33)sample.append(emblem(i-29));
   else{
    const code=i<38?1024<<(i-33):65536<<(i-42);
    const look=decode(code);
    paint(sample,look);
    sample.querySelector('.cloth').remove();
    sample.querySelector('.regalia').style.backgroundColor='transparent';
    sample.append(node('strong','','BLT'));
    if(i===36)sample.classList.add('appearDemo');
   }
 return sample;
}
export function publicItems(ids,lang,size=44){
 const root=node('div','exhibit');
 const labels=lang==='ru'?['Фоны','Рамки','Эмблемы','Эффекты']:['Backgrounds','Frames','Emblems','Effects'];
 const ranges=Array.from({length:Math.min(size,44)},(_,i)=>i<26?0:i<29||i>=38&&i<42?1:i<33?2:3);
 labels.forEach((label,k)=>{
  const owned=ids.filter(i=>ranges[i]===k);
  if(!owned.length)return;
  const grid=node('div','artGrid');
  for(const i of owned){
   const tile=node('div','swatch'),sample=rewardPreview(i,lang);
   tile.append(sample,node('span','itemName',describeItem(i,lang)));
   grid.append(tile);
  }
  root.append(node('h3','',label+' · '+owned.length+' / '+ranges.filter(x=>x===k).length),grid);
 });
 if(!ids.length)root.append(node('p','note',lang==='ru'?'Пока нет открытых предметов':'No items unlocked yet'));
 return root;
}
let draft,group=0;
export function clearDraft(){draft=null;group=0}
export function wardrobe(hero,account,lang,api){
 const t=(ru,en)=>lang==='ru'?ru:en;
 const key=JSON.stringify([account.login,api.slot,hero?.heroId]);
 const library=hero?.library||[],open=i=>!!library[i]?.done;
 const first=library.findIndex((e,i)=>i<26&&e.done);
 if(draft?.key!==key){
  draft={key,mode:0,code:hero?.look>=0?hero.look:Math.max(first,0),saved:hero?.look};
  try{
   const v=JSON.parse(sessionStorage.getItem('blthub.draft15'));
   if(v?.key===key&&v.saved===hero?.look&&Number.isInteger(v.code)&&v.code>=0&&v.code<=262143&&(v.code&31)<26&&((v.code>>7)&7)<5){
    draft.code=v.code;
    if([0,1,2].includes(v.mode))draft.mode=v.mode;
   }
  }catch{}
 }
 else if(draft.saved!==hero?.look){
  if(draft.code===draft.saved||hero?.look===-1)draft.code=hero?.look>=0?hero.look:Math.max(first,0);
  draft.saved=hero?.look;
 }
 const title=i=>describeItem(i,lang);
 function lock(i){
  if(open(i))return '';
  const def=hero?.achievements.find(a=>a.id===library[i]?.id);
  if(!def && i>=library.length)return t('Обнови данные героя','Refresh your character');
  if(!def)return library.length?t('Недоступно','Unavailable'):t('Нужна синхронизация','Sync required');
  const req=def.rules.map(r=>api.ruleName(r)+(r.goal==null?'':' · '+t('сейчас ','now ')+r.now));
  if(def.before)req.unshift(hero.achievements.find(a=>a.id===def.before)?.name);
  return req.filter(Boolean).join(' · ')||def.name;
 }
 const root=node('section','atelier'),tools=node('div','tailor'),gallery=node('div','swatches');
 const preview=node('div','sample'),caption=node('div','sampleName');
 caption.append(node('strong','',hero?.hero||account.name),node('span','',hero?.title||hero?.role||'Twitch'));
 preview.append(caption);
 const head=node('div','lookHead'),name=node('h3');
 head.append(name,btn(t('Мой набор','My design'),()=>{draft.code=hero?.look>=0?hero.look:Math.max(first,0);update()},'original'));
 const feedback=node('div','lookStatus');feedback.setAttribute('role','status');
 const actions=node('div','lookActions');
 const apply=btn(t('Применить в игре и OBS','Apply in game and OBS'),()=>api.equip(draft.code),'choose applyLook');
 actions.append(apply);
 if(hero?.look>=0){
  const reset=btn(t('Снять набор','Unequip'),()=>api.equip(-1),'original');
  reset.disabled=!api.enabled;actions.append(reset);
 }
 const demo=node('div','demo');
 const modes=node('div','hudModes');
 const health=node('div','hudHealth');
 const samples=[t('Карточка','Card'),t('Кричалка','Battle cry'),t('HUD в OBS','OBS HUD')];
 function repaint(){
  const s=decode(draft.code);
  preview.querySelector('.blt-design')?.remove();
  paint(preview,draft.mode===2?null:s);
  if(draft.mode!==2)return;
  const design=node('div','blt-design');
  for(const [name,on] of Object.entries({floatHud:s.floatHud,beatHud:s.beatHud,gleam:s.shine,sparks:s.sparks,pulse:s.pulse,arrive:s.enter,glow:s.glow})){
    if(on)design.classList.add(name)
  }
  for(const id of parts(draft.code).filter(x=>x<33||x>=38&&x<=41)){
   const layer=node('i');
   layer.style.backgroundImage='url("assets/blt-art/'+id+(id<26?'.jpg':'.png')+'")';
   design.append(layer)
  }
  design.append(node('b'),node('em'));preview.prepend(design);
 }
 function mode(i){
  draft.mode=i;saveDraft();repaint();
  preview.classList.toggle('hudExample',i===2);
  caption.lastElementChild.textContent=i===0?hero?.title||hero?.role||'Twitch':i===1?hero?.cries?.find(c=>c.active)?.text||t('Вперёд!','Forward!'):t('Здоровье','Health')+' · 75%';
  [...modes.children].forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
 }
 samples.forEach((v,i)=>modes.append(btn(v,()=>mode(i),'original')));
 preview.append(health);mode(draft.mode);
 demo.append(head,modes,preview,actions,feedback);
 tools.append(node('p','lookHelp',t('Личный HUD действует на карточке в OBS, кричалках, сериях убийств и достижениях. Шапка профиля сохраняется отдельно.','Your HUD appears in OBS, battle cries, streaks and achievements. Save your profile banner separately.')),demo);
 const picks=[];
 function choice(wrap,label,id,mask,value,icon){
  const b=btn('',()=>{draft.code=(draft.code&~mask)|(((mask&(mask-1))===0&&mask>=1024&&(draft.code&mask))?0:value);update()});
  if(icon)b.append(icon);
  b.append(node('span','',label));
  if(id>=0&&!open(id)){b.classList.add('sealed');b.title=lock(id);b.setAttribute('aria-label',label+' · '+lock(id))}
  wrap.append(b);picks.push({b,mask,value});
 }
 for(const [label,start,n,shift] of [[t('Рамка','Frame'),26,7,5],[t('Эмблема','Emblem'),29,4,7],[t('Эффекты','Effects'),33,7,10]]){
  const row=node('div','lookChoices '+(start===26?'frameChoices':'badgeChoices five'));
  tools.append(node('h4','',label),row);
  for(let i=start===33?1:0;i<=n;i++){
   const id=!i?-1:start===26&&i>3?34+i:start===33&&i>5?36+i:start+i-1;
   let icon;
   if(i&&start===26){icon=node('div','rim');icon.innerHTML=edging(i)}
   if(i&&start===29)icon=emblem(i-1);
   const bit=1<<(i>5?10+i:9+i);
   choice(row,i?title(id):t('Нет','None'),id,start===33?bit:start===26?32864:896,start===33?bit:start===26&&i>3?32768|((i-4)<<5):i<<shift,icon);
  }
 }
 const sharing=node('section','shareBox');
 const existing=api.sharing;
 sharing.append(node('h4','',t('Публичный профиль','Public profile')+' · @'+account.login));
 if(hero||existing){
  const link=node('a','',t('Открыть профиль','View profile')+' · '+(existing?.slot||api.slot));
  link.href=profileURL(account.login);link.target='_blank';link.rel='noopener';link.title=t('Откроется в новой вкладке','Opens in a new tab');
  sharing.append(link);
  if(existing?.here&&existing.banner>=0)sharing.append(btn(t('Загрузить шапку','Load banner'),()=>{draft.code=existing.banner;update()},'original'));
 }
 sharing.append(node('p','lookHelp',t('Профиль открыт. По ссылке видны имя героя, класс, уровень, титул, статистика, достижения и открытые предметы выбранной кампании. Данные обновятся при синхронизации.','The link shows your hero name, class, level, title, statistics, achievements and unlocks for the selected campaign. Sync to update them.')));
 const message=node('p','lookStatus');message.setAttribute('role','status');
 const publish=btn((existing?.here?t('Обновить шапку','Update banner'):t('Установить шапку','Set banner'))+' · '+(api.slot||'—'),()=>share('publish',draft.code),'choose');
 const plain=btn(t('Стандартная шапка','Default banner'),()=>share('publish',-1),'original');

 const change=node('div','lookActions');
 change.append(publish);

 if(hero)change.append(plain);
 sharing.append(change,message);tools.append(sharing);
 let sending=false;
 async function share(action,code){
  if(sending)return;
  sending=true;update();
  try{await api.share(action,code)}
  catch{message.textContent=t('Изменение не подтверждено. Обнови кабинет.','Change unconfirmed. Refresh your profile.')}
  finally{sending=false;update()}
 }
 const filters=node('div','artGroups'),grid=node('div','artGrid');
 gallery.append(node('h3','',t('Фоны','Backgrounds')+' · '+library.slice(0,26).filter(x=>x.done).length+' / 26'),filters,grid);
 const groups=t(['Все','Герои','Пейзажи','Классы','TAOM','Открытые'],['All','Heroes','Scenery','Classes','TAOM','Unlocked']);
 groups.forEach((label,i)=>filters.append(btn(label,()=>{group=i;filter()})));
 const tiles=art.map((_,i)=>{
  choice(grid,title(i),i,31,i,picture(i,true));
  const b=grid.lastChild;b.classList.add('swatch');
  if(!open(i))b.append(node('small','',lock(i)));
  return b;
 });
 const blank=node('p','note',t('Пока нет открытых фонов.','No backgrounds unlocked yet.'));gallery.append(blank);
 function filter(){
  [...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(group===i)));
  tiles.forEach((b,i)=>b.hidden=group===5?!open(i):group!==0&&group!==(i<6?1:i<10?2:i<22?3:4));
  blank.hidden=tiles.some(b=>!b.hidden);
 }
 function saveDraft(){
  if(draft?.key===key&&hero)try{sessionStorage.setItem('blthub.draft15',JSON.stringify(draft))}catch{}
 }
 function update(){
  if(draft?.key!==key)return;
  saveDraft();
  const s=decode(draft.code),blocked=parts(draft.code).filter(i=>!open(i));
  name.textContent=title(s.art);
  picks.forEach(({b,mask,value})=>b.setAttribute('aria-pressed',String((draft.code&mask)===value)));
  repaint();
  if(s.enter&&preview.dataset.code!==String(draft.code)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   preview.animate([{opacity:0,transform:'translateY(-25px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
  preview.dataset.code=draft.code;
  const same=hero?.look===draft.code;
  apply.disabled=!api.enabled||!!blocked.length||same||sending;
  apply.textContent=same?t('Сохранено в игре · HUD для OBS','Saved in game · OBS HUD'):t('Применить в игре и OBS','Apply in game and OBS');
  plain.disabled=sending||api.busy;
  publish.disabled=plain.disabled||!hero||!!blocked.length;
  feedback.textContent=!library.length?t('Достижения появятся после получения данных героя.','Waiting for hero achievements.'):
   blocked.length?t('Закрыто · ','Locked · ')+blocked.map(i=>title(i)+' — '+lock(i)).join(' • '):
   !api.enabled&&!api.busy?t('Черновик доступен в этой вкладке. Передача в игру и OBS откроется после подтверждения героя в кампании.','Draft saved in this tab. The active campaign must confirm your hero to enable changes in game and OBS.'):'';
 }
 root.append(tools,gallery);filter();update();return [root];
}
