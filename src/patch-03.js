// Мини-Factorio — патч 03: нефть, нефтепереработка, синяя наука и синие технологии
// Подключается в mini-factorio-1.1.03.html ПОСЛЕ всех основных скриптов и ПЕРЕД hotbar.js.
// «Химическая наука» исследуется на 40 красной + 40 зелёной науке, без дополнительных требований.
// Лаборатория принимает синюю науку манипулятором (bpacks) и тратит её вместе с красной и зелёной для технологий с chem:true.
(function(){
'use strict';

// ——— предметы ———
names.sulfur='Сера';
names.plastic='Пластик';
names.blueScience='Синяя наука';
names.advCircuit='Продвинутая схема';
itemColors.sulfur='#e8e13a';
itemColors.plastic='#e6e6e6';
itemColors.blueScience='#4a7dff';
itemColors.advCircuit='#e05a8a';
res.blueScience=0;

// ——— тип клетки «нефть» ———
TYPE_NAMES.push('oil');
TYPE_CODE.oil=6;

// ——— генерация нефтяных месторождений ———
const _genChunk=genChunk;
genChunk=function(cx,cy){
  const out=_genChunk(cx,cy);
  if(hrand(cx,cy,777)>=0.16)return out;
  const x0=cx*WCH,y0=cy*WCH;
  const r=4+Math.floor(hrand(cx,cy,778)*4);
  const ox=x0+4+Math.floor(hrand(cx,cy,779)*(WCH-8));
  const oy=y0+4+Math.floor(hrand(cx,cy,780)*(WCH-8));
  const sx=Math.floor(W/2),sy=Math.floor(H/2);
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const x=ox+dx,y=oy+dy;
    if(x<0||y<0||x>=W||y>=H)continue;
    if(Math.abs(x-sx)<70&&Math.abs(y-sy)<70)continue;
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>r)continue;
    const i=(y-y0)*WCH+(x-x0);
    if(out[i]===0&&hrand(x,y,781)<(d<r*0.6?0.95:0.5))out[i]=6;
  }
  return out;
};

// ——— рецепты и технологии ———
assemblerRecipes.blueScience={name:'Синяя наука',input:{sulfur:1,plastic:1,circuit:1},output:{blueScience:1},time:360};
recipeLocked.blueScience='chemicalScience';
assemblerRecipes.advCircuit={name:'Продвинутая схема',input:{circuit:2,plastic:2,wire:4},output:{advCircuit:1},time:360};
recipeLocked.advCircuit='advancedElectronics';
techs.chemicalScience={name:'Химическая наука',icon:'oil',col:5,row:3,green:true,need:[],cost:()=>40,
  effect:()=>'открывает нефтепереработку и синюю науку',
  desc:'Нефтекачалка, нефтезавод, сера, пластик и синяя наука. Исследуется на 40 красной + 40 зелёной науке.'};
techs.advancedElectronics={name:'Продвинутая электроника',icon:'oil',col:6,row:2,green:true,chem:true,need:['chemicalScience'],cost:()=>80,
  effect:()=>'открывает продвинутую схему в сборщике',
  desc:'Продвинутая схема: 2 электронные схемы + 2 пластика + 4 провода. Нужна для синих улучшений.'};
techs.fastAssembly={name:'Высокоточная сборка',icon:'assembler',col:6,row:3,inf:true,green:true,chem:true,need:['advancedElectronics'],cost:l=>60+30*l,
  effect:l=>'сборщики быстрее ×'+(1+0.15*l).toFixed(2),
  desc:'Сборщики работают ещё быстрее. Бесконечное улучшение на синей науке.'};
techs.oilEfficiency={name:'Эффективная переработка',icon:'refinery',col:6,row:4,green:true,chem:true,need:['chemicalScience'],cost:()=>100,
  effect:()=>'нефтезавод тратит 1 нефть вместо 2',
  desc:'Нефтезавод производит серу и пластик вдвое эффективнее.'};
techs.powerGrid2={name:'Энергосеть 2',icon:'turbine',col:6,row:5,green:true,chem:true,need:['advancedElectronics'],cost:()=>120,
  effect:()=>'максимум энергии 4000',
  desc:'Больше аккумуляторов в сети: максимум энергии 4000.'};
toolTech.pumpjack='chemicalScience';
toolTech.refinery='chemicalScience';
if(typeof buildingNames!=='undefined'){
  buildingNames.pumpjack='Нефтекачалка';
  buildingNames.refinery='Нефтезавод';
}

ICONS.oil='<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="16" r="11" fill="#241a10" stroke="#0d0805" stroke-width="2"/><ellipse cx="13" cy="13" rx="4" ry="2.5" fill="#5a4526"/><ellipse cx="20" cy="19" rx="3" ry="2" fill="#5a4526"/></svg>';
ICONS.pumpjack='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="22" width="24" height="6" rx="2" fill="#4a5258" stroke="#1b2229" stroke-width="1.5"/><path d="M9 22V8h14v14" stroke="#8a949d" stroke-width="3"/><path d="M9 8h14" stroke="#cfd5da" stroke-width="2"/><path d="M16 8v6" stroke="#f0b030" stroke-width="3"/><circle cx="16" cy="16" r="3" fill="#f0b030" stroke="#7a4a08" stroke-width="1.5"/></svg>';
ICONS.refinery='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="12" width="26" height="16" rx="3" fill="#6a5446" stroke="#2c2118" stroke-width="1.5"/><rect x="7" y="6" width="6" height="8" fill="#8a6a3a" stroke="#3b3228" stroke-width="1.5"/><rect x="19" y="4" width="6" height="10" fill="#8a6a3a" stroke="#3b3228" stroke-width="1.5"/><circle cx="10" cy="20" r="3" fill="#ffb347" stroke="#7a4a08" stroke-width="1.5"/><circle cx="20" cy="20" r="3" fill="#7ee787" stroke="#1e5a2e" stroke-width="1.5"/></svg>';

const side=document.getElementById('sidebar');
function addTool(tool,tip,svg){
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=tool;
  b.innerHTML=svg+'<span class="tip">'+tip+'</span>';
  side.appendChild(b);
}
addTool('pumpjack','Нефтекачалка 3×3',ICONS.pumpjack);
addTool('refinery','Нефтезавод 3×3',ICONS.refinery);

// ——— размеры и размещение ———
const _sizeOf=sizeOf;
sizeOf=function(t,r){
  if(t==='pumpjack'||t==='refinery')return{w:3,h:3};
  return _sizeOf(t,r);
};
const _canPlace=canPlace;
canPlace=function(t,x,y){
  if(t==='pumpjack'||t==='refinery'){
    if(x<0||y<0||x>=W||y>=H)return false;
    if(!toolUnlocked(t))return false;
    const tl=topLeft(t,x,y);
    let oil=0;
    for(let dy=0;dy<3;dy++)for(let dx=0;dx<3;dx++){
      const cx=tl.x+dx,cy=tl.y+dy;
      if(cx<0||cy<0||cx>=W||cy>=H)return false;
      if(buildingAt(cx,cy))return false;
      const g=grid[cy][cx].type;
      if(g==='tree')return false;
      if(t==='pumpjack'){if(g==='oil')oil++;}
      else if(g==='oil')return false;
    }
    return t==='pumpjack'?oil>=4:true;
  }
  return _canPlace(t,x,y);
};
const _addBuilding=addBuilding;
addBuilding=function(b){
  if((b.type==='pumpjack'||b.type==='refinery')&&b.timer===undefined){
    b.timer=0;b.buffer=null;b.bufCount=0;b.alt=0;b.run=-999;
  }
  return _addBuilding(b);
};
// input.js не знает о новых зданиях — добавляем их установку
const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool==='pumpjack'||tool==='refinery'){
    if(!canPlace(tool,x,y))return;
    const tl=topLeft(tool,x,y);
    addBuilding({type:tool,x:tl.x,y:tl.y,w:3,h:3,timer:0,buffer:null,bufCount:0,alt:0,run:-999});
    return;
  }
  return _placeAt(x,y,fromDrag);
};

// ——— лаборатория принимает синюю науку ———
const _machineAccept=machineAccept;
machineAccept=function(b,item){
  if(b.type==='lab'&&item==='blueScience')return (b.bpacks||0)<5;
  return _machineAccept(b,item);
};
const _machineInsert=machineInsert;
machineInsert=function(b,item){
  if(b.type==='lab'&&item==='blueScience'){b.bpacks=(b.bpacks||0)+1;return true;}
  return _machineInsert(b,item);
};

// ——— жидкости и производство ———
const _updateFluid=updateFluid;
updateFluid=function(){
  const before=new Map();
  buildings.forEach(b=>{if(b.type==='lab')before.set(b,b.packs||0);});
  const gate=[];
  buildings.forEach(b=>{
    if(b.type==='lab'&&currentTech&&techs[currentTech].chem&&(b.bpacks||0)<1&&b.packs>0){
      gate.push([b,b.packs]);b.packs=0;
    }
  });
  try{_updateFluid();}
  finally{gate.forEach(([b,p])=>{b.packs=p;});}
  const oilNeed=lvl('oilEfficiency')>=1?1:2;
  buildings.forEach(b=>{
    if(b.type==='lab'&&currentTech&&techs[currentTech]&&techs[currentTech].chem){
      const was=before.get(b)||0;
      if((b.packs||0)<was&&(b.bpacks||0)>0)b.bpacks--;
    }
    if(b.type==='pumpjack'){
      b.timer++;
      if(b.timer>=PUMP_TIME){
        b.timer=0;
        const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
        const net=nets.find(n=>!networkFluid(n)||networkFluid(n)==='crudeOil');
        if(net&&addToNetwork(net,'crudeOil',1))b.run=tick;
      }
    }
    if(b.type==='refinery'){
      const drain=3*powerUse/TPS;
      if(!b.buffer&&res.power>=drain){
        const nets=(b.adjNets||[]).map(i=>pipeNets[i]).filter(Boolean);
        const net=nets.find(n=>networkFluid(n)==='crudeOil'&&networkAmount(n)>=oilNeed);
        if(net&&takeFromNetwork(net,oilNeed)){
          res.power-=drain;b.timer++;
          if(b.timer>=240){
            b.timer=0;b.alt=1-b.alt;
            b.buffer=b.alt?'plastic':'sulfur';b.bufCount=1;
          }
        }
      }
    }
  });
};

// ——— эффекты синих технологий ———
const _applyTechs=applyTechs;
applyTechs=function(){
  _applyTechs();
  ASM_MULT*=1+0.15*lvl('fastAssembly');
  if(lvl('powerGrid2')>=1)POWER_CAP=4000;
  powerDirty=true;
};

// ——— отрисовка нефти ———
const _drawTerrain=drawTerrain;
drawTerrain=function(x,y){
  const t=grid[y][x].type;
  if(t!=='oil')return _drawTerrain(x,y);
  const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,sz=S*zoom;
  ctx.fillStyle='#4a4038';ctx.fillRect(px,py,sz,sz);
  for(let i=0;i<3;i++){
    const rx=px+(0.2+0.6*hsh(x,y,10+i))*sz,ry=py+(0.2+0.6*hsh(x,y,20+i))*sz;
    const rr_=(3+hsh(x,y,30+i)*3)*zoom;
    ctx.beginPath();ctx.arc(rx,ry,rr_,0,Math.PI*2);
    ctx.fillStyle=i%2?'#241a10':'#332417';ctx.fill();
  }
};

const _drawPipe=drawPipe;
drawPipe=function(b,ghost,under){
  if(!(b&&b.fluid==='crudeOil'))return _drawPipe(b,ghost,under);
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2;
  ctx.globalAlpha=ghost?.55:1;
  if(under){
    ctx.fillStyle='#182430';ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
    ctx.strokeStyle='#3a2a18';ctx.setLineDash([4*zoom,3*zoom]);ctx.lineWidth=2.5*zoom;
    ctx.strokeRect(px+9*zoom,py+9*zoom,sz-18*zoom,sz-18*zoom);ctx.setLineDash([]);
  }else{
    ctx.fillStyle='#39434b';ctx.fillRect(px+5*zoom,py+5*zoom,sz-10*zoom,sz-10*zoom);
    ctx.fillStyle='#241a10';ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
    ctx.strokeStyle='#79858e';ctx.lineWidth=2.5*zoom;ctx.strokeRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  }
  ctx.lineWidth=1;
  if(b.amount>0){
    ctx.fillStyle='#e8d9a0';ctx.font='bold '+(9*zoom)+'px Arial';ctx.textAlign='center';
    ctx.fillText(b.amount,cx,cy+3*zoom);
  }
  ctx.globalAlpha=1;
};

// ——— отрисовка новых зданий ———
function drawPumpjackG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const run=(tick-b.run)<TPS+10;
    rr(3,3,w-6,h-6,8,vgrad(0,h,'#4a5258','#20262b'),'#0e1114',3);
    rr(10,10,w-20,h-26,5,'#2a3239','#8a949d',2);
    ctx.strokeStyle='#cfd5da';ctx.lineWidth=3;
    ctx.beginPath();ctx.moveTo(w/2,10);ctx.lineTo(w/2,h/2);ctx.stroke();
    ctx.save();ctx.translate(w/2,h/2);ctx.rotate(run?tick*.15:0);
    ctx.strokeStyle='#f0b030';ctx.lineWidth=3;
    for(let i=0;i<3;i++){ctx.rotate(Math.PI*2/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(9,0);ctx.stroke();}
    ctx.restore();
    ctx.beginPath();ctx.arc(w/2,h/2,4,0,Math.PI*2);ctx.fillStyle='#f0b030';ctx.fill();
    drawItemIcon('crudeOil',w/2,h-16,6);
  });
}
function drawRefineryG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const working=b.buffer||b.timer>0;
    rr(3,3,w-6,h-6,9,vgrad(0,h,'#6a5446','#3d2f27'),'#1d1510',3);
    rr(10,10,w-20,h-20,6,'#1b2630','#6f8aa0',2);
    if(working){
      const g=ctx.createRadialGradient(w/2,h/2,2,w/2,h/2,40);
      g.addColorStop(0,'rgba(255,160,50,.35)');g.addColorStop(1,'rgba(255,100,20,0)');
      ctx.fillStyle=g;ctx.fillRect(10,10,w-20,h-20);
    }
    rivets(w,h);drawIO(w,h);
    recipePlate(b,w/2,h/2,17);
    const lamp=!b.buffer?'#e0463c':(working?'#52e07a':'#ffc247');
    ctx.beginPath();ctx.arc(w-16,h-16,4.5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-16,h-16,3,0,Math.PI*2);ctx.fillStyle=lamp;ctx.fill();
  });
}
const _draw=draw;
draw=function(){
  _draw();
  buildings.forEach(b=>{
    if(b.type==='pumpjack')drawPumpjackG(b,false);
    else if(b.type==='refinery')drawRefineryG(b,false);
  });
  updateInfoPanel();
};
const _drawGhost=drawGhost;
drawGhost=function(){
  if((tool==='pumpjack'||tool==='refinery')&&mouseX>=0){
    const ok=canPlace(tool,mouseX,mouseY);
    const tl=topLeft(tool,mouseX,mouseY);
    const g={x:tl.x,y:tl.y,w:3,h:3,type:tool,recipe:null,inputs:{},timer:0,buffer:null,bufCount:0,alt:0,run:-999,stored:{},resource:'crudeOil',packs:0,working:false,electric:true};
    (tool==='pumpjack'?drawPumpjackG:drawRefineryG)(g,true);
    ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=3*zoom;
    ctx.strokeRect((tl.x*S-camX)*zoom+1.5*zoom,(tl.y*S-camY)*zoom+1.5*zoom,3*S*zoom-3*zoom,3*S*zoom-3*zoom);
    ctx.lineWidth=1;return;
  }
  return _drawGhost();
};

// ——— сохранения: разрешаем код нефти 6 ———
const _validateSave=validateSave;
validateSave=function(d){
  const fail=()=>{throw new Error('Неверный или несовместимый файл сохранения');};
  if(!d||d.format!=='mini-factorio')fail();
  let w,h;
  if(d.version===2){
    w=W;h=H;
    if(d.W!==W||d.H!==H||!Number.isInteger(d.seed)||!Array.isArray(d.deltas)||d.deltas.length%3!==0||d.deltas.length>9e6)fail();
    for(let i=0;i<d.deltas.length;i+=3){
      const x=d.deltas[i],y=d.deltas[i+1],c=d.deltas[i+2];
      if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=W||y>=H||!Number.isInteger(c)||c<0||c>6)fail();
    }
  }else if(d.version===1){
    w=100;h=120;
    const terrain=['ground','water','ironOre','copperOre','coal','tree'];
    if(d.W!==w||d.H!==h)fail();
    if(!Array.isArray(d.grid)||d.grid.length!==h||d.grid.some(r=>!Array.isArray(r)||r.length!==w||r.some(c=>!c||!terrain.includes(c.type))))fail();
  }else fail();
  if(!Array.isArray(d.buildings)||d.buildings.length>w*h||!Array.isArray(d.items)||!Array.isArray(d.underground))fail();
  const used=new Set();
  d.buildings.forEach(b=>{
    if(!b||!Object.hasOwn(buildingNames,b.type)||![b.x,b.y,b.w,b.h].every(Number.isInteger)||b.w<1||b.h<1||b.w>3||b.h>3||b.x<0||b.y<0||b.x+b.w>w||b.y+b.h>h)fail();
    for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){const k=y*w+x;if(used.has(k))fail();used.add(k);}
    if(b.partnerId!==undefined&&(!Number.isInteger(b.partnerId)||!d.buildings[b.partnerId]||d.buildings[b.partnerId].type!=='ubelt'))fail();
    if(b.partIds&&(!Array.isArray(b.partIds)||b.partIds.length!==2||b.partIds.some(i=>!Number.isInteger(i)||!d.buildings[i]||d.buildings[i].type!=='splitter')))fail();
    if(b.recipe&&!Object.hasOwn(b.type==='assembler'?assemblerRecipes:furnaceRecipes,b.recipe))fail();
  });
  const cell=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h;
  if(d.items.some(i=>!cell(i)||!Object.hasOwn(itemColors,i.item)||![0,1].includes(i.lane)||!Number.isFinite(i.progress)))fail();
  if(d.underground.some(p=>!cell(p)||!Number.isFinite(p.amount)||p.amount<0||p.amount>10||![null,'water','steam','crudeOil'].includes(p.fluid)))fail();
  if(d.res)Object.keys(res).forEach(k=>{if(d.res[k]===undefined)d.res[k]=0;});
  if(!d.res||Object.keys(res).some(k=>!Number.isFinite(d.res[k])||d.res[k]<0))fail();
  if(!d.lv||!d.techProg||Object.keys(d.lv).some(k=>!Object.hasOwn(techs,k)||!Number.isInteger(d.lv[k])||d.lv[k]<0)||Object.keys(d.techProg).some(k=>!Object.hasOwn(techs,k)||!Number.isFinite(d.techProg[k])||d.techProg[k]<0))fail();
  if(d.currentTech!==null&&!Object.hasOwn(techs,d.currentTech))fail();
  if(![d.camX,d.camY,d.zoom,d.tick].every(Number.isFinite)||d.zoom<.25||d.zoom>2.5)fail();
  return d.version===1?legacyToV2(d):d;
};

// ——— перегенерация уже загруженной карты с нефтью ———
initWorld(WORLD.seed,worldDeltas());
ensureView();
})();
