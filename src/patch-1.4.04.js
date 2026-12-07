// 1.4.04 — окно исследований на весь экран, очередь исследований, нормальная навигация по древу.
// • Окно занимает весь экран: слева древо, справа панель «Сейчас / Очередь / Технология».
// • Древо двигается мышью/пальцем (перетаскивание), колесо и щипок — масштаб, кнопки «Вся карта», «+», «−».
// • Клик по плитке — выбрать (справа описание и кнопки). Двойной клик — исследовать сейчас. Shift/Ctrl+клик или ПКМ — в очередь.
// • Очередь: недостающие предыдущие технологии добавляются сами; после окончания исследования следующее включается автоматически,
//   бесконечные технологии (∞) можно ставить в очередь несколько раз (по уровню за раз). Очередь сохраняется вместе с игрой.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const panel=$('researchPanel'),box=$('researchBox'),scroll=$('rScroll'),tree=$('rTree'),head=$('rHead');
if(!panel||!box||!scroll||!tree||!head){console.warn('1.4.04: не найдено окно исследований');return;}
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};

// ——— состояние ———
let techQ=[],selTech=null,fitted=false;
const view={x:20,y:20,s:1};
const validQ=a=>Array.isArray(a)?a.filter(k=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(techs,k)):[];
try{
  const raw=localStorage.getItem(SAVE_KEY),s=raw&&JSON.parse(raw);
  if(s&&s.techQueue)techQ=validQ(s.techQueue);
}catch(e){}

// ——— логика очереди ———
const nameOf=k=>(techs[k]&&techs[k].name)||k;
function cleanQ(){
  // убрать изученное и подтянуть недостающие предыдущие технологии перед теми, кому они нужны
  const out=[];
  const add=(k,pre)=>{
    const t=techs[k];
    if(!t)return;
    if(pre||!t.inf){
      if(lvl(k)>=1||currentTech===k||out.includes(k))return;
    }
    (t.need||[]).forEach(n=>add(n,true));
    out.push(k);
  };
  validQ(techQ).forEach(k=>add(k,false));
  techQ=out;
}
function pickNext(){
  cleanQ();
  const i=techQ.findIndex(k=>techAvailable(k));
  if(i<0)return false;
  currentTech=techQ.splice(i,1)[0];
  return true;
}
function enqueue(k){
  const t=techs[k];if(!t)return;
  if(!t.inf&&(lvl(k)>=1||currentTech===k||techQ.includes(k)))return;
  techQ.push(k);
  cleanQ();
}
function addToQueue(k){
  const before=techQ.length;
  enqueue(k);
  if(techQ.length===before){toast('Уже в очереди или изучено');return;}
  if(!currentTech)pickNext();
  toast('В очереди: '+nameOf(k)+(techQ.length-before>1?' (+'+(techQ.length-before-1)+' предыдущих)':''));
  refreshResearch();
}
function startNow(k){
  if(!techAvailable(k)){toast('Сначала изучи предыдущие технологии');return;}
  if(currentTech&&currentTech!==k&&!techQ.includes(currentTech))techQ.unshift(currentTech);
  const i=techQ.indexOf(k);if(i>=0)techQ.splice(i,1);
  currentTech=k;
  refreshResearch();
}
function removeQ(i){techQ.splice(i,1);refreshResearch();}
function moveUp(i){if(i<1)return;const t=techQ[i];techQ[i]=techQ[i-1];techQ[i-1]=t;refreshResearch();}

const _completeTech=completeTech;
completeTech=function(k){
  _completeTech(k);
  cleanQ();
  if(!currentTech||(techs[k]&&techs[k].inf&&currentTech===k&&techQ.length)){
    if(pickNext())toast('Следующее исследование: '+nameOf(currentTech));
  }
  refreshResearch();
};
const _startGame=startGame;
startGame=function(){_startGame();techQ=[];selTech=null;refreshResearch();};
const _snapshot=snapshot;
snapshot=function(){const s=_snapshot();s.techQueue=techQ.slice();return s;};
const _restoreSave=restoreSave;
restoreSave=function(d){_restoreSave(d);techQ=validQ(d&&d.techQueue);cleanQ();selTech=null;refreshResearch();};

// ——— стили: окно на весь экран ———
const css=document.createElement('style');
css.textContent=`
#researchPanel{background:#0a121a!important;z-index:70!important;align-items:stretch!important;justify-content:stretch!important}
#researchBox{width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important;padding:0!important;display:grid!important;grid-template-columns:1fr 340px;grid-template-rows:auto 1fr;gap:0!important}
#researchBox #rHead{grid-column:1/-1;margin:0!important;padding:10px 14px;background:#0f1a24;border-bottom:2px solid #1f3a2c;flex-wrap:wrap;gap:10px}
#researchBox #rCur{min-width:160px}
.rh-btn,#closeResearch{background:#25384a;border:1px solid #33566e;color:#e8f1ff;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:14px}
#closeResearch{background:#7a3410;border-color:#ffb347}
.rh-btn:hover{background:#34506a}
#researchBox #rScroll{grid-column:1;grid-row:2;overflow:hidden!important;position:relative;cursor:grab;touch-action:none;border:0!important;border-radius:0!important;background:radial-gradient(circle at 50% 40%,#10202c 0%,#0a121a 75%);user-select:none}
#researchBox #rScroll.grab{cursor:grabbing}
#researchBox #rScroll #rTree{position:absolute!important;left:0;top:0;will-change:transform}
#rSide{grid-column:2;grid-row:2;overflow:auto;background:#0d1822;border-left:2px solid #1f3a2c;padding:10px;display:flex;flex-direction:column;gap:12px;color:#e8f1ff;font-size:13px}
#rSide h4{color:#7ee787;font-size:14px;margin-bottom:6px;display:flex;align-items:center;justify-content:space-between;gap:8px}
#rSide h4 small{color:#9fb8c9;font-weight:normal}
.rs-bar{height:8px;background:#0008;border-radius:4px;overflow:hidden;margin-top:6px}
.rs-bar i{display:block;height:100%;width:0;background:#7ee787}
#rQ .rq-it{display:flex;align-items:center;gap:6px;padding:4px 6px;margin-bottom:3px;background:rgba(255,255,255,.06);border-radius:6px;cursor:pointer}
#rQ .rq-it:hover{background:rgba(255,255,255,.12)}
#rQ .rq-ic svg{width:26px;height:26px;display:block}
#rQ .rq-n{flex:1;min-width:0}
#rQ .rq-n small{color:#9fb8c9}
.rq-b,.rs-mini{background:#25384a;border:1px solid #33566e;color:#e8f1ff;border-radius:5px;cursor:pointer;padding:1px 7px;font-size:12px}
.rq-b:hover,.rs-mini:hover{background:#34506a}
.rs-empty{color:#7f95a6;font-size:12px}
#rInfoHost #rTip{position:static!important;width:auto!important;max-width:none!important;pointer-events:auto!important;box-shadow:none!important;margin:0}
.rs-actions{display:flex;gap:6px;margin-top:8px}
.rs-actions button{flex:1;padding:9px 6px;border-radius:8px;border:1px solid #33566e;color:#fff;cursor:pointer;font-size:13px;background:#1d6a3a}
#rAdd{background:#245a8a!important}
.rs-actions button:disabled{opacity:.4;cursor:not-allowed}
.rs-hint{color:#7f95a6;font-size:11.5px;margin-top:6px;line-height:1.4}
.tile .tname{position:absolute;left:-14px;width:100px;top:76px;text-align:center;font-size:11px;line-height:1.1;color:#cfe0ea;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
.tile .qn{position:absolute;left:3px;top:2px;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:#4a7dff;color:#fff;font-size:11px;font-weight:bold;text-align:center;padding:0 3px;pointer-events:none}
@media(max-width:820px){
  #researchBox{grid-template-columns:1fr!important;grid-template-rows:auto 1fr 38vh!important}
  #rSide{grid-column:1;grid-row:3;border-left:0;border-top:2px solid #1f3a2c}
}`;
document.head.appendChild(css);

// ——— правая панель ———
const side=document.createElement('div');
side.id='rSide';
side.innerHTML=
 '<div><h4>Сейчас</h4><div id="rNow" class="rs-empty">ничего не исследуется</div><div class="rs-bar"><i id="rNowBar"></i></div></div>'+
 '<div><h4><span>Очередь <small id="rQCount"></small></span><button class="rs-mini" id="rQClear">очистить</button></h4><div id="rQ"></div></div>'+
 '<div><h4>Технология</h4><div id="rInfoHost"></div><div class="rs-actions"><button id="rGo">▶ Исследовать сейчас</button><button id="rAdd">➕ В очередь</button></div>'+
 '<div class="rs-hint">Клик — выбрать. Двойной клик — исследовать сейчас. Shift/Ctrl+клик или ПКМ — в очередь. Тяни древо, колесо или щипок — масштаб.</div></div>';
box.appendChild(side);
const tip=$('rTip');
if(tip)$('rInfoHost').appendChild(tip);
const rNow=$('rNow'),rNowBar=$('rNowBar'),rQ=$('rQ'),rQCount=$('rQCount'),goBtn=$('rGo'),addBtn=$('rAdd');

// ——— кнопки в шапке ———
const mkBtn=(txt,title,fn)=>{const b=document.createElement('button');b.className='rh-btn';b.textContent=txt;b.title=title;b.onclick=fn;return b;};
const closeBtn=$('closeResearch');
[mkBtn('⌖ Вся карта','Показать всё древо',()=>fit()),mkBtn('＋','Приблизить',()=>zoomAt(center(),1.25)),mkBtn('－','Отдалить',()=>zoomAt(center(),0.8)),mkBtn('◎ К текущему','К текущему исследованию',()=>{if(currentTech)centerOn(currentTech);})]
  .forEach(b=>head.insertBefore(b,closeBtn));

// ——— перемещение и масштаб ———
function apply(){tree.style.transformOrigin='0 0';tree.style.transform='translate('+view.x+'px,'+view.y+'px) scale('+view.s+')';}
function center(){const r=scroll.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};}
function zoomAt(pt,f){
  const r=scroll.getBoundingClientRect(),mx=pt.x-r.left,my=pt.y-r.top;
  const ns=Math.max(0.3,Math.min(2.2,view.s*f)),k=ns/view.s;
  view.x=mx-(mx-view.x)*k;view.y=my-(my-view.y)*k;view.s=ns;apply();
}
function fit(){
  const tw=parseFloat(tree.style.width)||1000,th=parseFloat(tree.style.height)||600,r=scroll.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const s=Math.max(0.3,Math.min(1.3,Math.min((r.width-30)/tw,(r.height-30)/th)));
  view.s=s;view.x=(r.width-tw*s)/2;view.y=(r.height-th*s)/2;apply();
}
function centerOn(k){
  const t=techs[k];if(!t)return;
  const p=techPos(t),r=scroll.getBoundingClientRect();
  view.x=r.width/2-(p.x+TILE/2)*view.s;view.y=r.height/2-(p.y+TILE/2)*view.s;apply();
}
const ptrs=new Map();let drag=null,pinch=0,suppress=false;
const pd=()=>{const a=[...ptrs.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);};
const pm=()=>{const a=[...ptrs.values()];return{x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2};};
scroll.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===1)drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,vx:view.x,vy:view.y,moved:false};
  else if(ptrs.size===2){drag=null;pinch=pd();}
});
scroll.addEventListener('pointermove',e=>{
  const p=ptrs.get(e.pointerId);if(!p)return;
  p.x=e.clientX;p.y=e.clientY;
  if(ptrs.size===2){const d=pd();if(pinch>0)zoomAt(pm(),d/pinch);pinch=d;suppress=true;return;}
  if(drag&&drag.id===e.pointerId){
    const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
    if(!drag.moved&&Math.hypot(dx,dy)>5){drag.moved=true;try{scroll.setPointerCapture(e.pointerId);}catch(_){}scroll.classList.add('grab');}
    if(drag.moved){view.x=drag.vx+dx;view.y=drag.vy+dy;apply();}
  }
});
const endPtr=e=>{
  if(drag&&drag.id===e.pointerId&&drag.moved)suppress=true;
  ptrs.delete(e.pointerId);
  if(ptrs.size<2)pinch=0;
  if(!ptrs.size){drag=null;scroll.classList.remove('grab');setTimeout(()=>{suppress=false;},60);}
};
scroll.addEventListener('pointerup',endPtr);
scroll.addEventListener('pointercancel',endPtr);
scroll.addEventListener('click',e=>{if(suppress){e.stopPropagation();e.preventDefault();}},true);
scroll.addEventListener('wheel',e=>{e.preventDefault();zoomAt({x:e.clientX,y:e.clientY},e.deltaY<0?1.12:1/1.12);},{passive:false});
scroll.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
  if(panel.style.display!=='flex')return;
  if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();closeBtn.click();return;}
  const st=60;
  if(e.key==='ArrowLeft'){view.x+=st;apply();}
  else if(e.key==='ArrowRight'){view.x-=st;apply();}
  else if(e.key==='ArrowUp'){view.y+=st;apply();}
  else if(e.key==='ArrowDown'){view.y-=st;apply();}
},true);

// ——— сборка древа: подписи, события, подсветка ———
const _showTip=showTip,_hideTip=hideTip;
showTip=function(k){_showTip(k);};
hideTip=function(){if(selTech)_showTip(selTech);else _hideTip();};
function select(k){selTech=k;_showTip(k);updateActions();paintTiles();}
const _buildResearch=buildResearch;
buildResearch=function(){
  _buildResearch();
  tree.querySelectorAll('.tile').forEach(el=>{
    const k=el.dataset.k,t=techs[k];
    if(!el.querySelector('.tname')){
      const n=document.createElement('span');n.className='tname';n.textContent=t.name;el.appendChild(n);
    }
    el.onclick=e=>{
      if(e.shiftKey||e.ctrlKey||e.metaKey){addToQueue(k);return;}
      select(k);
    };
    el.ondblclick=()=>{select(k);startNow(k);};
    el.oncontextmenu=e=>{e.preventDefault();addToQueue(k);};
  });
  paintTiles();
};
function paintTiles(){
  tree.querySelectorAll('.tile').forEach(el=>{
    const k=el.dataset.k;
    const first=techQ.indexOf(k),cnt=techQ.filter(q=>q===k).length;
    let b=el.querySelector('.qn');
    if(first>=0){
      if(!b){b=document.createElement('span');b.className='qn';el.appendChild(b);}
      b.textContent=(first+1)+(cnt>1?'×'+cnt:'');
    }else if(b)b.remove();
    el.style.outline=(selTech===k)?'3px solid #ffd166':(first>=0?'3px solid #4a7dff':'');
    el.style.outlineOffset='1px';
  });
}

// ——— правая панель: обновление ———
let qSig='';
function updateActions(){
  const k=selTech,t=k&&techs[k];
  goBtn.disabled=!(t&&techAvailable(k)&&currentTech!==k);
  addBtn.disabled=!t||(!t.inf&&(lvl(k)>=1||currentTech===k||techQ.includes(k)));
  addBtn.textContent=(t&&t.inf)?'➕ В очередь (ещё уровень)':'➕ В очередь';
}
goBtn.onclick=()=>{if(selTech)startNow(selTech);};
addBtn.onclick=()=>{if(selTech)addToQueue(selTech);};
$('rQClear').onclick=()=>{techQ=[];refreshResearch();};
function levelLabel(k,i){
  if(!techs[k].inf)return '';
  let n=lvl(k)+1+(currentTech===k?1:0);
  for(let j=0;j<i;j++)if(techQ[j]===k)n++;
  return ' <small>ур. '+n+'</small>';
}
function renderQueue(){
  rQCount.textContent=techQ.length?'('+techQ.length+')':'';
  if(!techQ.length){rQ.innerHTML='<div class="rs-empty">Пусто. Выбери технологию и нажми «В очередь».</div>';return;}
  rQ.innerHTML=techQ.map((k,i)=>
    '<div class="rq-it" data-i="'+i+'" data-k="'+k+'"><span class="rq-ic">'+(ICONS[techs[k].icon]||'')+'</span>'+
    '<span class="rq-n">'+(i+1)+'. '+techs[k].name+levelLabel(k,i)+(techAvailable(k)?'':' <small>(ждёт)</small>')+'</span>'+
    '<button class="rq-b" data-a="up" title="Выше">▲</button><button class="rq-b" data-a="del" title="Убрать">✕</button></div>').join('');
}
rQ.addEventListener('click',e=>{
  const it=e.target.closest&&e.target.closest('.rq-it');if(!it)return;
  const i=+it.dataset.i,a=e.target.dataset&&e.target.dataset.a;
  if(a==='del'){removeQ(i);return;}
  if(a==='up'){moveUp(i);return;}
  select(it.dataset.k);centerOn(it.dataset.k);
});
function updateNow(){
  if(currentTech&&techs[currentTech]){
    const need=techCost(currentTech),pr=techProg[currentTech]||0;
    rNow.classList.remove('rs-empty');
    rNow.textContent=techs[currentTech].name+(techs[currentTech].inf?' (ур. '+(lvl(currentTech)+1)+')':'')+' — '+pr+' / '+need;
    rNowBar.style.width=Math.min(100,pr/need*100)+'%';
  }else{rNow.classList.add('rs-empty');rNow.textContent='ничего не исследуется';rNowBar.style.width='0%';}
}
const _refreshResearch=refreshResearch;
refreshResearch=function(){
  _refreshResearch();
  const sig=JSON.stringify([techQ,currentTech,Object.keys(lv).map(k=>k+lv[k])]);
  if(sig!==qSig){qSig=sig;renderQueue();}
  updateNow();updateActions();paintTiles();
};

// ——— открытие окна: подогнать вид при первом показе ———
new MutationObserver(()=>{
  if(panel.style.display==='flex'&&!fitted){fitted=true;requestAnimationFrame(()=>{fit();if(currentTech)centerOn(currentTech);});}
}).observe(panel,{attributes:true,attributeFilter:['style']});

// ——— кнопка «Исследования» показывает текущее и очередь ———
const rb=$('researchBtn');
setInterval(()=>{
  if(!rb)return;
  const base='🔬 Исследования';
  let t=base;
  if(currentTech&&techs[currentTech]){
    const need=techCost(currentTech),pr=techProg[currentTech]||0;
    t+=' · '+techs[currentTech].name+' '+Math.floor(pr/need*100)+'%';
  }
  if(techQ.length)t+=' +'+techQ.length;
  if(rb.textContent!==t)rb.textContent=t;
},500);

// при загрузке: если ничего не исследуется, а очередь есть — запустить
cleanQ();
if(!currentTech&&techQ.length)pickNext();
})();
