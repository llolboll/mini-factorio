// Мини-Factorio 1.2.02 — крафт, постройки-предметы, стаки по 100, сундук, дерево = 5 дерева.
// Полностью заменяет patch-1.2.01.js. Подключается ПОСЛЕ patch-03.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const STACK=100,SLOTS=80,COLS=10,CHEST_SLOTS=32,MINE_TICKS=45,PUT_TICKS=8,TREE_WOOD=5;
const RAW=['ironOre','copperOre','coal','wood','ironPlate','copperPlate','gear','wire','circuit','advCircuit','beltPart','inserterPart','sulfur','plastic','redScience','greenScience','blueScience'];
const BN={belt:'Конвейер',undergroundBelt:'Подземный конвейер',splitter:'Разделитель',inserter:'Ручной манипулятор',electricInserter:'Электрический манипулятор',longInserter:'Длинный манипулятор',pipe:'Труба',undergroundPipe:'Подземная труба',storage:'Сундук',miner:'Бур',electricMiner:'Электрический бур',furnace:'Печь',electricFurnace:'Электрическая печь',assembler:'Сборщик',lab:'Исследовательский центр',pump:'Насос',boiler:'Котёл',turbine:'Турбина',pumpjack:'Нефтекачалка',refinery:'Нефтезавод'};
const BUILD=Object.keys(BN),BSET=new Set(BUILD);
const ITEMS=RAW.concat(BUILD);
const KIT={miner:3,furnace:3,belt:30,inserter:4,storage:1,assembler:1,lab:1,ironPlate:30,wood:10};
names.wood='Дерево';itemColors.wood='#a0703a';
const nm=k=>names[k]||BN[k]||k;

const R=[
['belt',2,{gear:1,ironPlate:1},.5,'log'],
['undergroundBelt',2,{ironPlate:10,belt:5},1,'log'],
['splitter',1,{circuit:2,ironPlate:4,belt:4},1,'log'],
['inserter',1,{circuit:1,gear:1,ironPlate:1},.5,'log'],
['electricInserter',1,{inserter:1,circuit:1,ironPlate:1},.5,'log'],
['longInserter',1,{inserter:1,gear:1,ironPlate:1},.5,'log'],
['pipe',1,{ironPlate:1},.5,'log'],
['undergroundPipe',2,{pipe:10,ironPlate:5},1,'log'],
['storage',1,{wood:2},.5,'log'],
['furnace',1,{ironPlate:5},.5,'prod'],
['miner',1,{gear:3,ironPlate:3,furnace:1},2,'prod'],
['electricMiner',1,{circuit:3,gear:5,ironPlate:10},2,'prod'],
['electricFurnace',1,{circuit:5,ironPlate:10,furnace:1},2,'prod'],
['assembler',1,{circuit:3,gear:5,ironPlate:9},.5,'prod'],
['lab',1,{circuit:10,gear:10,belt:4},2,'prod'],
['pump',1,{circuit:1,gear:1,pipe:1},.5,'prod'],
['boiler',1,{furnace:1,pipe:4},.5,'prod'],
['turbine',1,{gear:8,pipe:5,ironPlate:10},.5,'prod'],
['pumpjack',1,{gear:5,circuit:5,pipe:10},2,'prod'],
['refinery',1,{gear:10,circuit:10,pipe:10,ironPlate:15},2,'prod'],
['gear',1,{ironPlate:2},.5,'part'],
['wire',2,{copperPlate:1},.5,'part'],
['circuit',1,{ironPlate:1,wire:3},1,'part'],
['beltPart',2,{gear:1,ironPlate:1},.5,'part'],
['inserterPart',1,{circuit:1,gear:1,ironPlate:1},1,'part'],
['advCircuit',1,{circuit:2,plastic:2,wire:4},6,'part'],
['redScience',1,{copperPlate:1,gear:1},5,'sci'],
['greenScience',1,{beltPart:1,inserterPart:1},6,'sci'],
['blueScience',1,{sulfur:1,plastic:1,circuit:1},6,'sci']
].map(([out,n,inn,t,cat])=>({id:out,out,n,in:inn,t,cat}));
const RB={};R.forEach(r=>RB[r.id]=r);

let inv={},held=null,isOpen=false,handDown=false,tabNow='craft',catNow='log',selR=null,queue=[],chestB=null,lastSig='',noRefund=false,pasteWrapped=false;
const outKey=new WeakMap();

// ——— инвентарь: стаки по 100, 80 слотов ———
const slotsOf=o=>ITEMS.reduce((s,k)=>s+Math.ceil((o[k]||0)/STACK),0);
function room(k){
  const c=inv[k]||0,free=Math.max(0,SLOTS-slotsOf(inv));
  return free*STACK+(Math.ceil(c/STACK)*STACK-c);
}
function add(k,n){
  if(!ITEMS.includes(k))return 0;
  const a=Math.max(0,Math.min(n||1,room(k)));
  if(a>0)inv[k]=(inv[k]||0)+a;
  return a;
}
function forceAdd(k,n){if(ITEMS.includes(k)&&n>0)inv[k]=(inv[k]||0)+n;}
function spend(k,n){inv[k]=Math.max(0,(inv[k]||0)-n);if(!inv[k])delete inv[k];}
function loadInv(o){
  inv={};
  ITEMS.forEach(k=>{const v=o&&Number(o[k]);if(Number.isFinite(v)&&v>0)inv[k]=Math.floor(v);});
}
function addKit(){for(const k in KIT)forceAdd(k,KIT[k]);}

// дерево в старом коде (res.wood) теперь лежит в инвентаре
Object.defineProperty(res,'wood',{
  enumerable:true,configurable:true,
  get(){return inv.wood||0;},
  set(v){const n=Math.max(0,Math.floor(Number.isFinite(v)?v:0));if(n>0)inv.wood=n;else delete inv.wood;}
});

try{
  const raw=localStorage.getItem(SAVE_KEY),s=raw&&JSON.parse(raw);
  if(s&&s.inv)loadInv(s.inv);
  if(!s||s.invVer!==2)addKit();
}catch(e){addKit();}

// ——— сохранения ———
const _snapshot=snapshot;
snapshot=function(){
  const s=_snapshot(),o=Object.assign({},inv);
  queue.forEach(q=>{const r=RB[q.id];for(const k in r.in)o[k]=(o[k]||0)+r.in[k];});
  s.inv=o;s.invVer=2;
  return s;
};
const _restoreSave=restoreSave;
restoreSave=function(d){
  _restoreSave(d);
  loadInv(d&&d.inv);
  if(!d||d.invVer!==2)addKit();
  queue=[];held=null;chestB=null;closeChest();updateHeld();render(true);
};
const _startGame=startGame;
startGame=function(){
  _startGame();
  inv={};addKit();queue=[];held=null;closeChest();updateHeld();render(true);
};

// ——— иконки ———
const icons={};
function svgOf(k){
  const e=document.querySelector('.sbtn[data-tool="'+k+'"] svg');
  let s=e?e.outerHTML:(typeof ICONS!=='undefined'?ICONS[k]:null);
  if(s&&s.indexOf('xmlns')<0)s=s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ');
  return s;
}
function buildIcons(){
  if(canvas.width<48||canvas.height<48)return;
  ITEMS.forEach(k=>{
    if(icons[k])return;
    if(BSET.has(k)){
      const s=svgOf(k);if(!s||icons[k]===null)return;
      icons[k]=null;
      const img=new Image();
      img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=48;c.getContext('2d').drawImage(img,0,0,48,48);icons[k]=c;lastSig='';render();};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
      return;
    }
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
    ctx.clearRect(0,0,48,48);
    drawItemIcon(k,24,24,13);
    const c=document.createElement('canvas');c.width=c.height=48;
    c.getContext('2d').drawImage(canvas,0,0,48,48,0,0,48,48);
    icons[k]=c;ctx.restore();
  });
}
function iconCanvas(k,size){
  const c=document.createElement('canvas');c.width=c.height=size;
  if(icons[k])c.getContext('2d').drawImage(icons[k],0,0,48,48,0,0,size,size);
  return c;
}

// ——— интерфейс ———
const css=document.createElement('style');
css.textContent=`
#invPanel,#chestPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;width:min(980px,96vw);max-height:92vh;overflow:auto;background:#2d2d2d;border:2px solid #101010;border-radius:6px;box-shadow:0 0 0 100vmax rgba(3,10,16,.55),0 6px 30px #000a;z-index:60;color:#e8e0cc}
#chestPanel{width:min(560px,96vw);z-index:62}
#invPanel.open,#chestPanel.open{display:block}
.ihead{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#3a3a3a;border-bottom:2px solid #101010;font-weight:bold;font-size:17px;color:#ffe6c0}
.ihead button{background:#b33;border:none;color:#fff;border-radius:4px;padding:4px 10px;cursor:pointer;font-size:15px}
.ibody{display:flex;gap:12px;padding:12px;flex-wrap:wrap}
.icol{background:#242424;border:2px solid #101010;border-radius:4px;padding:10px;flex:1 1 360px}
.icol h4{color:#ffe6c0;font-size:14px;margin-bottom:8px}
.igrid{display:grid;grid-template-columns:repeat(10,44px);gap:3px;justify-content:center}
.cgrid{display:grid;grid-template-columns:repeat(8,44px);gap:3px;justify-content:center;margin-bottom:10px}
.islot{position:relative;width:44px;height:44px;background:#4a4a4a;border:2px solid;border-color:#1b1b1b #6b6b6b #6b6b6b #1b1b1b;display:flex;align-items:center;justify-content:center}
.islot.full{cursor:pointer;background:#58524a}
.islot.full:hover{background:#7a7060}
.islot.sel{outline:2px solid #ffb347}
.islot canvas{width:36px;height:36px;pointer-events:none}
.islot span{position:absolute;right:2px;bottom:0;font-size:12px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
#invTabs{display:flex;gap:4px;margin-bottom:8px}
#invTabs button{background:#4a4a4a;border:2px solid #101010;color:#e8e0cc;padding:6px 12px;cursor:pointer;border-radius:3px 3px 0 0}
#invTabs button.act{background:#c9a35a;color:#201808;font-weight:bold}
#invTab p{font-size:13px;line-height:1.5;color:#d6ccb2;margin-bottom:8px}
.cats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.cat{background:#3a3a3a;border:2px solid #101010;border-radius:4px;text-align:center;padding:10px 4px;font-size:24px;opacity:.7;cursor:pointer}
.cat small{display:block;font-size:11px;color:#c8bca0;margin-top:4px}
.cat.act{opacity:1;outline:2px solid #ffb347}
.rgrid{display:grid;grid-template-columns:repeat(7,44px);gap:3px;margin-bottom:10px;justify-content:center}
.rtile{position:relative;width:44px;height:44px;background:#58524a;border:2px solid;border-color:#7a7060 #1b1b1b #1b1b1b #7a7060;display:flex;align-items:center;justify-content:center;cursor:pointer}
.rtile canvas{width:34px;height:34px;pointer-events:none}
.rtile.no{opacity:.4}
.rtile.lock{opacity:.2;filter:grayscale(1);cursor:not-allowed}
.rtile.sel{outline:2px solid #ffb347}
.rtile span{position:absolute;right:2px;bottom:0;font-size:11px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000;pointer-events:none}
.rdet{background:#333;border:2px solid #101010;border-radius:4px;padding:8px;margin-bottom:10px;font-size:13px}
.rdet b{color:#ffe6c0}
.rdet .li{display:flex;align-items:center;gap:6px;margin-top:3px}
.rdet .li canvas{width:20px;height:20px}
.rdet .ok{color:#7ee787}.rdet .bad{color:#ff6b6b}
.rq{display:flex;gap:3px;flex-wrap:wrap}
.rq .rtile{width:38px;height:38px}
.rq .rtile canvas{width:28px;height:28px}
.rq .bar{position:absolute;left:2px;right:2px;bottom:2px;height:4px;background:#000a}
.rq .bar i{display:block;height:100%;background:#7ee787}
.cbtn2{background:#4a6a8a;border:none;color:#fff;border-radius:4px;padding:5px 10px;cursor:pointer;margin:0 4px 8px 0}
#heldLabel{position:fixed;display:none;align-items:center;gap:6px;padding:3px 8px;background:rgba(10,20,30,.85);border:1px solid #ffb347;border-radius:6px;font-size:12px;color:#fff;pointer-events:none;z-index:80}
#invToast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:rgba(10,20,30,.92);border:1px solid #ffb347;color:#fff;padding:6px 12px;border-radius:8px;font-size:13px;z-index:90;opacity:0;transition:opacity .25s;pointer-events:none}
#hotbar .hslot .hcnt{position:absolute;right:2px;bottom:0;font-size:11px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
@media(max-width:1000px){.igrid{grid-template-columns:repeat(8,40px)}.cgrid{grid-template-columns:repeat(6,40px)}.rgrid{grid-template-columns:repeat(6,40px)}.islot,.rtile{width:40px;height:40px}}`;
document.head.appendChild(css);

const div=(c,h)=>{const d=document.createElement('div');if(c)d.className=c;if(h!==undefined)d.innerHTML=h;return d;};
const panel=div();panel.id='invPanel';
panel.innerHTML='<div class="ihead"><span>Персонаж</span><button id="invClose">✕</button></div>'+
'<div class="ibody"><div class="icol"><h4>Инвентарь</h4><div class="igrid" id="invGrid"></div></div>'+
'<div class="icol"><div id="invTabs"><button data-t="craft">Крафт</button><button data-t="char">Персонаж</button><button data-t="log">Логистика</button></div><div id="invTab"></div></div></div>';
document.body.appendChild(panel);
const gridEl=panel.querySelector('#invGrid'),tabEl=panel.querySelector('#invTab');

const cpanel=div();cpanel.id='chestPanel';
cpanel.innerHTML='<div class="ihead"><span>Сундук</span><button id="chestClose">✕</button></div><div class="ibody"><div class="icol"><h4>Сундук (клик — забрать стак)</h4><div class="cgrid" id="chestGrid"></div><button class="cbtn2" id="chestAll">Забрать всё</button><h4>Инвентарь (клик — положить стак)</h4><div class="cgrid" id="chestInv" style="grid-template-columns:repeat(8,44px)"></div></div></div>';
document.body.appendChild(cpanel);
const chestGrid=cpanel.querySelector('#chestGrid'),chestInv=cpanel.querySelector('#chestInv');

const hl=div();hl.id='heldLabel';document.body.appendChild(hl);
const toastEl=div();toastEl.id='invToast';document.body.appendChild(toastEl);
let toastT=null;
function toast(m){toastEl.textContent=m;toastEl.style.opacity='1';clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.style.opacity='0';},1800);}
function updateHeld(){
  if(!held||!(inv[held]>0)){held=null;hl.style.display='none';return;}
  hl.innerHTML='';
  hl.appendChild(iconCanvas(held,26));
  hl.appendChild(document.createTextNode(nm(held)+' ×'+inv[held]));
  hl.style.display='flex';
}
window.addEventListener('mousemove',e=>{hl.style.left=(e.clientX+16)+'px';hl.style.top=(e.clientY+16)+'px';});

const fmtN=n=>n>=10000?Math.floor(n/1000)+'k':String(n);
function stacksOf(o,order){
  const out=[];
  order.forEach(k=>{const c=o[k]||0;for(let i=0;i*STACK<c;i++)out.push({k,n:Math.min(STACK,c-i*STACK)});});
  return out;
}
function fillGrid(el,stacks,total,onClick,selK){
  el.innerHTML='';
  for(let i=0;i<total;i++){
    const s=div('islot'),st=stacks[i];
    if(st){
      s.classList.add('full');if(selK&&selK===st.k)s.classList.add('sel');
      s.title=nm(st.k)+' ×'+st.n;
      s.appendChild(iconCanvas(st.k,36));
      const c=document.createElement('span');c.textContent=fmtN(st.n);s.appendChild(c);
      s.onclick=()=>onClick(st);
    }
    el.appendChild(s);
  }
}

// ——— крафт ———
const unlocked=r=>BSET.has(r.out)?toolUnlocked(r.out):!(recipeLocked[r.out]&&lvl(recipeLocked[r.out])<1);
const canCraft=r=>unlocked(r)&&Object.keys(r.in).every(k=>(inv[k]||0)>=r.in[k]);
function enqueue(r,n){
  let c=0;
  for(let i=0;i<n&&queue.length<30;i++){
    if(!canCraft(r))break;
    for(const k in r.in)spend(k,r.in[k]);
    queue.push({id:r.id,t:r.t*TPS});c++;
  }
  if(!c)toast(unlocked(r)?'Не хватает материалов':'Рецепт закрыт исследованием');
  render(true);
}
function cancelQ(i){
  const q=queue[i];if(!q)return;
  const r=RB[q.id];for(const k in r.in)forceAdd(k,r.in[k]);
  queue.splice(i,1);render(true);
}
function ingText(r){return Object.keys(r.in).map(k=>nm(k)+' ×'+r.in[k]).join(', ');}
function renderCraft(){
  tabEl.innerHTML='';
  const cats=[['log','🚚','Логистика'],['prod','🏭','Производство'],['part','⚙️','Детали'],['sci','🔬','Наука']];
  const cb=div('cats');
  cats.forEach(([id,e,n])=>{const d=div('cat'+(catNow===id?' act':''),e+'<small>'+n+'</small>');d.onclick=()=>{catNow=id;render(true);};cb.appendChild(d);});
  tabEl.appendChild(cb);
  const g=div('rgrid');
  R.filter(r=>r.cat===catNow).forEach(r=>{
    const t=div('rtile '+(!unlocked(r)?'lock':(canCraft(r)?'ok':'no'))+(selR===r.id?' sel':''));
    t.title=nm(r.out)+(r.n>1?' ×'+r.n:'')+': '+ingText(r)+' — '+r.t+' с';
    t.appendChild(iconCanvas(r.out,34));
    if(r.n>1){const s=document.createElement('span');s.textContent='×'+r.n;t.appendChild(s);}
    t.onclick=e=>{selR=r.id;enqueue(r,e.shiftKey?5:1);};
    g.appendChild(t);
  });
  tabEl.appendChild(g);
  const r=selR&&RB[selR];
  if(r){
    const d=div('rdet');
    d.innerHTML='<b>'+nm(r.out)+(r.n>1?' ×'+r.n:'')+'</b> · '+r.t+' с'+(unlocked(r)?'':' · 🔒 нужно исследование');
    for(const k in r.in){
      const have=inv[k]||0,li=div('li');
      li.appendChild(iconCanvas(k,20));
      const sp=document.createElement('span');sp.className=have>=r.in[k]?'ok':'bad';
      sp.textContent=nm(k)+': '+have+' / '+r.in[k];li.appendChild(sp);d.appendChild(li);
    }
    d.appendChild(div('', '<small>Клик — скрафтить 1, Shift+клик — 5</small>'));
    tabEl.appendChild(d);
  }
  if(queue.length){
    tabEl.appendChild(div('', '<small>Очередь (клик — отменить):</small>'));
    const q=div('rq');
    queue.forEach((it,i)=>{
      const rr=RB[it.id],t=div('rtile');
      t.title=nm(rr.out);t.appendChild(iconCanvas(rr.out,28));
      if(i===0){const b=div('bar','<i style="width:'+Math.round((1-it.t/(rr.t*TPS))*100)+'%"></i>');t.appendChild(b);}
      t.onclick=()=>cancelQ(i);
      q.appendChild(t);
    });
    tabEl.appendChild(q);
  }
}
function renderTab(){
  panel.querySelectorAll('#invTabs button').forEach(b=>b.classList.toggle('act',b.dataset.t===tabNow));
  if(tabNow==='craft')renderCraft();
  else if(tabNow==='char'){
    tabEl.innerHTML='<p><b>Рука.</b> Сними инструмент (Q). Держа ЛКМ на железе, меди или угле, ты добываешь ~1.3 шт/с. Клик по дереву ломает его и даёт 5 дерева.</p>'+
      '<p><b>Стаки.</b> В слоте до 100 предметов, всего 80 слотов. При переполнении добыча и забор из машин останавливаются.</p>'+
      '<p><b>Перекладка.</b> Клик по ресурсу — он в руке; кликай по печи, сборщику, котлу, лаборатории или сундуку (держи — по одному). Пустой рукой клик по машине забирает продукцию, по сундуку — открывает его. Q/Esc — убрать из руки.</p>';
  }else{
    tabEl.innerHTML='<p><b>Постройки — предметы.</b> Скрафти постройку — она появится в инвентаре; клик по ней выбирает инструмент. Поставил — потрачен 1 предмет, сломал — вернулся.</p>'+
      '<p><b>Столбы</b> по-прежнему стоят 1 дерево из инвентаря.</p>'+
      '<p><b>Сундук</b> вмещает 32 стака. Манипуляторы могут и класть в него, и брать из него.</p>';
  }
}
function renderInv(){
  fillGrid(gridEl,stacksOf(inv,ITEMS),SLOTS,pick,held);
}
function renderChest(){
  if(!chestB)return;
  const st=chestB.stored||{};
  const ks=Object.keys(st).filter(k=>st[k]>0).sort((a,b)=>ITEMS.indexOf(a)-ITEMS.indexOf(b));
  fillGrid(chestGrid,stacksOf(st,ks),CHEST_SLOTS,s=>chestTake(s.k,STACK));
  fillGrid(chestInv,stacksOf(inv,ITEMS),SLOTS,s=>chestPut(s.k));
}
function render(force){
  const sg=JSON.stringify([isOpen,inv,queue.map(q=>q.id+Math.floor(q.t/6)),tabNow,catNow,selR,held,lv,chestB&&chestB.stored,!!chestB]);
  if(!force&&sg===lastSig)return;
  lastSig=sg;
  if(isOpen){renderInv();renderTab();}
  if(chestB)renderChest();
}
panel.querySelectorAll('#invTabs button').forEach(b=>b.onclick=()=>{tabNow=b.dataset.t;render(true);});
function openInv(){closeChest();isOpen=true;buildIcons();panel.classList.add('open');render(true);}
function closeInv(){isOpen=false;panel.classList.remove('open');}
function toggleInv(){(isOpen||chestB)?(closeInv(),closeChest()):openInv();}
panel.querySelector('#invClose').onclick=closeInv;

function pick(s){
  const k=s.k;
  if(BSET.has(k)){setTool(k);closeInv();return;}
  setTool(null);held=k;closeInv();updateHeld();
}

// ——— сундук ———
const chestSlots=st=>Object.values(st).reduce((s,v)=>s+Math.ceil(v/STACK),0);
function chestRoom(b,k){
  const st=b.stored||{},c=st[k]||0,free=Math.max(0,CHEST_SLOTS-chestSlots(st));
  return free*STACK+(Math.ceil(c/STACK)*STACK-c);
}
function openChest(b){closeInv();chestB=b;buildIcons();cpanel.classList.add('open');render(true);}
function closeChest(){chestB=null;cpanel.classList.remove('open');}
function chestTake(k,n){
  if(!chestB)return;
  const st=chestB.stored,have=st[k]||0,a=Math.min(n,have,room(k));
  if(a<=0){toast(room(k)<=0?'Инвентарь полон':'Пусто');return;}
  add(k,a);st[k]-=a;if(st[k]<=0)delete st[k];
  if(res[k]!==undefined)res[k]=Math.max(0,res[k]-a);
  render(true);
}
function chestPut(k){
  if(!chestB)return;
  const a=Math.min(inv[k]||0,STACK,chestRoom(chestB,k));
  if(a<=0){toast('В сундуке нет места');return;}
  chestB.stored[k]=(chestB.stored[k]||0)+a;spend(k,a);
  if(res[k]!==undefined&&k!=='wood')res[k]+=a;
  render(true);
}
cpanel.querySelector('#chestClose').onclick=closeChest;
cpanel.querySelector('#chestAll').onclick=()=>{
  if(!chestB)return;
  Object.keys(chestB.stored).forEach(k=>{let g=0;while((chestB.stored[k]||0)>0&&room(k)>0&&g++<200)chestTake(k,STACK);});
};

// сундук для манипуляторов: можно и класть, и брать; нефтезавод тоже можно разгружать
const _machineAccept=machineAccept;
machineAccept=function(b,item){
  if(b.type==='storage'){
    const st=b.stored||(b.stored={});
    return (st[item]||0)%STACK!==0||chestSlots(st)<CHEST_SLOTS;
  }
  return _machineAccept(b,item);
};
const _machineOutput=machineOutput;
machineOutput=function(b){
  if(b.type==='storage'){
    for(const k in b.stored)if(b.stored[k]>0){outKey.set(b,k);return k;}
    return null;
  }
  if(b.type==='refinery')return b.buffer||null;
  return _machineOutput(b);
};
const _machineTake=machineTake;
machineTake=function(b){
  if(b.type==='storage'){
    let k=outKey.get(b);
    if(!k||!(b.stored[k]>0))k=Object.keys(b.stored).find(x=>b.stored[x]>0);
    if(!k)return null;
    b.stored[k]--;if(b.stored[k]<=0)delete b.stored[k];
    if(res[k]!==undefined&&k!=='wood')res[k]=Math.max(0,res[k]-1);
    return k;
  }
  return _machineTake(b);
};

// ——— клавиши ———
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const tg=e.target&&e.target.tagName;
  if(tg==='INPUT'||tg==='TEXTAREA')return;
  if(e.code==='KeyE'){
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)toggleInv();
    return;
  }
  if(e.code==='Escape'&&(isOpen||chestB)){e.stopImmediatePropagation();closeInv();closeChest();return;}
  if(held&&!e.repeat&&(e.code==='KeyQ'||e.code==='Escape')){
    e.stopImmediatePropagation();held=null;updateHeld();
  }
},true);
const controls=document.getElementById('controls');
if(controls){
  const b=document.createElement('button');
  b.textContent='🎒';b.title='Инвентарь (E)';b.onclick=toggleInv;
  controls.appendChild(b);
}

const _setTool=setTool;
setTool=function(t){
  if(t){held=null;updateHeld();}
  return _setTool(t);
};

// ——— рука ———
function insertInto(b){
  if(!(inv[held]>0)){held=null;updateHeld();return true;}
  if((b.type==='furnace'||b.type==='efurnace')&&!b.recipe){
    const key=held==='ironOre'?'ironPlate':(held==='copperOre'?'copperPlate':null);
    if(key){b.recipe=key;b.inputs={};b.timer=0;}
  }
  if(hasRecipeUI(b)&&!b.recipe&&b.type==='assembler')return false;
  if(machineAccept(b,held)&&machineInsert(b,held)){
    spend(held,1);
    if(!inv[held])held=null;
    updateHeld();
  }
  return true;
}
function takeOut(b){
  let got=false;
  if(isBeltLike(b)){
    const keep=[];
    items.forEach(i=>{
      if(i.x===b.x&&i.y===b.y&&room(i.item)>0&&add(i.item,1))got=true;else keep.push(i);
    });
    if(got)items=keep;
    return got;
  }
  if(['miner','furnace','efurnace','assembler','refinery'].includes(b.type)){
    while(b.buffer){
      const it=b.buffer,n=Math.max(1,b.bufCount||1),a=ITEMS.includes(it)?Math.min(n,room(it)):0;
      if(a<=0){toast('Инвентарь полон');break;}
      add(it,a);got=true;
      if(a<n){b.bufCount=n-a;break;}
      b.buffer=null;b.bufCount=0;
    }
  }
  return got;
}
function mineAt(x,y){
  const t=grid[y]&&grid[y][x]&&grid[y][x].type;
  if(t==='ironOre'||t==='copperOre'||t==='coal'){
    if(add(t,1)<1){toast('Инвентарь полон');return true;}
    return true;
  }
  if(t==='tree'){
    if(room('wood')<TREE_WOOD){toast('Инвентарь полон');return true;}
    const w=inv.wood||0;
    chopTree(x,y);
    inv.wood=w+TREE_WOOD;
    return true;
  }
  return false;
}
function handAction(x,y){
  if(x<0||y<0||x>=W||y>=H)return false;
  const b=buildingAt(x,y);
  if(held){
    if(b)return insertInto(b);
    return true;
  }
  if(b){
    if(b.type==='storage'){openChest(b);return true;}
    if(takeOut(b)){updateHeld();render(true);return true;}
    return false;
  }
  return mineAt(x,y);
}

// ——— постройки тратят предметы из инвентаря ———
const _canPlace=canPlace;
canPlace=function(t,x,y){
  if(BSET.has(t)&&!((inv[t]||0)>0))return false;
  return _canPlace(t,x,y);
};
const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(!tool){if(handAction(x,y))return;return _placeAt(x,y,fromDrag);}
  if(BSET.has(tool)){
    const nb=buildings.length,nu=underground.length;
    _placeAt(x,y,fromDrag);
    let placed=(buildings.length-nb)+(underground.length-nu);
    if(placed>0){if(tool==='splitter')placed=Math.ceil(placed/2);spend(tool,placed);}
    return;
  }
  return _placeAt(x,y,fromDrag);
};
const toolOf=b=>(b.type==='pumpjack'||b.type==='refinery')?b.type:toolOfBuilding(b);
const _removeBuilding=removeBuilding;
removeBuilding=function(b){
  let t=null,n=1;
  if(!noRefund){t=toolOf(b);if(b.type==='ubelt'&&b.partner)n=2;}
  _removeBuilding(b);
  if(t&&BSET.has(t))forceAdd(t,n);
};
const _removeAt=removeAt;
removeAt=function(x,y){
  const hadB=buildingAt(x,y),u=!hadB&&undergroundAt(x,y);
  _removeAt(x,y);
  if(u&&!undergroundAt(x,y))forceAdd('undergroundPipe',1);
};

// вставка области (copy-paste.js грузится позже) тоже тратит предметы
function wrapPaste(){
  if(pasteWrapped||typeof window.pasteAt!=='function')return;
  pasteWrapped=true;
  const _p=window.pasteAt;
  window.pasteAt=function(cx,cy){
    const before=new Set(buildings),ub=underground.length;
    _p(cx,cy);
    const added=buildings.filter(b=>!before.has(b)),need={};
    added.forEach(b=>{const t=toolOf(b);if(BSET.has(t))need[t]=(need[t]||0)+(t==='splitter'?.5:1);});
    const nu=underground.length-ub;
    if(nu>0)need.undergroundPipe=(need.undergroundPipe||0)+nu;
    for(const t in need)need[t]=Math.ceil(need[t]);
    if(Object.keys(need).every(t=>(inv[t]||0)>=need[t])){
      for(const t in need)spend(t,need[t]);
    }else{
      noRefund=true;
      added.forEach(b=>{if(buildings.includes(b))removeBuilding(b);});
      noRefund=false;
      underground.length=ub;pipeDirty=true;
      toast('Не хватает построек в инвентаре');
    }
  };
}

window.addEventListener('mousedown',e=>{if(e.button===0&&e.target===canvas&&!tool)handDown=true;});
window.addEventListener('mouseup',()=>{handDown=false;});

const _step=step;
step=function(){
  if(handDown&&!tool&&mouseX>=0&&mouseY>=0&&tick%(held?PUT_TICKS:MINE_TICKS)===0){
    if(held||!buildingAt(mouseX,mouseY))handAction(mouseX,mouseY);
  }
  if(queue.length){
    const q=queue[0];
    if(--q.t<=0){queue.shift();const r=RB[q.id];forceAdd(r.out,r.n);updateHeld();}
  }
  _step();
};

setInterval(()=>{
  wrapPaste();
  updateHeld();
  render();
  document.querySelectorAll('#hotbar .hslot[data-tool]').forEach(s=>{
    const t=s.dataset.tool;
    if(!BSET.has(t)&&t!=='pole')return;
    let c=s.querySelector('.hcnt');
    if(!c){c=document.createElement('span');c.className='hcnt';s.appendChild(c);}
    const n=t==='pole'?(inv.wood||0):(inv[t]||0);
    c.textContent=n;c.style.color=n>0?'#fff':'#ff6b6b';
  });
},250);

updateHeld();
})();
