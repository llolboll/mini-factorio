// Мини-Factorio 1.2.07 — оптимизация рендера: кэш terrain, спрайты построек, culling, меньше save/restore и градиентов.
// Подключается ПОСЛЕ patch-1.2.06.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

// ——— кэш terrain ———
const TC={};
function tileCanvas(x,y){
  const key=x+','+y;
  if(TC[key])return TC[key];
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const t=grid[y][x].type;
  // упрощённая отрисовка (без анимации воды) — достаточно для кэша
  const v=Math.abs((Math.sin(x*12.9898+y*78.233)*43758.5453)%1);
  const v2=Math.abs((Math.sin((x>>2)*12.9898+(y>>2)*78.233)*43758.5453)%1);
  if(t==='water'){
    g.fillStyle='#164d6b';g.fillRect(0,0,64,64);
    g.strokeStyle='rgba(200,240,245,.2)';g.lineWidth=2;
    g.beginPath();g.moveTo(4,26);g.lineTo(60,26);g.stroke();
    g.beginPath();g.moveTo(9,45);g.lineTo(55,45);g.stroke();
  }else if(t==='ironOre'||t==='copperOre'||t==='coal'){
    const cfg={ironOre:['#7d8a99','#cdd6e0'],copperOre:['#c8733f','#f2b88a'],coal:['#222426','#60666b']}[t];
    g.fillStyle=t==='coal'?'rgba(40,30,20,.28)':'rgba(90,60,25,.2)';g.fillRect(0,0,64,64);
    for(let i=0;i<4;i++){
      const rx=10+((v*7+i*13)%44),ry=10+((v2*9+i*17)%44),r=6+((v+i*3)%8);
      g.beginPath();
      for(let j=0;j<6;j++){const a=j*Math.PI/3+i,rad=r*(0.75+0.35*Math.abs(Math.sin(i*3+j*2.1)));g.lineTo(rx+Math.cos(a)*rad,ry+Math.sin(a)*rad);}
      g.closePath();g.fillStyle=cfg[0];g.fill();
      g.beginPath();g.arc(rx-r*.25,ry-r*.3,r*.35,0,Math.PI*2);g.fillStyle=cfg[1];g.fill();
    }
  }else{
    const sr=198+v*10+v2*14,sg=158+v*10+v2*12,sb=94+v*8+v2*8;
    g.fillStyle='rgb('+Math.round(sr)+','+Math.round(sg)+','+Math.round(sb)+')';g.fillRect(0,0,64,64);
    if(t==='tree'){g.fillStyle='rgba(70,100,40,.28)';g.fillRect(0,0,64,64);}
    g.fillStyle='rgba(120,80,30,.22)';
    for(let i=0;i<2;i++){g.fillRect((v*57+i*20)%60,(v2*53+i*23)%60,3,3);}
  }
  TC[key]=c;
  return c;
}
function invalidateTerrain(x,y){
  if(x===undefined){for(const k in TC)delete TC[k];return;}
  delete TC[x+','+y];
}
const _setTile=setTile;
setTile=function(x,y,t){
  _setTile(x,y,t);
  invalidateTerrain(x,y);
  if(x>0)invalidateTerrain(x-1,y);
  if(x<W-1)invalidateTerrain(x+1,y);
  if(y>0)invalidateTerrain(x,y-1);
  if(y<H-1)invalidateTerrain(x,y+1);
};
const _chopTree=chopTree;
chopTree=function(x,y){
  _chopTree(x,y);
  invalidateTerrain(x,y);
};

// ——— culling ———
function onScreen(x,y,w,h){
  const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,sz=(w||1)*S*zoom;
  return px+sz>0&&py+sz>0&&px<canvas.width&&py<canvas.height;
}

// ——— спрайты построек ———
const BS={};
function buildingSprite(b){
  const key=b.type+'_'+b.w+'x'+b.h;
  if(BS[key])return BS[key];
  const w=b.w*S,h=b.h*S;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  const old=ctx;
  // временно подменяем ctx, чтобы переиспользовать функции отрисовки
  window.ctx=g;
  try{
    if(b.type==='furnace')drawFurnaceG(b,false);
    else if(b.type==='efurnace')drawEFurnaceG(b,false);
    else if(b.type==='assembler')drawAssemblerG(b,false);
    else if(b.type==='lab')drawLabG(b,false);
    else if(b.type==='miner'||b.type==='electricMiner')drawMinerG(b,false);
    else if(b.type==='boiler')drawBoilerG(b,false);
    else if(b.type==='turbine')drawTurbineG(b,false);
    else if(b.type==='pump')drawPumpG(b,false);
    else if(b.type==='storage')drawStorageG(b,false);
    else return null;
  }catch(e){}
  window.ctx=old;
  BS[key]=c;
  return c;
}
function drawBuildingCached(b,ghost){
  if(!onScreen(b.x,b.y,b.w,b.h))return;
  const sp=buildingSprite(b);
  if(!sp){
    // fallback на старую отрисовку
    if(b.type==='furnace')drawFurnaceG(b,ghost);
    else if(b.type==='efurnace')drawEFurnaceG(b,ghost);
    else if(b.type==='assembler')drawAssemblerG(b,ghost);
    else if(b.type==='lab')drawLabG(b,ghost);
    else if(b.type==='miner'||b.type==='electricMiner')drawMinerG(b,ghost);
    else if(b.type==='boiler')drawBoilerG(b,ghost);
    else if(b.type==='turbine')drawTurbineG(b,ghost);
    else if(b.type==='pump')drawPumpG(b,ghost);
    else if(b.type==='storage')drawStorageG(b,ghost);
    return;
  }
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
  ctx.save();
  if(ghost)ctx.globalAlpha=.55;
  ctx.drawImage(sp,px,py,b.w*S*zoom,b.h*S*zoom);
  ctx.restore();
}

// ——— кэш иконок предметов ———
const IC={};
function itemSprite(item,r){
  const key=item+'_'+Math.round(r);
  if(IC[key])return IC[key];
  const c=document.createElement('canvas');c.width=c.height=Math.ceil(r*2.4);
  const g=c.getContext('2d');
  const old=ctx;
  window.ctx=g;
  try{drawItemIcon(item,r*1.2,r*1.2,r);}catch(e){}
  window.ctx=old;
  IC[key]=c;
  return c;
}
const _drawItemIcon=drawItemIcon;
drawItemIcon=function(item,cx,cy,r){
  const sp=itemSprite(item,r);
  if(sp){ctx.drawImage(sp,cx-sp.width/2,cy-sp.height/2);return;}
  return _drawItemIcon(item,cx,cy,r);
};

// ——— патчим основной render ———
const _render=render;
render=function(){
  // terrain через кэш
  const x0=Math.max(0,Math.floor(camX/(S*zoom))),x1=Math.min(W-1,Math.ceil((camX+canvas.width/zoom)/(S*zoom)));
  const y0=Math.max(0,Math.floor(camY/(S*zoom))),y1=Math.min(H-1,Math.ceil((camY+canvas.height/zoom)/(S*zoom)));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const t=tileCanvas(x,y);
    ctx.drawImage(t,(x*S-camX)*zoom,(y*S-camY)*zoom,S*zoom,S*zoom);
  }
  // постройки через кэш + culling
  buildings.forEach(b=>{
    if(['furnace','efurnace','assembler','lab','miner','electricMiner','boiler','turbine','pump','storage'].includes(b.type))
      drawBuildingCached(b,false);
  });
  // остальное — старый рендер (ленты, трубы, манипуляторы и т.д.)
  _render();
};

// ——— очистка кэша при загрузке карты ———
const _startGame=startGame;
startGame=function(){
  _startGame();
  for(const k in TC)delete TC[k];
  for(const k in BS)delete BS[k];
  for(const k in IC)delete IC[k];
};
const _restoreSave=restoreSave;
restoreSave=function(d){
  _restoreSave(d);
  for(const k in TC)delete TC[k];
  for(const k in BS)delete BS[k];
  for(const k in IC)delete IC[k];
};
})();
