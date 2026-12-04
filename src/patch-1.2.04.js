// Мини-Factorio 1.2.04 — все предметы видны сразу: подпись с названием в каждом слоте и плитке рецепта,
// надёжные иконки (SVG с явным размером + запасная иконка с буквой), никаких пустых клеток.
// Полностью заменяет patch-1.2.03.js. Подключается ПОСЛЕ patch-03.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const STACK=100,SLOTS=80,COLS=10,CHEST_SLOTS=32,MINE_TICKS=45,PUT_TICKS=8,TREE_WOOD=5;
const RAW=['ironOre','copperOre','coal','wood','ironPlate','copperPlate','gear','wire','circuit','advCircuit','beltPart','inserterPart','sulfur','plastic','redScience','greenScience','blueScience'];
const BN={belt:'Конвейер',undergroundBelt:'Подземный конвейер',splitter:'Разделитель',inserter:'Ручной манипулятор',electricInserter:'Электрический манипулятор',longInserter:'Длинный манипулятор',pipe:'Труба',undergroundPipe:'Подземная труба',storage:'Сундук',miner:'Бур',electricMiner:'Электрический бур',furnace:'Печь',electricFurnace:'Электрическая печь',assembler:'Сборщик',lab:'Исследовательский центр',pump:'Насос',boiler:'Котёл',turbine:'Турбина',pumpjack:'Нефтекачалка',refinery:'Нефтезавод'};
const SH={undergroundBelt:'Подз. конвейер',electricInserter:'Эл. манипулятор',longInserter:'Длинн. манип.',inserter:'Манипулятор',undergroundPipe:'Подз. труба',electricMiner:'Эл. бур',electricFurnace:'Эл. печь',lab:'Лаборатория',pumpjack:'Качалка',ironOre:'Жел. руда',copperOre:'Мед. руда',ironPlate:'Жел. пластина',copperPlate:'Мед. пластина',circuit:'Схема',advCircuit:'Прод. схема',beltPart:'Дет. конвейера',inserterPart:'Дет. манип.',redScience:'Красная наука',greenScience:'Зелёная наука',blueScience:'Синяя наука'};
const BUILD=Object.keys(BN),BSET=new Set(BUILD);
const ITEMS=RAW.concat(BUILD);
const KIT={miner:3,furnace:3,belt:30,inserter:4,storage:1,assembler:1,lab:1,ironPlate:30,wood:10};
names.wood='Дерево';itemColors.wood='#a0703a';
const nm=k=>names[k]||BN[k]||k;
const sn=k=>SH[k]||nm(k);

const CAT={ironOre:'ore',copperOre:'ore',coal:'ore',wood:'ore',ironPlate:'plate',copperPlate:'plate',gear:'part',wire:'part',circuit:'part',advCircuit:'part',beltPart:'part',inserterPart:'part',sulfur:'part',plastic:'part',redScience:'sci',greenScience:'sci',blueScience:'sci'};
const catOf=k=>CAT[k]||'build';
const CATN={ore:'Ресурс',plate:'Пластина',part:'Деталь',sci:'Наука',build:'Постройка'};
const CATC={ore:'#b0803a',plate:'#9fb4c8',part:'#d9b04a',sci:'#4a7dff',build:'#4aa3d8'};

// ——— рисуем иконки предметов ———
function rockG(g,x,y,r,base,light,seed){
  g.beginPath();
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7+seed,rad=r*(0.78+0.28*Math.abs(Math.sin(seed*3+i*2.1)));g.lineTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);}
  g.closePath();g.fillStyle=base;g.fill();g.lineWidth=1.5;g.strokeStyle='rgba(0,0,0,.5)';g.stroke();
  g.beginPath();g.arc(x-r*.28,y-r*.3,r*.34,0,Math.PI*2);g.fillStyle=light;g.fill();
}
function logG(g,x,y,w,h){
  g.fillStyle='#8a5a2b';g.fillRect(x,y,w,h);
  g.fillStyle='#6e451f';g.fillRect(x,y+h*.68,w,h*.32);
  g.strokeStyle='#4a2d12';g.lineWidth=1.5;g.strokeRect(x,y,w,h);
  g.beginPath();g.ellipse(x+w,y+h/2,h*.3,h/2,0,0,Math.PI*2);g.fillStyle='#e0b878';g.fill();g.stroke();
  g.beginPath();g.ellipse(x+w,y+h/2,h*.16,h*.26,0,0,Math.PI*2);g.stroke();
}
function slabG(g,cx,y,r,top,front,side){
  g.beginPath();g.moveTo(cx-r*.9,y);g.lineTo(cx-r*.35,y-r*.5);g.lineTo(cx+r*.9,y-r*.5);g.lineTo(cx+r*.35,y);g.closePath();g.fillStyle=top;g.fill();
  g.fillStyle=front;g.fillRect(cx-r*.9,y,r*1.25,r*.26);
  g.beginPath();g.moveTo(cx+r*.35,y);g.lineTo(cx+r*.9,y-r*.5);g.lineTo(cx+r*.9,y-r*.24);g.lineTo(cx+r*.35,y+r*.26);g.closePath();g.fillStyle=side;g.fill();
  g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=1;g.strokeRect(cx-r*.9,y,r*1.25,r*.26);
}
function gearG(g,x,y,r,fill,edge){
  g.save();g.translate(x,y);g.beginPath();
  for(let i=0;i<8;i++){const a=i*Math.PI/4;
    [[-.2,.78],[-.12,1],[.12,1],[.2,.78]].forEach(([da,k])=>{g.lineTo(Math.cos(a+da)*r*k,Math.sin(a+da)*r*k);});}
  g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=edge;g.lineWidth=1.6;g.stroke();
  g.beginPath();g.arc(0,0,r*.34,0,Math.PI*2);g.fillStyle='#1c2832';g.fill();
  g.restore();
}
function pcbG(g,cx,cy,r,col,edge,chip){
  g.fillStyle=col;g.strokeStyle=edge;g.lineWidth=1.6;g.fillRect(cx-r,cy-r,r*2,r*2);g.strokeRect(cx-r,cy-r,r*2,r*2);
  g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1.3;
  g.beginPath();g.moveTo(cx-r*.8,cy-r*.5);g.lineTo(cx-r*.2,cy-r*.5);g.lineTo(cx-r*.2,cy+r*.1);g.moveTo(cx+r*.8,cy+r*.5);g.lineTo(cx+r*.3,cy+r*.5);g.lineTo(cx+r*.3,cy-r*.2);g.stroke();
  g.fillStyle=chip;g.fillRect(cx-r*.35,cy-r*.25,r*.7,r*.6);
  g.fillStyle='#ffd166';[[-.8,.7],[.8,-.7],[-.8,-.8]].forEach(([a,b])=>{g.beginPath();g.arc(cx+r*a,cy+r*b,r*.1,0,Math.PI*2);g.fill();});
}
function flaskG(g,cx,cy,r,col){
  g.lineJoin='round';
  g.beginPath();g.moveTo(cx-r*.28,cy-r);g.lineTo(cx+r*.28,cy-r);g.lineTo(cx+r*.28,cy-r*.3);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.lineTo(cx-r*.28,cy-r*.3);g.closePath();
  g.fillStyle='rgba(20,36,46,.9)';g.fill();
  g.beginPath();g.moveTo(cx-r*.62,cy+r*.2);g.lineTo(cx+r*.62,cy+r*.2);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.closePath();g.fillStyle=col;g.fill();
  g.beginPath();g.moveTo(cx-r*.28,cy-r);g.lineTo(cx+r*.28,cy-r);g.lineTo(cx+r*.28,cy-r*.3);g.lineTo(cx+r*.95,cy+r*.85);g.lineTo(cx-r*.95,cy+r*.85);g.lineTo(cx-r*.28,cy-r*.3);g.closePath();
  g.strokeStyle='#cfe8e0';g.lineWidth=1.8;g.stroke();
  g.fillStyle='rgba(255,255,255,.55)';g.fillRect(cx-r*.16,cy-r*.9,r*.1,r*.6);
  g.fillStyle='#e8e8e8';g.fillRect(cx-r*.34,cy-r*1.06,r*.68,r*.16);
}
function drawItem(g,k,cx,cy,r){
  g.save();g.lineJoin='round';g.lineCap='round';
  const ore=({ironOre:['#7d8a99','#cdd6e0'],copperOre:['#c8733f','#f2b88a'],coal:['#2a2c2e','#6a7076']})[k];
  if(ore){
    rockG(g,cx-r*.38,cy+r*.28,r*.55,ore[0],ore[1],1.1);
    rockG(g,cx+r*.42,cy+r*.34,r*.5,ore[0],ore[1],2.3);
    rockG(g,cx,cy-r*.3,r*.6,ore[0],ore[1],3.7);
  }else if(k==='wood'){
    logG(g,cx-r*.85,cy+r*.1,r*1.35,r*.62);
    logG(g,cx-r*.65,cy-r*.62,r*1.35,r*.62);
  }else if(k==='ironPlate'||k==='copperPlate'){
    const c=k==='ironPlate'?['#dfe6ee','#9aa8b6','#7a8794']:['#f0a468','#c47a3c','#9a5a2c'];
    slabG(g,cx-r*.1,cy+r*.55,r,c[0],c[1],c[2]);
    slabG(g,cx-r*.1,cy+r*.1,r,c[0],c[1],c[2]);
    slabG(g,cx-r*.1,cy-r*.35,r,c[0],c[1],c[2]);
  }else if(k==='gear'){
    gearG(g,cx,cy,r,'#e0b850','#5a4510');
  }else if(k==='wire'){
    g.beginPath();g.arc(cx,cy,r*.9,0,Math.PI*2);g.fillStyle='#d9894a';g.fill();g.strokeStyle='#6a3a10';g.lineWidth=1.6;g.stroke();
    g.strokeStyle='#f0b27a';g.lineWidth=1.4;
    [.7,.5].forEach(f=>{g.beginPath();g.arc(cx,cy,r*f,.2,Math.PI*1.7);g.stroke();});
    g.beginPath();g.arc(cx,cy,r*.26,0,Math.PI*2);g.fillStyle='#2b1a0c';g.fill();
  }else if(k==='circuit'){
    pcbG(g,cx,cy,r*.9,'#3fae5a','#1e5a2e','#1d3a24');
  }else if(k==='advCircuit'){
    pcbG(g,cx,cy,r*.9,'#c0394b','#5a1420','#1d1d2a');
    g.fillStyle='#4a7dff';g.fillRect(cx+r*.35,cy-r*.7,r*.4,r*.4);
  }else if(k==='beltPart'){
    g.fillStyle='#d6a62a';g.strokeStyle='#5a4208';g.lineWidth=1.6;g.fillRect(cx-r,cy-r*.55,r*2,r*1.1);g.strokeRect(cx-r,cy-r*.55,r*2,r*1.1);
    g.fillStyle='#2b2f33';g.fillRect(cx-r*.75,cy-r*.22,r*1.5,r*.44);
    g.strokeStyle='#ffb347';g.lineWidth=2;g.beginPath();g.moveTo(cx-r*.3,cy-r*.15);g.lineTo(cx,cy);g.lineTo(cx-r*.3,cy+r*.15);g.stroke();
  }else if(k==='inserterPart'){
    g.strokeStyle='#c8742a';g.lineWidth=Math.max(2,r*.3);
    g.beginPath();g.moveTo(cx-r*.8,cy+r*.7);g.lineTo(cx,cy-r*.15);g.lineTo(cx+r*.8,cy-r*.7);g.stroke();
    g.fillStyle='#f2c01e';g.beginPath();g.arc(cx+r*.8,cy-r*.7,r*.26,0,Math.PI*2);g.fill();
    g.fillStyle='#6a6f75';g.beginPath();g.arc(cx-r*.8,cy+r*.7,r*.3,0,Math.PI*2);g.fill();
  }else if(k==='sulfur'){
    [[-.5,.3,.55],[.45,.4,.5],[0,-.25,.7]].forEach(([a,b,s],i)=>{
      const x=cx+r*a,y=cy+r*b,h=r*s;
      g.beginPath();g.moveTo(x,y-h);g.lineTo(x+h*.6,y);g.lineTo(x,y+h*.6);g.lineTo(x-h*.6,y);g.closePath();
      g.fillStyle=i%2?'#e8dc3a':'#f4ea5a';g.fill();g.strokeStyle='#8a7a10';g.lineWidth=1.4;g.stroke();
      g.beginPath();g.moveTo(x,y-h);g.lineTo(x+h*.25,y);g.lineTo(x,y+h*.6);g.lineTo(x-h*.25,y);g.closePath();g.fillStyle='rgba(255,255,255,.35)';g.fill();
    });
  }else if(k==='plastic'){
    [[-.45,.35],[.3,.1],[-.2,-.5]].forEach(([a,b])=>{
      const x=cx+r*a-r*.55,y=cy+r*b-r*.2,w=r*1.1,h=r*.5;
      g.fillStyle='#f4f4f4';g.fillRect(x,y,w,h);g.strokeStyle='#8a8a8a';g.lineWidth=1.4;g.strokeRect(x,y,w,h);
      g.fillStyle='rgba(120,160,255,.35)';g.fillRect(x,y+h*.6,w,h*.4);
      g.fillStyle='rgba(255,255,255,.9)';g.fillRect(x+w*.08,y+h*.12,w*.5,h*.14);
    });
  }else if(k==='redScience'){flaskG(g,cx,cy,r,'#e0434d');}
  else if(k==='greenScience'){flaskG(g,cx,cy,r,'#4cc45a');}
  else if(k==='blueScience'){flaskG(g,cx,cy,r,'#4a7dff');}
  else{
    g.beginPath();g.arc(cx,cy,r*.7,0,Math.PI*2);g.fillStyle=itemColors[k]||'#fff';g.fill();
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

// ——— иконки (никогда не пустые: пока SVG не загружен рисуется буква на цветном фоне) ———
const icons={};
function svgOf(k){
  const e=document.querySelector('.sbtn[data-tool="'+k+'"] svg');
  let s=e?e.outerHTML:(typeof ICONS!=='undefined'?ICONS[k]:null);
  if(!s)return null;
  const head=s.slice(0,s.indexOf('>'));
  let add='';
  if(head.indexOf('xmlns')<0)add+=' xmlns="http://www.w3.org/2000/svg"';
  if(!/\swidth=/.test(head))add+=' width="64" height="64"';
  return add?s.replace('<svg',()=>'<svg'+add):s;
}
function placeholder(k,size){
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d'),col=CATC[catOf(k)];
  g.fillStyle=col;g.globalAlpha=.9;g.beginPath();g.moveTo(8,2);g.lineTo(size-8,2);g.quadraticCurveTo(size-2,2,size-2,8);g.lineTo(size-2,size-8);g.quadraticCurveTo(size-2,size-2,size-8,size-2);g.lineTo(8,size-2);g.quadraticCurveTo(2,size-2,2,size-8);g.lineTo(2,8);g.quadraticCurveTo(2,2,8,2);g.fill();
  g.globalAlpha=1;g.fillStyle='#10161c';g.font='bold '+Math.round(size*.55)+'px Arial';g.textAlign='center';g.textBaseline='middle';
  g.fillText((nm(k)||'?').charAt(0).toUpperCase(),size/2,size/2+1);
  return c;
}
function buildIcons(){
  ITEMS.forEach(k=>{
    if(icons[k]!==undefined)return;
    if(BSET.has(k)){
      const s=svgOf(k);if(!s){icons[k]=false;return;}
      icons[k]=null;
      const img=new Image();
      img.onload=()=>{
        try{const c=document.createElement('canvas');c.width=c.height=64;c.getContext('2d').drawImage(img,0,0,64,64);icons[k]=c;}
        catch(e){icons[k]=false;}
        render(true);
      };
      img.onerror=()=>{icons[k]=false;render(true);};
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
      return;
    }
    const c=document.createElement('canvas');c.width=c.height=64;
    drawItem(c.getContext('2d'),k,32,32,23);
    icons[k]=c;
  });
}
function iconCanvas(k,size){
  const d=size*2;
  const c=document.createElement('canvas');c.width=c.height=d;
  c.style.width=c.style.height=size+'px';
  const g=c.getContext('2d');
  if(icons[k])g.drawImage(icons[k],0,0,64,64,0,0,d,d);
  else g.drawImage(placeholder(k,d),0,0);
  return c;
}

// ——— стили ———
const css=document.createElement('style');
css.textContent=`
#invPanel,#chestPanel{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);display:none;width:min(1130px,98vw);max-height:94vh;overflow:auto;background:linear-gradient(#34312c,#26241f);border:2px solid #0e0d0b;border-radius:8px;box-shadow:0 0 0 100vmax rgba(3,10,16,.6),0 8px 34px #000b;z-index:60;color:#efe6d0}
#chestPanel{width:min(640px,98vw);z-index:62}
#invPanel.open,#chestPanel.open{display:block}
.ihead{display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:linear-gradient(#4a453c,#37332b);border-bottom:2px solid #0e0d0b;font-weight:bold;font-size:18px;color:#ffe6c0}
.ihead button{background:#b33;border:none;color:#fff;border-radius:5px;padding:4px 11px;cursor:pointer;font-size:15px}
.ihead button:hover{background:#d44}
.ibody{display:flex;gap:12px;padding:12px;flex-wrap:wrap;justify-content:center}
.icol{background:#1e1d1a;border:2px solid #0e0d0b;border-radius:6px;padding:10px;flex:1 1 360px;box-shadow:inset 0 0 12px #000a}
.icol.wide{flex:0 1 auto}
.icol h4{color:#ffe6c0;font-size:14px;margin-bottom:8px;display:flex;justify-content:space-between;gap:10px}
.icol h4 small{color:#a99f86;font-weight:normal}
.igrid{display:grid;grid-template-columns:repeat(10,60px);gap:3px;justify-content:center}
.cgrid{display:grid;grid-template-columns:repeat(8,60px);gap:3px;justify-content:center;margin-bottom:10px}
.islot{position:relative;width:60px;height:64px;padding-top:15px;background:linear-gradient(#3e3b35,#2f2d28);border:2px solid;border-color:#12110f #5a554a #5a554a #12110f;display:flex;align-items:center;justify-content:center}
.islot.full{cursor:pointer;background:linear-gradient(#5a5448,#46423a)}
.islot.full:hover{background:linear-gradient(#8a7c60,#6a5f4a)}
.islot.sel{outline:2px solid #ffb347;box-shadow:0 0 10px #ffb347aa}
.islot canvas{pointer-events:none;margin-top:2px}
.islot em,.rtile em{position:absolute;left:1px;right:1px;top:1px;font-style:normal;font-size:9px;line-height:10px;max-height:20px;color:#f4ecd6;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;pointer-events:none;text-shadow:0 0 2px #000,0 0 2px #000}
.islot span,.rtile span{position:absolute;right:3px;bottom:1px;font-size:12px;font-weight:bold;color:#fff;text-shadow:0 0 3px #000,0 0 3px #000,1px 1px 0 #000;pointer-events:none}
#invTabs{display:flex;gap:4px;margin-bottom:8px}
#invTabs button{background:#46423a;border:2px solid #0e0d0b;color:#efe6d0;padding:7px 14px;cursor:pointer;border-radius:4px 4px 0 0;font-size:13px}
#invTabs button.act{background:#c9a35a;color:#201808;font-weight:bold}
#invTab p{font-size:13px;line-height:1.5;color:#d6ccb2;margin-bottom:8px}
.cats{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px}
.cat{background:linear-gradient(#46423a,#34312b);border:2px solid #0e0d0b;border-radius:5px;text-align:center;padding:10px 4px;font-size:26px;opacity:.7;cursor:pointer}
.cat:hover{opacity:1}
.cat small{display:block;font-size:11px;color:#c8bca0;margin-top:4px}
.cat.act{opacity:1;outline:2px solid #ffb347;background:linear-gradient(#6a5f48,#4a4332)}
.rgrid{display:grid;grid-template-columns:repeat(5,66px);gap:4px;margin-bottom:10px;justify-content:center}
.rtile{position:relative;width:66px;height:72px;padding-top:15px;background:linear-gradient(#5a5448,#46423a);border:2px solid;border-color:#8a7c60 #12110f #12110f #8a7c60;display:flex;align-items:center;justify-content:center;cursor:pointer;border-radius:3px}
.rtile canvas{pointer-events:none;margin-top:2px}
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
.rq .rtile{width:46px;height:46px;padding-top:0}
.rq .rtile canvas{margin-top:0}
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
@media(max-width:1000px){.igrid{grid-template-columns:repeat(6,56px)}.cgrid{grid-template-columns:repeat(6,56px)}.rgrid{grid-template-columns:repeat(4,62px)}.islot{width:56px}.rtile{width:62px}}`;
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
      const cap=document.createElement('em');cap.textContent=sn(st.k);s.appendChild(cap);
      s.appendChild(iconCanvas(st.k,36));
      const c=document.createElement('span');c.textContent=fmtN(st.n);s.appendChild(c);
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
    const cap=document.createElement('em');cap.textContent=sn(r.out);t.appendChild(cap);
    t.appendChild(iconCanvas(r.out,40));
    if(r.n>1){const s=document.createElement('span');s.textContent='×'+r.n;t.appendChild(s);}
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
  const sg=JSON.stringify([isOpen,inv,queue.map(q=>q.id+Math.floor(q.t/6)),tabNow,catNow,selR,held,lv,chestB&&chestB.stored,!!chestB,ITEMS.map(k=>icons[k]?1:0).join('')]);
  if(!force&&sg===lastSig)return;
  lastSig=sg;hideTip();
  if(isOpen){renderInv();renderTab();}
  if(chestB)renderChest();
}
panel.querySelectorAll('#invTabs button').forEach(b=>b.onclick=()=>{tabNow=b.dataset.t;render(true);});
function openInv(){closeChest();isOpen=true;buildIcons();panel.classList.add('open');render(true);}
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
function openChest(b){closeInv();chestB=b;buildIcons();cpanel.classList.add('open');render(true);}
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

buildIcons();
setInterval(()=>{
  wrapPaste();
  buildIcons();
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
