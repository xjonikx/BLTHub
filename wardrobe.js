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
function loadStyle(key){
 try{
  const data=JSON.parse(localStorage.getItem(key));
  if(!data)return null;
  const s=preset(0);
  for(const [k,v] of Object.entries(s)){
   const value=data[k];
   if(typeof v!==typeof value)return null;
   if(typeof v==='number'&&(!Number.isInteger(value)||value<limits[k][0]||value>limits[k][1]))return null;
   if(typeof v==='string'&&!/^#[a-f0-9]{6}$/i.test(value))return null;
   s[k]=value;
  }
  return s;
 }catch{return null}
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
 if(s.frame){
  rim.innerHTML=edging(s.frame);
  rim.style.boxShadow='inset 0 0 0 '+s.border+'px var(--ink),inset 0 0 '+s.glow+'px '+s.color+'66';
 }
 if(s.pulse)layers.append(node('div','dangerGlow'));
 layers.append(rim,emblem(s.badge));
 box.prepend(layers);
}
const keyFor=account=>'blthub.look.v1.'+account.login.toLowerCase();
let draft,group=0;
export function clearDraft(){draft=null;group=0}
export function dress(box,account){paint(box,loadStyle(keyFor(account)))}
export function wardrobe(hero,account,lang){
 const ru=lang==='ru',t=(a,b)=>ru?a:b;
 const key=keyFor(account);
 const name=i=>art[i][ru?1:2];
 const s=draft??=loadStyle(key)??preset(0);
 const root=node('section','atelier'),tools=node('div','tailor'),gallery=node('div','swatches');
 const preview=node('div','sample'),caption=node('div','sampleName');
 caption.append(node('strong','',hero?.hero||account.name),node('span','',hero?.title||hero?.role||'Twitch'));
 preview.append(caption);
 const head=node('div','lookHead'),title=node('h3');
 head.append(title,btn(t('Стиль из конструктора','Use original style'),()=>{
  Object.assign(s,preset(s.art));update();
 },'original'));
 const feedback=node('div','lookStatus');
 feedback.setAttribute('role','status');
 function save(reset){
  try{
   if(reset){localStorage.removeItem(key);Object.assign(s,preset(0));update()}
   else localStorage.setItem(key,JSON.stringify(s));
   const box=document.querySelector('.hero');
   if(box)dress(box,account);
   feedback.textContent=reset?t('Стандартное оформление восстановлено.','Default appearance restored.'):
    box?t('Карточка героя обновлена.','Hero card updated.'):t('Сохранено. Карточка появится после синхронизации.','Saved. Sync to see your hero card.');
  }catch{feedback.textContent=t('Браузер запретил сохранение.','Storage is blocked by your browser.')}
 }
 const actions=node('div','lookActions');
 actions.append(btn(t('Применить в кабинете','Apply to profile'),()=>save(false),'choose applyLook'),
  btn(t('Вернуть стандартное','Restore default'),()=>save(true),'original'));
 const demo=node('div','demo');
 demo.append(head,preview,actions,feedback);
 tools.append(node('p','lookHelp',t('Меняет карточку героя в этом браузере. Игровые уведомления настраиваются во вкладке «Рамки в игре».','Customize your hero card in this browser. For notifications, use In-game frames.')),demo);
 const inputs=new Map(),choices=[];
 function options(key,label,names){
  const row=node('div','lookChoices '+key+'Choices');
  tools.append(node('h4','',label),row);
  names.forEach((v,i)=>{
   const b=btn(v,()=>{s[key]=i;update()});
   if(key==='badge')b.prepend(emblem(i));
   else if(i){
    const sample=node('div','rim');
    sample.innerHTML=edging(i);b.prepend(sample);
   }
   row.append(b);choices.push([b,key,i]);
  });
 }
 options('frame',t('Рамка','Frame'),t(['Без рамки','Сталь','Филигрань','Кристалл'],['None','Steel','Filigree','Crystal']));
 options('badge',t('Эмблема','Emblem'),t(['Корона','Щит','Клинки','Звезда'],['Crown','Shield','Blades','Star']));
 function field(parent,k,label,kind='range'){
  const wrap=node('label','lookField '+kind),input=node('input'),out=node('output');
  input.type=kind;
  if(kind==='range')[input.min,input.max]=limits[k];
  input.name=k;
  input.oninput=()=>{
   s[k]=kind==='checkbox'?input.checked:kind==='color'?input.value:input.valueAsNumber;
   update();
  };
  wrap.append(node('span','',label),input);
  if(kind==='range')wrap.append(out);
  inputs.set(k,{wrap,input,out});
  parent.append(wrap);
 }
 const fx=node('div','effects');
 tools.append(node('h4','',t('Эффекты','Effects')),fx);
 for(const [k,a,b] of [['shine','Блик','Shine'],['sparks','Искры','Sparks'],['pulse','Пульсация','Pulse'],['enter','Появление','Entrance']])
  field(fx,k,t(a,b),'checkbox');
 const fine=node('details','adjust');
 fine.append(node('summary','',t('Цвета, свечение и положение фона','Colors, glow and framing')));
 const colors=node('div','dyes');fine.append(colors);
 field(colors,'color',t('Акцент','Accent'),'color');field(colors,'base',t('Подложка','Base'),'color');
 for(const [k,a,b] of [['glow','Свечение','Glow'],['border','Толщина рамки','Frame width'],['radius','Скругление','Corners'],
  ['shade','Затемнение','Shading'],['opacity','Яркость фона','Image opacity'],['zoom','Масштаб','Zoom'],['x','По горизонтали','Horizontal'],['y','По вертикали','Vertical']])
  field(fine,k,t(a,b));
 tools.append(fine);
 const filters=node('div','artGroups'),grid=node('div','artGrid');
 gallery.append(node('h3','',t('Фоны','Backgrounds')+' · '+art.length),filters,grid);
 const groups=t(['Все','Герои','Пейзажи','Классы','TAOM'],['All','Heroes','Scenery','Classes','TAOM']);
 groups.forEach((label,i)=>filters.append(btn(label,()=>{group=i;filter()})));
 const tiles=art.map((_,i)=>{
  const b=btn('',()=>{
   const p=preset(i),original=preset(s.art);
   // Follow each illustration's palette until the viewer customizes it.
   const custom=Object.keys(original).some(k=>s[k]!==original[k]);
   Object.assign(s,custom?{art:i,x:p.x,y:p.y,zoom:100}:p);
   update();
  },'swatch');
  b.append(picture(i,true),node('span','',name(i)));
  grid.append(b);return b;
 });
 function filter(){
  [...filters.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(group===i)));
  tiles.forEach((b,i)=>b.hidden=group!==0&&group!==(i<6?1:i<10?2:i<22?3:4));
 }
 function update(){
  title.textContent=name(s.art);feedback.textContent='';
  for(const [k,{input,wrap,out}] of inputs){
   if(input.type==='checkbox')input.checked=s[k];
   else input.value=s[k];
   out.value=s[k]+(limits[k]?.[1]>=100?'%':'');
   wrap.hidden=(['zoom','x','y'].includes(k)&&s.art<6)||(!s.frame&&['glow','border'].includes(k));
   input.disabled=['x','y'].includes(k)&&s.art>=7&&s.art<=9&&s.zoom===100;
  }
  choices.forEach(([b,k,i])=>b.setAttribute('aria-pressed',String(s[k]===i)));
  tiles.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===s.art)));
  paint(preview,s);
  if(s.enter&&(preview.dataset.art!==String(s.art)||!preview.dataset.enter)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   preview.animate([{opacity:0,transform:'translateY(-25px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});
  preview.dataset.art=s.art;preview.dataset.enter=s.enter?'yes':'';
 }
 root.append(tools,gallery);
 filter();update();return [root];
}
