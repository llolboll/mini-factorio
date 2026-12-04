// Мини-Factorio 1.2.06 — все предметы (руда, пластины, дерево, детали, наука) показываются как inline-SVG,
// точно так же, как постройки. Никаких подписей в слотах, иконки видны сразу.
// Полностью заменяет patch-1.2.05.js. Подключается ПОСЛЕ patch-03.js и ПЕРЕД hotbar.js.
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

const CAT={ironOre:'ore',copperOre:'ore',coal:'ore',wood:'ore',ironPlate:'plate',copperPlate:'plate',gear:'part',wire:'part',circuit:'part',advCircuit:'part',beltPart:'part',inserterPart:'part',sulfur:'part',plastic:'part',redScience:'sci',greenScience:'sci',blueScience:'sci'};
const catOf=k=>CAT[k]||'build';
const CATN={ore:'Ресурс',plate:'Пластина',part:'Деталь',sci:'Наука',build:'Постройка'};
const CATC={ore:'#b0803a',plate:'#9fb4c8',part:'#d9b04a',sci:'#4a7dff',build:'#4aa3d8'};

// ——— SVG-иконки всех предметов (в том же стиле и том же виде, что иконки построек) ———
const SVGH='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">';
const oreSvg=(a,b,c)=>SVGH+'<path d="M3 23l3-7 6-1 3 5-2 7H5z" fill="'+a+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M15 26l2-9 6-3 6 5-1 7z" fill="'+b+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M8 14l3-8 8-1 4 7-5 5H11z" fill="'+c+'" stroke="#1a1f25" stroke-width="1.5"/><path d="M12 9l3-1.5" stroke="#fff" stroke-opacity=".6" stroke-width="2"/></svg>';
const slab=(y,t,f,s)=>'<path d="M4 '+y+'l5-4h19l-5 4z" fill="'+t+'" stroke="#1a1f25" stroke-width="1"/><path d="M4 '+y+'h19v3H4z" fill="'+f+'" stroke="#1a1f25" stroke-width="1"/><path d="M23 '+y+'l5-4v3l-5 4z" fill="'+s+'" stroke="#1a1f25" stroke-width="1"/>';
const plateSvg=(t,f,s)=>SVGH+slab(25,t,f,s)+slab(19,t,f,s)+slab(13,t,f,s)+'</svg>';
function gearSvg(){
  const p=[];
  for(let i=0;i<8;i++){const a=i*Math.PI/4;[[-.2,.76],[-.13,1],[.13,1],[.2,.76]].forEach(([da,k])=>p.push((16+Math.cos(a+da)*13*k).toFixed(1)+','+(16+Math.sin(a+da)*13*k).toFixed(1)));}
  return SVGH+'<polygon points="'+p.join(' ')+'" fill="#e0b850" stroke="#5a4510" stroke-width="1.5"/><circle cx="16" cy="16" r="4.5" fill="#1c2832"/></svg>';
}
const dia=(x,y,h,fill)=>'<path d="M'+x+' '+(y-h)+'L'+(x+h*.65)+' '+y+'L'+x+' '+(y+h*.7)+'L'+(x-h*.65)+' '+y+'Z" fill="'+fill+'" stroke="#8a7a10" stroke-width="1.3"/>';
const flask=c=>SVGH+'<path d="M12 4h8M13.5 4v8L6 25a2.5 2.5 0 0 0 2.2 3.5h15.6A2.5 2.5 0 0 0 26 25l-7.5-13V4" fill="#17242e" stroke="#bfe9d0" stroke-width="2"/><path d="M8.2 21.5h15.6l2.2 3.5a2.5 2.5 0 0 1-2.2 3.5H8.2A2.5 2.5 0 0 1 6 25z" fill="'+c+'" stroke="none"/><circle cx="14" cy="23.5" r="1.6" fill="#fff" fill-opacity=".7"/><circle cx="19.5" cy="25.5" r="1.1" fill="#fff" fill-opacity=".7"/></svg>';
const pcb=(col,edge,chip,extra)=>SVGH+'<rect x="4" y="4" width="24" height="24" rx="2" fill="'+col+'" stroke="'+edge+'" stroke-width="1.5"/><path d="M8 11h7v8M24 22h-6v-6" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/><rect x="12" y="13" width="9" height="8" fill="'+chip+'"/><circle cx="8" cy="23" r="1.5" fill="#ffd166"/><circle cx="24" cy="8" r="1.5" fill="#ffd166"/>'+(extra||'')+'</svg>';
const SV={
  ironOre:oreSvg('#7d8a99','#8f9cab','#aab8c8'),
  copperOre:oreSvg('#b8662f','#c8733f','#e0955f'),
  coal:oreSvg('#25272a','#32353a','#4a4f55'),
  wood:SVGH+'<rect x="3" y="17" width="20" height="9" rx="2" fill="#8a5a2b" stroke="#4a2d12" stroke-width="1.5"/><path d="M5 23h16" stroke="#6e451f" stroke-width="2"/><ellipse cx="23" cy="21.5" rx="3.5" ry="4.5" fill="#e0b878" stroke="#4a2d12" stroke-width="1.5"/><ellipse cx="23" cy="21.5" rx="1.5" ry="2.2" stroke="#8a5a2b"/><rect x="7" y="6" width="20" height="9" rx="2" fill="#a06a35" stroke="#4a2d12" stroke-width="1.5"/><path d="M9 12h16" stroke="#7a4a22" stroke-width="2"/><ellipse cx="27" cy="10.5" rx="3" ry="4.5" fill="#e0b878" stroke="#4a2d12" stroke-width="1.5"/><ellipse cx="27" cy="10.5" rx="1.3" ry="2.2" stroke="#8a5a2b"/></svg>',
  ironPlate:plateSvg('#dfe6ee','#9aa8b6','#7a8794'),
  copperPlate:plateSvg('#f0a468','#c47a3c','#9a5a2c'),
  gear:gearSvg(),
  wire:SVGH+'<circle cx="16" cy="16" r="12" fill="#d9894a" stroke="#6a3a10" stroke-width="1.5"/><path d="M7 16a9 9 0 0 1 9-9M10 20a7 7 0 0 0 12 0" stroke="#f0b27a" stroke-width="1.5"/><circle cx="16" cy="16" r="4" fill="#2b1a0c" stroke="#6a3a10"/></svg>',
  circuit:pcb('#3fae5a','#1e5a2e','#1d3a24'),
  advCircuit:pcb('#c0394b','#5a1420','#1d1d2a','<rect x="19" y="6" width="5" height="5" fill="#4a7dff"/>'),
  beltPart:SVGH+'<rect x="3" y="9" width="26" height="14" rx="3" fill="#d6a62a" stroke="#5a4208" stroke-width="1.5"/><rect x="6" y="13" width="20" height="6" fill="#2b2f33"/><path d="M13 13l4 3-4 3" stroke="#ffb347" stroke-width="2"/></svg>',
  inserterPart:SVGH+'<path d="M6 26L16 15l10-9" stroke="#c8742a" stroke-width="4"/><circle cx="26" cy="6" r="3" fill="#f2c01e" stroke="#7a5a08"/><circle cx="6" cy="26" r="3.5" fill="#6a6f75" stroke="#1b2229"/></svg>',
  sulfur:SVGH+dia(9,21,7,'#e8dc3a')+dia(22,22,6,'#f4ea5a')+dia(15,12,9,'#f6ee6a')+'</svg>',
  plastic:SVGH+'<rect x="3" y="21" width="20" height="7" rx="1.5" fill="#f4f4f4" stroke="#7a7a7a" stroke-width="1.3"/><rect x="9" y="13" width="20" height="7" rx="1.5" fill="#ececec" stroke="#7a7a7a" stroke-width="1.3"/><rect x="4" y="5" width="20" height="7" rx="1.5" fill="#fafafa" stroke="#7a7a7a" stroke-width="1.3"/><path d="M6 8h8M11 16h8M5 24h8" stroke="#8fb0ff" stroke-width="1.6"/></svg>',
  redScience:flask('#e0434d'),
  greenScience:flask('#4cc45a'),
  blueScience:flask('#4a7dff')
};

// внутриигровые предметы на конвейерах для новых ресурсов (canvas)
function pcbG(g,cx,cy,r,col,edge,chip){
  g.fillStyle=col;g.strokeStyle=edge;g.lineWidth=1.6;g.fillRect(cx-r,cy-r,r*2,r*2);g.strokeRect(cx-r,cy-r,r*2,r*2);
  g.fillStyle=chip;g.fillRect(cx-r*.35,cy-r*.25,r*.7,r*.6);
}
function flaskG(g,cx,cy,r,col){
  g.lineJoin='round';
  g.beginPath();g.moveTo(cx-r*.28,cy-r);g.lineTo(cx+r*.28,cy-r);g.lineTo(cx+r*.28,cy-r*.3);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.lineTo(cx-r*.28,cy-r*.3);g.closePath();
  g.fillStyle='rgba(20,36,46,.9)';g.fill();
  g.beginPath();g.moveTo(cx-r*.62,cy+r*.2);g.lineTo(cx+r*.62,cy+r*.2);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.closePath();g.fillStyle=col;g.fill();
  g.strokeStyle='#cfe8e0';g.lineWidth=1.8;g.stroke();
}
function drawItem(g,k,cx,cy,r){
  g.save();g.lineJoin='round';g.lineCap='round';
  if(k==='wood'){
    [[-.85,.1],[-.65,-.62]].forEach(([a,b])=>{
      const x=cx+r*a,y=cy+r*b,w=r*1.35,h=r*.62;
      g.fillStyle='#8a5a2b';g.fillRect(x,y,w,h);g.strokeStyle='#4a2d12';g.lineWidth=1.5;g.strokeRect(x,y,w,h);
      g.beginPath();g.ellipse(x+w,y+h/2,h*.3,h/2,0,0,Math.PI*2);g.fillStyle='#e0b878';g.fill();g.stroke();
    });
  }else if(k==='advCircuit'){pcbG(g,cx,cy,r*.9,'#c0394b','#5a1420','#1d1d2a');}
  else if(k==='blueScience'){flaskG(g,cx,cy,r,'#4a7dff');}
  else if(k==='sulfur'){
    [[-.5,.3,.55],[.45,.4,.5],[0,-.25,.7]].forEach(([a,b,s])=>{
      const x=cx+r*a,y=cy+r*b,h=r*s;
      g.beginPath();g.moveTo(x,y-h);g.lineTo(x+h*.6,y);g.lineTo(x,y+h*.6);g.lineTo(x-h*.6,y);g.closePath();
      g.fillStyle='#f0e440';g.fill();g.strokeStyle='#8a7a10';g.lineWidth=1.4;g.stroke();
    });
  }else if(k==='plastic'){
    [[-.45,.35],[.3,.1],[-.2,-.5]].forEach(([a,b])=>{
      const x=cx+r*a-r*.55,y=cy+r*b-r*.2,w=r*1.1,h=r*.5;
      g.fillStyle='#f4f4f4';g.fillRect(x,y,w,h);g.strokeStyle='#8a8a8a';g.lineWidth=1.4;g.strokeRect(x,y,w,h);
    });
  }
  g.restore();
}
const NEWI=new Set(['wood','sulfur','plastic','advCircuit','blueScience']);
const _drawItemIcon=drawItemIcon;
drawItemIcon=function(item,cx,cy,r){
  if(NEWI.has(item)){ctx.save();ctx.lineWidth=1;drawItem(ctx,item,cx,cy,r*1.5);ctx.restore();return;}
  return _drawItemIcon(item,cx,cy,r);
};

let inv={},held=null,isOpen=false,handDown=false,tabNow='craft',catNow='log',selR=null,queue=[],chestB=null,lastSig='',noRefund=false,pasteWrapped=false;
const outKey=new WeakMap();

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
  queue=[];held=null;closeChest();updateHeld();render(true);
};
const _startGame=startGame;
startGame=function(){
  _startGame();
  inv={};addKit();queue=[];held=null;closeChest();updateHeld();render(true);
};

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

// ——— иконки: всё — inline-SVG (постройки берутся из панели инструментов, предметы из словаря SV) ———
function svgOf(k){
  if(BSET.has(k)){
    const e=document.querySelector('.sbtn[data-tool="'+k+'"] svg');
    if(e)return e.outerHTML;
    return (typeof ICONS!=='undefined'&&ICONS[k])?ICONS[k]:null;
  }
  return SV[k]||null;
}
function iconCanvas(k,size){
  const w=document.createElement('span');
  w.className='ic';
  w.style.cssText='display:inline-block;width:'+size+'px;height:'+size+'px;pointer-events:none;flex:none';
  const s=svgOf(k);
  if(s){
    w.innerHTML=s;
    const sv=w.querySelector('svg');
    if(sv){sv.setAttribute('width',size);sv.setAttribute('height',size);sv.style.cssText='display:block;width:'+size+'px;height:'+size+'px;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))';}
  }else{
    w.textContent=(nm(k)||'?').charAt(0).toUpperCase();
    w.style.cssText+=';text-align:center;line-height:'+size+'px;font-weight:bold;background:'+CATC[catOf(k)]+';color:#10161c;border-radius:4px';
  }
  return w;
}

// ——— стили ———
const css=document.createElement('style');
css.textContent=`
#invPanel,#chestPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;width:min(1060px,98vw);max-height:94vh;overflow:auto;background:linear-gradient(#34312c,#26241f);border:2px solid #0e0d0b;border-radius:8px;box-shadow:0 0 0 100vmax rgba(3,10,16,.6),0 8px 34px #000b;z-index:60;color:#efe6d0}
#chestPanel{width:min(600px,98vw);z-index:62}
#invPanel.open,#chestPanel.open{display:block}
.ihead{display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:linear-gradient(#4a453c,#37332b);border-bottom:2px solid #0e0d0b;font-weight:bold;font-size:18px;color:#ffe6c0}
.ihead button{background:#b33;border:none;color:#fff;border-radius:5px;padding:4px 11px;cursor:pointer;font-size:15px}
.ihead button:hover{background:#d44}
.ibody{display:flex;gap:12px;padding:12px;flex-wrap:wrap;justify-content:center}
.icol{background:#1e1d1a;border:2px solid #0e0d0b;border-radius:6px;padding:10px;flex:1 1 360px;box-shadow:inset 0 0 12px #000a}
.icol.wide{flex:0 1 auto}
.icol h4{color:#ffe6c0;font-size:14px;margin-bottom:8px;display:flex;justify-content:space-between;gap:10px}
.icol h4 small{color:#a99f86;font-weight:normal}
.igrid{display:grid;grid-template-columns:repeat(10,52px);gap:3px;justify-content:center}
.cgrid{display:grid;grid-template-columns:repeat(8,52px);gap:3px;justify-content:center;margin-bottom:10px}
.islot{position:relative;width:52px;height:52px;background:linear-gradient(#3e3b35,#2f2d28);border:2px solid;border-color:#12110f #5a554a #5a554a #12110f;display:flex;align-items:center;justify-content:center}
.islot.full{cursor:pointer;background:linear-gradient(#5a5448,#46423a)}
.islot.full:hover{background:linear-gradient(#8a7c60,#6a5f4a)}
.islot.sel{outline:2px solid #ffb347;box-shadow:0 0 10px #ffb347aa}
.islot>span.cnt,.rtile>span.cnt{position:absolute;right:3px;bottom:1px;font-size:12px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,1px 1px 0 #000;pointer-events:none}
#invTabs{display:flex;gap:4px;margin-bottom:8px}
#invTabs button{background:#46423a;border:2px solid #0e0d0b;color:#efe6d0;padding:7px 14px;cursor:pointer;border-radius:4px 4px 0 0;font-size:13px}
#invTabs button.act{background:#c9a35a;color:#201808;font-weight:bold}
#invTab p{font-size:13px;line-height:1.5;color:#d6ccb2;margin-bottom:8px}
.cats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.cat{background:linear-gradient(#46423a,#34312b);border:2px solid #0e0d0b;border-radius:5px;text-align:center;padding:10px 4px;font-size:26px;opacity:.7;cursor:pointer}
.cat:hover{opacity:1}
.cat small{display:block;font-size:11px;color:#c8bca0;margin-top:4px}
.cat.act{opacity:1;outline:2px solid #ffb347;background:linear-gradient(#6a5f48,#4a4332)}
.rgrid{display:grid;grid-template-columns:repeat(7,56px);gap:4px;margin-bottom:10px;justify-content:center}
.rtile{position:relative;width:56px;height:56px;background:linear-gradient(#5a5448,#46423a);border:2px solid;border-color:#8a7c60 #12110f #12110f #8a7c60;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:3px}
.rtile.ok{border-color:#7ee787 #2f7a37 #2f7a37 #7ee787;box-shadow:0 0 6px #7ee78766}
.rtile.no{opacity:.5}
.rtile.lock{opacity:.28;filter:grayscale(1);cursor:not-allowed}
.rtile.sel{outline:2px solid #ffb347}
.rdet{background:#2a2823;border:2px solid #0e0d0b;border-radius:5px;padding:9px;margin-bottom:10px;font-size:13px}
.rdet .rh{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.rdet b{color:#ffe6c0;font-size:15px}
.rdet .li{display:flex;align-items:center;gap:6px;margin-top:3px}
.rdet .ok{color:#7ee787}.rdet .bad{color:#ff6b6b}
.rq{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
.rq .rtile{width:46px;height:46px}
.rq .rtile.cur::after{content:'';position:absolute;inset:0;background:conic-gradient(rgba(126,231,135,.6) calc(var(--p)*1%),transparent 0);pointer-events:none}
.cbtn2{background:#4a6a8a;border:none;color:#fff;border-radius:4px;padding:6px 12px;cursor:pointer;margin:0 4px 8px 0}
.cbtn2:hover{background:#5a7aaa}
#heldLabel{position:fixed;display:none;align-items:center;gap:6px;padding:3px 8px;background:rgba(10,20,30,.9);border:1px solid #ffb347;border-radius:6px;font-size:12px;color:#fff;pointer-events:none;z-index:80}
#invToast{position:fixed;left:50%;top:70px;transform:translateX(-50%);background:rgba(10,20,30,.92);border:1px solid #ffb347;color:#fff;padding:6px 12px;border-radius:8px;font-size:13px;z-index:90;opacity:0;transition:opacity .25s;pointer-events:none}
#itTip{position:fixed;display:none;min-width:190px;max-width:290px;background:#1b1a17f2;border:2px solid #ffb347;border-radius:6px;padding:8px 10px;font-size:12.5px;color:#efe6d0;z-index:120;pointer-events:none;box-shadow:0 4px 18px #000c}
#itTip .th{display:flex;align-items:center;gap:8px;margin-bottom:5px}
#itTip .th b{color:#ffe6c0;font-size:14px;display:block}
#itTip .th small{color:#a99f86}
#itTip .li{display:flex;align-items:center;gap:6px;margin-top:3px}
#itTip .ok{color:#7ee787}#itTip .bad{color:#ff6b6b}
#itTip .hint{margin-top:6px;color:#a99f86;font-size:11.5px}
#hotbar .hslot .hcnt{position:absolute;right:2px;bottom:0;font-size:11px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
@media(max-width:1000px){.igrid{grid-template-columns:repeat(6,50px)}.cgrid{grid-template-columns:repeat(6,50px)}.rgrid{grid-template-columns:repeat(5,52px)}.islot{width:50px;height:50px}.rtile{width:52px;height:52px}}`;
document.head.appendChild(css);

const div=(c,h)=>{const d=document.createElement('div');if(c)d.className=c;if(h!==undefined)d.innerHTML=h;return d;};
const panel=div();panel.id='invPanel';
panel.innerHTML='<div class="ihead"><span>🎒 Персонаж</span><button id="invClose">✕</button></div>'+
'<div class="ibody"><div class="icol wide"><h4><span>Инвентарь</span><small id="invCount"></small></h4><div class="igrid" id="invGrid"></div></div>'+
'<div class="icol"><div id="invTabs"><button data-t="craft">Крафт</button><button data-t="char">Персонаж</button><button data-t="log">Логистика</button></div><div id="invTab"></div></div></div>';
document.body.appendChild(panel);
const gridEl=panel.querySelector('#invGrid'),tabEl=panel.querySelector('#invTab'),countEl=panel.querySelector('#invCount');

const cpanel=div();cpanel.id='chestPanel';
cpanel.innerHTML='<div class="ihead"><span>📦 Сундук</span><button id="chestClose">✕</button></div><div class="ibody"><div class="icol wide"><h4><span>Сундук (клик — забрать стак)</span><small id="chestCount"></small></h4><div class="cgrid" id="chestGrid"></div><button class="cbtn2" id="chestAll">Забрать всё</button><h4><span>Инвентарь (клик — положить стак)</span></h4><div class="cgrid" id="chestInv"></div></div></div>';
document.body.appendChild(cpanel);
const chestGrid=cpanel.querySelector('#chestGrid'),chestInv=cpanel.querySelector('#chestInv'),chestCount=cpanel.querySelector('#chestCount');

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

const tip=div();tip.id='itTip';document.body.appendChild(tip);
function moveTip(e){
  const w=tip.offsetWidth,h=tip.offsetHeight;
  let x=e.clientX+16,y=e.clientY+16;
  if(x+w>innerWidth-6)x=e.clientX-w-12;
  if(y+h>innerHeight-6)y=innerHeight-h-6;
  tip.style.left=Math.max(4,x)+'px';tip.style.top=Math.max(4,y)+'px';
}
function hideTip(){tip.style.display='none';}
function bindTip(el,build){
  el.onmouseenter=e=>{tip.innerHTML='';build(tip);tip.style.display='block';moveTip(e);};
  el.onmousemove=moveTip;
  el.onmouseleave=hideTip;
}
function tipHead(t,k,sub){
  const h=div('th');
  h.appendChild(iconCanvas(k,40));
  h.appendChild(div('', '<b>'+nm(k)+'</b><small>'+sub+'</small>'));
  t.appendChild(h);
}
function tipIngredients(t,r){
  for(const k in r.in){
    const have=inv[k]||0,li=div('li');
    li.appendChild(iconCanvas(k,20));
    const sp=document.createElement('span');sp.className=have>=r.in[k]?'ok':'bad';
    sp.textContent=nm(k)+': '+have+' / '+r.in[k];li.appendChild(sp);t.appendChild(li);
  }
}

const fmtN=n=>n>=10000?Math.floor(n/1000)+'k':String(n);
function stacksOf(o,order){
  const out=[];
  order.forEach(k=>{const c=o[k]||0;for(let i=0;i*STACK<c;i++)out.push({k,n:Math.min(STACK,c-i*STACK)});});
  return out;
}
function fillGrid(el,stacks,total,onClick,selK,totals){
  el.innerHTML='';
  for(let i=0;i<total;i++){
    const s=div('islot'),st=stacks[i];
    if(st){
      s.classList.add('full');if(selK&&selK===st.k)s.classList.add('sel');
      s.style.boxShadow='inset 0 -3px 0 '+CATC[catOf(st.k)];
      s.appendChild(iconCanvas(st.k,40));
      const c=document.createElement('span');c.className='cnt';c.textContent=fmtN(st.n);s.appendChild(c);
      s.onclick=()=>onClick(st);
      bindTip(s,t=>{
        tipHead(t,st.k,CATN[catOf(st.k)]);
        t.appendChild(div('', 'В слоте: <b>'+st.n+'</b> · всего: <b>'+((totals||inv)[st.k]||0)+'</b>'));
        t.appendChild(div('hint',BSET.has(st.k)?'Клик — выбрать инструмент':'Клик — взять в руку / перенести'));
      });
    }
    el.appendChild(s);
  }
}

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
function renderCraft(){
  tabEl.innerHTML='';
  const cats=[['log','🚚','Логистика'],['prod','🏭','Производство'],['part','⚙️','Детали'],['sci','🔬','Наука']];
  const cb=div('cats');
  cats.forEach(([id,e,n])=>{const d=div('cat'+(catNow===id?' act':''),e+'<small>'+n+'</small>');d.onclick=()=>{catNow=id;render(true);};cb.appendChild(d);});
  tabEl.appendChild(cb);
  const g=div('rgrid');
  R.filter(r=>r.cat===catNow).forEach(r=>{
    const t=div('rtile '+(!unlocked(r)?'lock':(canCraft(r)?'ok':'no'))+(selR===r.id?' sel':''));
    t.appendChild(iconCanvas(r.out,42));
    if(r.n>1){const s=document.createElement('span');s.className='cnt';s.textContent='×'+r.n;t.appendChild(s);}
    t.onclick=e=>{selR=r.id;enqueue(r,e.shiftKey?5:1);};
    bindTip(t,tp=>{
      tipHead(tp,r.out,'Рецепт · '+r.t+' с'+(r.n>1?' · создаёт ×'+r.n:''));
      tipIngredients(tp,r);
      if(!unlocked(r))tp.appendChild(div('li bad','🔒 Нужно исследование'));
      tp.appendChild(div('hint','Клик — скрафтить 1 · Shift+клик — 5'));
    });
    g.appendChild(t);
  });
  tabEl.appendChild(g);
  const r=selR&&RB[selR];
  if(r){
    const d=div('rdet'),h=div('rh');
    h.appendChild(iconCanvas(r.out,48));
    h.appendChild(div('', '<b>'+nm(r.out)+(r.n>1?' ×'+r.n:'')+'</b><br><small>'+CATN[catOf(r.out)]+' · '+r.t+' с'+(unlocked(r)?'':' · 🔒 нужно исследование')+'</small>'));
    d.appendChild(h);
    tipIngredients(d,r);
    tabEl.appendChild(d);
  }
  if(queue.length){
    tabEl.appendChild(div('', '<small>Очередь (клик — отменить):</small>'));
    const q=div('rq');
    queue.forEach((it,i)=>{
      const rr=RB[it.id],t=div('rtile'+(i===0?' cur':''));
      if(i===0)t.style.setProperty('--p',Math.round((1-it.t/(rr.t*TPS))*100));
      t.appendChild(iconCanvas(rr.out,34));
      bindTip(t,tp=>{tipHead(tp,rr.out,'В очереди');tp.appendChild(div('hint','Клик — отменить и вернуть материалы'));});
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
  countEl.textContent='Слоты: '+slotsOf(inv)+' / '+SLOTS;
  fillGrid(gridEl,stacksOf(inv,ITEMS),SLOTS,pick,held);
}
function renderChest(){
  if(!chestB)return;
  const st=chestB.stored||{};
  const ks=Object.keys(st).filter(k=>st[k]>0).sort((a,b)=>ITEMS.indexOf(a)-ITEMS.indexOf(b));
  chestCount.textContent='Слоты: '+chestSlots(st)+' / '+CHEST_SLOTS;
  fillGrid(chestGrid,stacksOf(st,ks),CHEST_SLOTS,s=>chestTake(s.k,STACK),null,st);
  fillGrid(chestInv,stacksOf(inv,ITEMS),SLOTS,s=>chestPut(s.k));
}
function render(force){
  const sg=JSON.stringify([isOpen,inv,queue.map(q=>q.id+Math.floor(q.t/6)),tabNow,catNow,selR,held,lv,chestB&&chestB.stored,!!chestB]);
  if(!force&&sg===lastSig)return;
  lastSig=sg;hideTip();
  if(isOpen){renderInv();renderTab();}
  if(chestB)renderChest();
}
panel.querySelectorAll('#invTabs button').forEach(b=>b.onclick=()=>{tabNow=b.dataset.t;render(true);});
function openInv(){closeChest();isOpen=true;panel.classList.add('open');render(true);}
function closeInv(){isOpen=false;panel.classList.remove('open');hideTip();}
function toggleInv(){(isOpen||chestB)?(closeInv(),closeChest()):openInv();}
panel.querySelector('#invClose').onclick=closeInv;

function pick(s){
  const k=s.k;
  if(BSET.has(k)){setTool(k);closeInv();return;}
  setTool(null);held=k;closeInv();updateHeld();
}

const chestSlots=st=>Object.values(st).reduce((s,v)=>s+Math.ceil(v/STACK),0);
function chestRoom(b,k){
  const st=b.stored||{},c=st[k]||0,free=Math.max(0,CHEST_SLOTS-chestSlots(st));
  return free*STACK+(Math.ceil(c/STACK)*STACK-c);
}
function openChest(b){closeInv();chestB=b;cpanel.classList.add('open');render(true);}
function closeChest(){chestB=null;cpanel.classList.remove('open');hideTip();}
function chestTake(k,n){
  if(!chestB)return;
  const st=chestB.stored,have=st[k]||0,a=Math.min(n,have,room(k));
  if(a<=0){toast(room(k)<=0?'Инвентарь полон':'Пусто');return;}
  add(k,a);st[k]-=a;if(st[k]<=0)delete st[k];
  if(res[k]!==undefined&&k!=='wood')res[k]=Math.max(0,res[k]-a);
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
    if(add(t,1)<1)toast('Инвентарь полон');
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
