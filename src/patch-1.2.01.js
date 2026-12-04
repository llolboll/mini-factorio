// Мини-Factorio 1.2.01 — инвентарь, ручная добыча и ручная перекладка предметов.
// Подключается ПОСЛЕ patch-03.js и ПЕРЕД hotbar.js.
// E / У — открыть/закрыть инвентарь. Рука = без инструмента (Q). Постройки пока бесплатные (столбы тоже).
(function(){
'use strict';

const INV_ITEMS=['ironOre','copperOre','coal','wood','ironPlate','copperPlate','gear','wire','circuit','advCircuit','beltPart','inserterPart','sulfur','plastic','redScience','greenScience','blueScience'];
const COLS=10,ROWS=8,MINE_TICKS=45,PUT_TICKS=8;
names.wood='Дерево';
itemColors.wood='#a0703a';
let inv={},held=null,isOpen=false,handDown=false,tabNow='craft';

function loadInv(o){
  inv={};
  INV_ITEMS.forEach(k=>{const v=o&&Number(o[k]);if(Number.isFinite(v)&&v>0)inv[k]=Math.floor(v);});
}
try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));if(s&&s.inv)loadInv(s.inv);}catch(e){}
const add=(k,n)=>{if(!INV_ITEMS.includes(k))return false;inv[k]=(inv[k]||0)+(n||1);return true;};
const fmtN=n=>n>=10000?Math.floor(n/1000)+'k':String(n);

// ——— сохранения ———
const _snapshot=snapshot;
snapshot=function(){const s=_snapshot();s.inv=Object.assign({},inv);return s;};
const _restoreSave=restoreSave;
restoreSave=function(d){_restoreSave(d);loadInv(d&&d.inv);held=null;updateHeld();render();};
const _startGame=startGame;
startGame=function(){_startGame();inv={};held=null;updateHeld();render();};

// ——— иконки предметов (рисуются игровой функцией drawItemIcon и кэшируются) ———
const icons={};
function buildIcons(){
  if(canvas.width<48||canvas.height<48)return;
  INV_ITEMS.forEach(k=>{
    if(icons[k])return;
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
#invPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;width:min(980px,96vw);max-height:92vh;overflow:auto;background:#2d2d2d;border:2px solid #101010;border-radius:6px;box-shadow:0 0 0 100vmax rgba(3,10,16,.55),0 6px 30px #000a;z-index:60;color:#e8e0cc}
#invPanel.open{display:block}
#invPanel .ihead{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:#3a3a3a;border-bottom:2px solid #101010;font-weight:bold;font-size:17px;color:#ffe6c0}
#invPanel .ihead button{background:#b33;border:none;color:#fff;border-radius:4px;padding:4px 10px;cursor:pointer;font-size:15px}
#invPanel .ibody{display:flex;gap:12px;padding:12px;flex-wrap:wrap}
#invPanel .icol{background:#242424;border:2px solid #101010;border-radius:4px;padding:10px;flex:1 1 360px}
#invPanel h4{color:#ffe6c0;font-size:14px;margin-bottom:8px}
#invGrid{display:grid;grid-template-columns:repeat(10,44px);gap:3px;justify-content:center}
.islot{position:relative;width:44px;height:44px;background:#4a4a4a;border:2px solid;border-color:#1b1b1b #6b6b6b #6b6b6b #1b1b1b;display:flex;align-items:center;justify-content:center;cursor:default}
.islot.full{cursor:pointer;background:#58524a}
.islot.full:hover{background:#7a7060}
.islot.sel{outline:2px solid #ffb347}
.islot canvas{width:36px;height:36px;pointer-events:none}
.islot span{position:absolute;right:2px;bottom:0;font-size:12px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
#invTabs{display:flex;gap:4px;margin-bottom:8px}
#invTabs button{background:#4a4a4a;border:2px solid #101010;color:#e8e0cc;padding:6px 12px;cursor:pointer;border-radius:3px 3px 0 0}
#invTabs button.act{background:#c9a35a;color:#201808;font-weight:bold}
#invTab .cats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
#invTab .cat{background:#3a3a3a;border:2px solid #101010;border-radius:4px;text-align:center;padding:14px 4px;font-size:26px;opacity:.55}
#invTab .cat small{display:block;font-size:11px;color:#c8bca0;margin-top:4px}
#invTab p{font-size:13px;line-height:1.5;color:#d6ccb2;margin-bottom:8px}
#heldLabel{position:fixed;display:none;align-items:center;gap:6px;padding:3px 8px;background:rgba(10,20,30,.85);border:1px solid #ffb347;border-radius:6px;font-size:12px;color:#fff;pointer-events:none;z-index:80}
@media(max-width:1000px){#invGrid{grid-template-columns:repeat(8,40px)}.islot{width:40px;height:40px}}`;
document.head.appendChild(css);

const panel=document.createElement('div');
panel.id='invPanel';
panel.innerHTML='<div class="ihead"><span>Персонаж</span><button id="invClose">✕</button></div>'+
'<div class="ibody"><div class="icol"><h4>Инвентарь</h4><div id="invGrid"></div></div>'+
'<div class="icol"><div id="invTabs"><button data-t="craft">Крафт</button><button data-t="char">Персонаж</button><button data-t="log">Логистика</button></div><div id="invTab"></div></div></div>';
document.body.appendChild(panel);
const gridEl=panel.querySelector('#invGrid'),tabEl=panel.querySelector('#invTab');

const hl=document.createElement('div');hl.id='heldLabel';document.body.appendChild(hl);
function updateHeld(){
  if(!held||!(inv[held]>0)){held=null;hl.style.display='none';return;}
  hl.innerHTML='';
  hl.appendChild(iconCanvas(held,26));
  hl.appendChild(document.createTextNode(names[held]+' ×'+inv[held]));
  hl.style.display='flex';
}
window.addEventListener('mousemove',e=>{hl.style.left=(e.clientX+16)+'px';hl.style.top=(e.clientY+16)+'px';});

function render(){
  if(!isOpen)return;
  gridEl.innerHTML='';
  const list=INV_ITEMS.filter(k=>(inv[k]||0)>0);
  for(let i=0;i<COLS*ROWS;i++){
    const s=document.createElement('div'),k=list[i];
    s.className='islot';
    if(k){
      s.classList.add('full');if(held===k)s.classList.add('sel');
      s.title=names[k]+' ×'+inv[k];
      s.appendChild(iconCanvas(k,36));
      const c=document.createElement('span');c.textContent=fmtN(inv[k]);s.appendChild(c);
      s.onclick=()=>pick(k);
    }
    gridEl.appendChild(s);
  }
  panel.querySelectorAll('#invTabs button').forEach(b=>b.classList.toggle('act',b.dataset.t===tabNow));
  if(tabNow==='craft'){
    tabEl.innerHTML='<div class="cats"><div class="cat">🚚<small>Логистика</small></div><div class="cat">🏭<small>Производство</small></div><div class="cat">⚙️<small>Детали</small></div><div class="cat">🔬<small>Наука</small></div></div>'+
      '<p>Ручной крафт появится в следующем патче: здесь будут рецепты всех построек и деталей. Пока постройки бесплатные.</p>';
  }else if(tabNow==='char'){
    tabEl.innerHTML='<p><b>Рука.</b> Сними инструмент (Q). Держа ЛКМ на железе, меди, угле или дереве, ты добываешь по ~1.3 шт/с.</p>'+
      '<p><b>Перекладка.</b> Кликни по предмету в инвентаре — он окажется в руке, затем кликай по печи, сборщику, котлу, лаборатории или складу (держи — кладётся по одному). Руда в пустую печь сама выбирает рецепт.</p>'+
      '<p><b>Забрать.</b> Пустой рукой кликни по машине с готовым предметом, по складу или по конвейеру — предметы перейдут в инвентарь. Q или Esc — убрать предмет из руки.</p>';
  }else{
    tabEl.innerHTML='<p>Строительство сейчас <b>бесплатное и безлимитное</b> (включая столбы). Когда появится крафт, здания будут стоить предметы из инвентаря.</p>';
  }
}
panel.querySelectorAll('#invTabs button').forEach(b=>b.onclick=()=>{tabNow=b.dataset.t;render();});
function openInv(){isOpen=true;buildIcons();panel.classList.add('open');render();}
function closeInv(){isOpen=false;panel.classList.remove('open');}
function toggleInv(){isOpen?closeInv():openInv();}
panel.querySelector('#invClose').onclick=closeInv;
function pick(k){
  setTool(null);
  held=k;
  closeInv();
  updateHeld();
}
setInterval(()=>{updateHeld();if(isOpen)render();},250);

const controls=document.getElementById('controls');
if(controls){
  const b=document.createElement('button');
  b.textContent='🎒';b.title='Инвентарь (E)';b.onclick=toggleInv;
  controls.appendChild(b);
}

window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const tg=e.target&&e.target.tagName;
  if(tg==='INPUT'||tg==='TEXTAREA')return;
  if(e.code==='KeyE'){
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)toggleInv();
    return;
  }
  if(e.code==='Escape'&&isOpen){e.stopImmediatePropagation();closeInv();return;}
  if(held&&!e.repeat&&(e.code==='KeyQ'||e.code==='Escape')){
    e.stopImmediatePropagation();held=null;updateHeld();
  }
},true);

// ——— бесплатные постройки: столбы без расхода дерева ———
const _setTool=setTool;
setTool=function(t){
  if(t){held=null;updateHeld();}
  return _setTool(t);
};

// ——— рука: добыча, перекладка, забор ———
function insertInto(b){
  if(!(inv[held]>0)){held=null;updateHeld();return true;}
  if((b.type==='furnace'||b.type==='efurnace')&&!b.recipe){
    const key=held==='ironOre'?'ironPlate':(held==='copperOre'?'copperPlate':null);
    if(key){b.recipe=key;b.inputs={};b.timer=0;}
  }
  if(hasRecipeUI(b)&&!b.recipe&&b.type==='assembler')return false;
  if(machineAccept(b,held)&&machineInsert(b,held)){
    inv[held]--;
    if(inv[held]<=0){delete inv[held];held=null;}
    updateHeld();
  }
  return true;
}
function takeOut(b){
  let got=false;
  if(b.type==='storage'){
    for(const k in b.stored){
      const v=b.stored[k]||0;
      if(v>0&&add(k,v)){got=true;if(res[k]!==undefined)res[k]=Math.max(0,res[k]-v);}
    }
    if(got)b.stored={};
    return got;
  }
  if(isBeltLike(b)){
    const here=items.filter(i=>i.x===b.x&&i.y===b.y);
    here.forEach(i=>{if(add(i.item,1))got=true;});
    if(got)items=items.filter(i=>!(i.x===b.x&&i.y===b.y));
    return got;
  }
  if(['miner','furnace','efurnace','assembler','refinery'].includes(b.type)){
    let g=0;
    while(b.buffer&&g++<100){
      const it=b.buffer,n=Math.max(1,b.bufCount||1);
      if(!INV_ITEMS.includes(it))break;
      add(it,n);b.buffer=null;b.bufCount=0;got=true;
    }
  }
  return got;
}
function mineAt(x,y){
  const t=grid[y]&&grid[y][x]&&grid[y][x].type;
  if(t==='ironOre'||t==='copperOre'||t==='coal'){add(t,1);return true;}
  if(t==='tree'){
    const w=res.wood;
    chopTree(x,y);
    add('wood',Math.max(1,Math.round(res.wood-w)||1));
    res.wood=w;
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
    if(takeOut(b)){updateHeld();if(isOpen)render();return true;}
    return false;
  }
  return mineAt(x,y);
}
const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(!tool&&handAction(x,y))return;
  return _placeAt(x,y,fromDrag);
};

window.addEventListener('mousedown',e=>{if(e.button===0&&e.target===canvas&&!tool)handDown=true;});
window.addEventListener('mouseup',()=>{handDown=false;});

const _step=step;
step=function(){
  if(res.wood<999)res.wood=999;
  if(handDown&&!tool&&mouseX>=0&&tick%(held?PUT_TICKS:MINE_TICKS)===0)handAction(mouseX,mouseY);
  _step();
};

updateHeld();
})();
