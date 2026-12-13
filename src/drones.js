// 6.29 — стены и дроны. Стена (камень) — блок с прочностью; дроны не могут пролететь через стены (над ними «невидимая стена»), поэтому сначала ломают их, а потом добираются до турелей.
// • Стена: рецепт «5 камня → 2 стены» (инвентарь → Логистика), инструмент «Стена» (его можно положить в хотбар). Прочность 300, ломается и чинится как остальные здания (руины, 🔧).
// • Улья: враги-дроны живут в ульях в 40–70 клетках от базы. Улей 400 прочности, турели могут стрелять по нему. Улья появляются, когда на базе уже есть 12+ построек (мирный режим их отключает).
// • Стая: от 5 до 10 дронов, собираются у улья (по одному вылетают), затем строем идут к точке сбора в 10 клетках от цели и ждут отставших, после чего атакуют все вместе.
//   Роли: разведчик (быстрый, хрупкий), боец (основная масса), таранщик (медленный, крепкий, ×2.5 урона по стенам, в стае от 6 дронов).
//   Тактика: цель стаи — ближайшая постройка, турели в приоритете, ленты и трубы в последнюю очередь. Если на линии до цели есть стена — все бьют стену. Стрелять сквозь стену по турели дроны не могут (нет «линии огня»).
//   Если дрон упёрся в стену, стая запоминает её как преграду и ломает. Когда в стае остаётся ≤ 1/3 и таранщиков нет, она отступает к улью. Если ударить по улью, он выпускает защитную стаю из 5 дронов.
// • Бой считает только хост (и одиночная игра). Улья и дроны не сохраняются: после загрузки мира улья появляются заново. Тестовая кнопка «🐝 Стая дронов сейчас» — в меню по Esc.
(function(){
'use strict';
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||!C.HP||typeof step!=='function'||typeof draw!=='function'||typeof addBuilding!=='function'||typeof placeAt!=='function'){
  console.warn('6.29: нет __mfCombat — стены и дроны выключены');return;
}
const $=id=>document.getElementById(id);
const N=window.__mfNet;
const guest=()=>{try{return !!(N&&N.role&&N.role()==='guest');}catch(e){return false;}};
const WALL='wall';
const toast=m=>{try{mf.toast(m);}catch(e){}};
const rnd=(a,b)=>a+Math.random()*(b-a);

// ——— стена: предмет, рецепт, инструмент ———
C.HP[WALL]=300;C.HP.turret=Math.max(C.HP.turret||60,120);
names[WALL]='Стена';buildingNames[WALL]='Стена';
stats[WALL]='Каменная стена, 300 прочности. Дроны не могут пролететь сквозь стены и сначала ломают их. Ставь стены перед турелями, в радиусе их стрельбы (7 клеток).';
if(mf.ITEMS.indexOf(WALL)<0)mf.ITEMS.push(WALL);
mf.CAT[WALL]='build';
const WSVG='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="26" height="20" rx="2" fill="#7b8088" stroke="#262a30" stroke-width="1.6"/><path d="M3 13h26M3 20h26M11 6v7M21 6v7M7 13v7M16 13v7M25 13v7M11 20v6M21 20v6" stroke="#262a30" stroke-width="1.3"/><path d="M5 8h5M14 8h6M23 8h4" stroke="#b9bec6" stroke-width="1.2" opacity=".7"/></svg>';
ICONS[WALL]=WSVG;mf.SV[WALL]=WSVG;
if(!mf.RB[WALL]){const r={id:WALL,out:WALL,n:2,in:{stone:5},t:1,cat:'log'};mf.R.push(r);mf.RB[WALL]=r;}
const side=$('sidebar');
if(side&&!side.querySelector('[data-tool="'+WALL+'"]')){
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=WALL;
  b.innerHTML=WSVG+'<span class="tip">Стена (5 камня → 2 стены)</span>';
  b.onclick=()=>setTool(WALL);
  side.appendChild(b);
}
try{if(Array.isArray(FREE_TOOLS)&&FREE_TOOLS.indexOf(WALL)<0)FREE_TOOLS.push(WALL);}catch(e){}
try{updateLocks();}catch(e){}
const _tob=toolOfBuilding;
toolOfBuilding=function(b){if(b&&b.type===WALL)return WALL;return _tob.apply(this,arguments);};

const wallAt=(cx,cy)=>{if(cx<0||cy<0||cx>=W||cy>=H)return null;const b=buildingAt(cx,cy);return(b&&b.type===WALL&&b.hp>0)?b:null;};
function okCell(x,y){
  if(x<0||y<0||x>=W||y>=H)return false;
  try{return !!canPlace(WALL,x,y);}catch(e){}
  const c=grid[y]&&grid[y][x];return !!c&&c.type!=='water'&&!buildingAt(x,y);
}
function netSend(d){try{if(guest()&&N&&N.act)N.act('mf29',d);}catch(e){}}
function placeWall(x,y,fromNet){
  if(!okCell(x,y))return false;
  if(!fromNet){
    const I=mf.inv();
    if(!(I[WALL]>0)){toast('Нет стен: 5 камня → 2 стены (инвентарь → Логистика)');return false;}
    mf.spend(WALL,1);
  }
  addBuilding({type:WALL,x,y,w:1,h:1});
  if(!fromNet){netSend({k:'wp',x,y});try{mf.render(true);}catch(e){}}
  return true;
}
const _pa=placeAt;
placeAt=function(x,y,fd){
  if(tool===WALL){
    if(x>=0&&y>=0&&x<W&&y<H){
      const ex=buildingAt(x,y);
      if(!(ex&&ex.type==='ruin')){placeWall(x,y);return;}
    }
  }
  return _pa.apply(this,arguments);
};
if(N&&typeof N.on==='function'){
  N.on('mf29',(from,d)=>{if(d&&d.k==='wp'&&Number.isInteger(d.x)&&Number.isInteger(d.y))placeWall(d.x,d.y,true);});
}
if(typeof drawGhost==='function'){
  const _dg=drawGhost;
  drawGhost=function(){
    if(tool===WALL&&mouseX>=0&&mouseY>=0&&mouseX<W&&mouseY<H){
      const sz=S*zoom,px=(mouseX*S-camX)*zoom,py=(mouseY*S-camY)*zoom,ok=okCell(mouseX,mouseY)&&(mf.inv()[WALL]||0)>0;
      ctx.save();ctx.globalAlpha=.6;drawWallTile(px,py,sz,0);ctx.globalAlpha=1;
      ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=2.5*zoom;ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,sz-3*zoom,sz-3*zoom);
      ctx.restore();return;
    }
    return _dg.apply(this,arguments);
  };
}
function drawWallTile(px,py,sz,mask){
  // mask: 1 вверх, 2 вправо, 4 вниз, 8 влево — где соседняя стена
  const m=sz*.07,x0=px+((mask&8)?0:m),x1=px+sz-((mask&2)?0:m),y0=py+((mask&1)?0:m),y1=py+sz-((mask&4)?0:m);
  ctx.fillStyle='#6f757d';ctx.fillRect(x0,y0,x1-x0,y1-y0);
  ctx.fillStyle='#9097a0';ctx.fillRect(x0,y0,x1-x0,Math.max(2,sz*.14));
  ctx.strokeStyle='#23272d';ctx.lineWidth=Math.max(1,zoom);
  ctx.strokeRect(x0+.5,y0+.5,x1-x0-1,y1-y0-1);
  ctx.beginPath();
  const h=(y1-y0)/3;
  for(let i=1;i<3;i++){ctx.moveTo(x0,y0+h*i);ctx.lineTo(x1,y0+h*i);}
  const w=(x1-x0)/2;
  ctx.moveTo(x0+w,y0);ctx.lineTo(x0+w,y0+h);
  ctx.moveTo(x0+w*.5,y0+h);ctx.lineTo(x0+w*.5,y0+h*2);ctx.moveTo(x0+w*1.5,y0+h);ctx.lineTo(x0+w*1.5,y0+h*2);
  ctx.moveTo(x0+w,y0+h*2);ctx.lineTo(x0+w,y1);
  ctx.stroke();
}
function drawWalls(){
  const sz=S*zoom,cw=canvas.width,ch=canvas.height;
  for(const b of buildings){
    if(b.type!==WALL)continue;
    const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
    if(px<-sz||py<-sz||px>cw||py>ch)continue;
    const mask=(wallAt(b.x,b.y-1)?1:0)|(wallAt(b.x+1,b.y)?2:0)|(wallAt(b.x,b.y+1)?4:0)|(wallAt(b.x-1,b.y)?8:0);
    drawWallTile(px,py,sz,mask);
    if(b.hp<b.maxhp*.66){
      ctx.strokeStyle='rgba(20,22,26,.85)';ctx.lineWidth=Math.max(1,1.5*zoom);ctx.beginPath();
      ctx.moveTo(px+sz*.2,py+sz*.15);ctx.lineTo(px+sz*.45,py+sz*.5);ctx.lineTo(px+sz*.35,py+sz*.85);
      if(b.hp<b.maxhp*.33){ctx.moveTo(px+sz*.8,py+sz*.1);ctx.lineTo(px+sz*.6,py+sz*.45);ctx.lineTo(px+sz*.75,py+sz*.9);}
      ctx.stroke();
    }
    if(b.hit&&age-b.hit<8){ctx.fillStyle='rgba(255,90,90,'+(0.4*(1-(age-b.hit)/8)).toFixed(2)+')';ctx.fillRect(px,py,sz,sz);}
  }
}

// ——— дроны ———
const TYPES={
  scout:{hp:18,spd:3.6,dmg:3,cd:.8,rng:3.2,r:.22,wm:1,sz:.2,col:'#b28cff'},
  fighter:{hp:30,spd:2.5,dmg:5,cd:1,rng:3.4,r:.26,wm:1,sz:.26,col:'#e05a5a'},
  breacher:{hp:80,spd:1.7,dmg:10,cd:1.2,rng:2.6,r:.34,wm:2.5,sz:.36,col:'#ff9a3c'}
};
const PEN={turret:-10,belt:14,ubelt:14,pipe:14,undergroundPipe:14,splitter:10,inserter:8,pole:6};
const GRACE=6*60*TPS;
let age=0,hiveTimer=0,peaceSeen=false;
const hives=[],swarms=[],drones=[],fx=[];
const sec=n=>Math.round(n*TPS);
const center=b=>({x:b.x+(b.w||1)/2,y:b.y+(b.h||1)/2});
function rectDist(px,py,b){
  const x0=b.x,x1=b.x+(b.w||1),y0=b.y,y1=b.y+(b.h||1);
  const dx=Math.max(x0-px,0,px-x1),dy=Math.max(y0-py,0,py-y1);
  return Math.hypot(dx,dy);
}
const alive=b=>!!b&&b.hp>0&&buildingAt(b.x,b.y)===b;
function blocked(x,y,r){
  for(const sx of[-r,r])for(const sy of[-r,r]){const w=wallAt(Math.floor(x+sx),Math.floor(y+sy));if(w)return w;}
  return null;
}
function firstWallOnRay(x0,y0,x1,y1){
  const dx=x1-x0,dy=y1-y0,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.35));
  for(let i=0;i<=n;i++){const w=wallAt(Math.floor(x0+dx*i/n),Math.floor(y0+dy*i/n));if(w)return w;}
  return null;
}
function moveDrone(d,dx,dy){
  const len=Math.hypot(dx,dy),n=Math.max(1,Math.ceil(len/.2));
  const sx=dx/n,sy=dy/n;
  for(let i=0;i<n;i++){
    let w=blocked(d.x+sx,d.y,d.r);
    if(!w)d.x+=sx;else{d.bump=w;d.bumpT=age;}
    w=blocked(d.x,d.y+sy,d.r);
    if(!w)d.y+=sy;else{d.bump=w;d.bumpT=age;}
  }
}
function removeDrone(d,silent){
  const i=drones.indexOf(d);if(i>=0)drones.splice(i,1);
  const t=C.targets.indexOf(d);if(t>=0)C.targets.splice(t,1);
  if(d.sw){const j=d.sw.members.indexOf(d);if(j>=0)d.sw.members.splice(j,1);}
  if(!silent)fx.push({x:d.x,y:d.y,t:age,c:TYPES[d.role].col});
}
function mkDrone(sw,role){
  const T=TYPES[role],h=sw.hive,a=Math.random()*6.283;
  const d={kind:'drone',role,sw,x:h.x+Math.cos(a)*1.6,y:h.y+Math.sin(a)*1.6,hp:T.hp,maxhp:T.hp,cd:Math.floor(Math.random()*TPS),
    ang:a,off:Math.random()*6.283,orb:1.5+Math.random()*1.8,r:T.r,rot:Math.random()*6.283,
    onDeath:dd=>{removeDrone(dd,false);}};
  C.addTarget(d);drones.push(d);sw.members.push(d);return d;
}
function mkSwarm(h,size,instant){
  const nB=size>=9?2:(size>=6?1:0),nS=size>=7?2:1,roles=[];
  for(let i=0;i<nB;i++)roles.push('breacher');
  for(let i=0;i<nS;i++)roles.push('scout');
  while(roles.length<size)roles.push('fighter');
  const sw={hive:h,size,roles,state:'gather',members:[],spawned:0,lx:h.x,ly:h.y,obj:null,target:null,breach:null,breachUntil:0,
    rally:null,t0:age,waitT:0,evalT:0,objT:0,retreated:false,instant:!!instant,total:size};
  swarms.push(sw);h.swarm=sw;return sw;
}
function intervalTicks(){return sec(Math.max(110,260-buildings.length*.6)*rnd(.85,1.15));}
function startSwarm(h,opts){
  if(!h||h.swarm||drones.length>34)return null;
  opts=opts||{};
  const threat=Math.min(5,Math.floor(buildings.length/80));
  const size=opts.size||Math.max(5,Math.min(10,5+threat+(Math.random()<.5?1:0)));
  const sw=mkSwarm(h,size,opts.instant);
  return sw;
}
function pickObjective(sw){
  const L={x:sw.lx,y:sw.ly};let best=null,bs=1e9;
  for(const b of buildings){
    if(b.type==='ruin'||b.type===WALL||!(b.hp>0))continue;
    const c=center(b),s=Math.hypot(c.x-L.x,c.y-L.y)+(PEN[b.type]||0);
    if(s<bs){bs=s;best=b;}
  }
  sw.obj=best;sw.objT=age;
  return best;
}
function pickTarget(sw){
  if(!alive(sw.obj)||age-sw.objT>sec(4))pickObjective(sw);
  if(!sw.obj){sw.target=null;return;}
  const oc=center(sw.obj);
  let w=(sw.breach&&alive(sw.breach)&&age<sw.breachUntil)?sw.breach:null;
  if(!w)w=firstWallOnRay(sw.lx,sw.ly,oc.x,oc.y);
  sw.target=w||sw.obj;
}
function centroid(sw){
  let x=0,y=0;const m=sw.members;
  for(const d of m){x+=d.x;y+=d.y;}
  return m.length?{x:x/m.length,y:y/m.length}:{x:sw.lx,y:sw.ly};
}
function finish(sw,retreated){
  for(const d of sw.members.slice())removeDrone(d,true);
  const i=swarms.indexOf(sw);if(i>=0)swarms.splice(i,1);
  const h=sw.hive;
  if(h){h.swarm=null;h.next=age+Math.round(intervalTicks()*(retreated?.6:1));}
}
function dirTo(d,gx,gy){const dx=gx-d.x,dy=gy-d.y,l=Math.hypot(dx,dy)||1;return{dx:dx/l,dy:dy/l,l};}
function steer(d,gx,gy,speedMul,stop){
  const T=TYPES[d.role],v=T.spd/TPS*(speedMul||1),q=dirTo(d,gx,gy);
  let step=Math.min(v,Math.max(0,q.l-(stop||0)));
  let vx=q.dx*step,vy=q.dy*step;
  // отталкивание от соседей, чтобы не слипались
  for(const o of d.sw.members){
    if(o===d)continue;
    const ox=d.x-o.x,oy=d.y-o.y,dd=Math.hypot(ox,oy);
    if(dd>0&&dd<.7){vx+=ox/dd*v*.35*(.7-dd)/.7;vy+=oy/dd*v*.35*(.7-dd)/.7;}
  }
  moveDrone(d,vx,vy);
}
function shoot(d,tg,sw){
  const T=TYPES[d.role],c=center(tg);
  C.damage(tg,T.dmg*(tg.type===WALL?T.wm:1));
  tg.hit=age;
  C.tracers.push({x0:d.x,y0:d.y,x1:c.x,y1:c.y,t:tick,c:d.role==='breacher'?'#ffb347':'#ff5a5a'});
  d.cd=sec(T.cd);
}
function updDrone(d,sw){
  const T=TYPES[d.role];
  d.rot+=.5;if(d.cd>0)d.cd--;
  const h=sw.hive;
  if(sw.state==='gather'){
    d.ang+=.025;steer(d,h.x+Math.cos(d.ang)*d.orb,h.y+Math.sin(d.ang)*d.orb,.8,.05);return;
  }
  if(sw.state==='retreat'){
    if(h){steer(d,h.x,h.y,1.3,0);if(Math.hypot(h.x-d.x,h.y-d.y)<1.4){removeDrone(d,true);}}
    else steer(d,d.x+(d.x-sw.lx),d.y+(d.y-sw.ly),1.3,0);
    return;
  }
  if(sw.state==='march'){
    steer(d,sw.lx+Math.cos(d.off)*(1+d.orb*.5),sw.ly+Math.sin(d.off)*(1+d.orb*.5),1.45,.1);return;
  }
  // штурм
  const tg=sw.target;
  if(!tg||!alive(tg)){steer(d,sw.lx,sw.ly,1,.5);return;}
  const c=center(tg),r=rectDist(d.x,d.y,tg);
  // линия огня: по не-стене нельзя бить сквозь стену
  let fire=true;
  if(tg.type!==WALL&&r<=T.rng+.5){
    const w=firstWallOnRay(d.x,d.y,c.x,c.y);
    if(w){fire=false;sw.breach=w;sw.breachUntil=age+sec(5);}
  }
  const hold=T.rng*.82;
  if(r>hold){
    steer(d,c.x,c.y,1,0);
  }else{
    // держим дистанцию, слегка раскачиваясь по дуге со стороны подлёта
    if(d.tg!==tg){d.tg=tg;d.base=Math.atan2(d.y-c.y,d.x-c.x);}
    const a=d.base+Math.sin(age/40+d.off)*.9;
    steer(d,c.x+Math.cos(a)*hold,c.y+Math.sin(a)*hold,.5,.05);
  }
  if(d.bump&&age-d.bumpT<4&&tg.type!==WALL&&d.bump.hp>0){sw.breach=d.bump;sw.breachUntil=age+sec(5);}
  if(fire&&r<=T.rng&&d.cd<=0)shoot(d,tg,sw);
}
function updSwarm(sw){
  const h=sw.hive;
  sw.members=sw.members.filter(d=>d.hp>0&&drones.indexOf(d)>=0);
  const nAlive=sw.members.length;
  if(sw.state==='gather'){
    sw.lx=h.x;sw.ly=h.y;
    if(sw.spawned<sw.size&&(sw.instant||(age-sw.t0)%sec(.6)===0)){
      const n=sw.instant?sw.size-sw.spawned:1;
      for(let i=0;i<n;i++){mkDrone(sw,sw.roles[sw.spawned]);sw.spawned++;}
    }
    if(sw.spawned>=sw.size&&age-sw.t0>(sw.instant?sec(1):sw.size*sec(.6)+sec(2))){
      const o=pickObjective(sw);
      if(!o||Math.hypot(center(o).x-h.x,center(o).y-h.y)>140){finish(sw,false);return;}
      const oc=center(o),dx=h.x-oc.x,dy=h.y-oc.y,l=Math.hypot(dx,dy)||1,R=Math.min(10,l);
      sw.rally={x:oc.x+dx/l*R,y:oc.y+dy/l*R};
      sw.state='march';sw.waitT=0;
      const dirs=['востока','юго-востока','юга','юго-запада','запада','северо-запада','севера','северо-востока'];
      const ang=Math.atan2(h.y-oc.y,h.x-oc.x),ix=((Math.round(ang/(Math.PI/4))%8)+8)%8;
      toast('⚠ Стая из '+sw.size+' дронов летит с '+dirs[ix]);
    }
    return;
  }
  if(nAlive===0){finish(sw,sw.retreated);return;}
  if(sw.state==='march'){
    const cen=centroid(sw);let sum=0;
    for(const d of sw.members)sum+=Math.hypot(d.x-sw.lx,d.y-sw.ly);
    const avg=sum/nAlive,q=dirTo({x:sw.lx,y:sw.ly},sw.rally.x,sw.rally.y);
    if(q.l>.6&&avg<4.5){const v=1.75/TPS*1.1;sw.lx+=q.dx*Math.min(v,q.l);sw.ly+=q.dy*Math.min(v,q.l);}
    else if(q.l<=.6){
      sw.waitT++;
      if(sw.waitT>sec(4)||(avg<2.6&&sw.waitT>sec(1))){sw.state='assault';sw.evalT=0;}
    }
    if(sw.instant&&age-sw.t0>sec(2)){sw.state='assault';sw.evalT=0;}
    return;
  }
  if(sw.state==='assault'){
    const cen=centroid(sw);sw.lx=cen.x;sw.ly=cen.y;
    if(age>=sw.evalT){pickTarget(sw);sw.evalT=age+20;}
    const hasB=sw.members.some(d=>d.role==='breacher');
    if(!sw.retreated&&sw.hive&&hives.indexOf(sw.hive)>=0&&nAlive<=Math.ceil(sw.total/3)&&!hasB){sw.state='retreat';sw.retreated=true;}
    if(!sw.obj&&nAlive>0){/* целей нет — стая кружит */}
  }
  if(sw.state==='retreat'){const cen=centroid(sw);sw.lx=cen.x;sw.ly=cen.y;}
}
// ——— улья ———
function findHiveSpot(cx,cy,r0,r1){
  for(let k=0;k<50;k++){
    const a=Math.random()*6.283,r=rnd(r0,r1),x=Math.floor(cx+Math.cos(a)*r),y=Math.floor(cy+Math.sin(a)*r);
    if(x<4||y<4||x>=W-4||y>=H-4)continue;
    try{if(typeof ensureArea==='function')ensureArea(x-3,y-3,x+3,y+3);}catch(e){}
    let ok=true;
    for(let dy=-2;dy<=2&&ok;dy++)for(let dx=-2;dx<=2;dx++){
      const c=grid[y+dy]&&grid[y+dy][x+dx];
      if(!c||c.type==='water'||buildingAt(x+dx,y+dy)){ok=false;break;}
    }
    if(!ok)continue;
    if(hives.some(h=>Math.hypot(h.x-x,h.y-y)<30))continue;
    return{x:x+.5,y:y+.5};
  }
  return null;
}
function baseCenter(){
  let x=0,y=0,n=0;
  for(const b of buildings){if(b.type==='ruin')continue;x+=b.x;y+=b.y;n++;}
  if(n)return{x:x/n,y:y/n};
  return{x:(camX+canvas.width/zoom/2)/S,y:(camY+canvas.height/zoom/2)/S};
}
function makeHive(r0,r1,center0){
  const c=center0||baseCenter(),p=findHiveSpot(c.x,c.y,r0,r1);
  if(!p)return null;
  const h={kind:'hive',x:p.x,y:p.y,hp:400,maxhp:400,swarm:null,next:Math.max(GRACE,age+sec(rnd(60,120))),defNext:0,seed:Math.random()*10,lastHp:400,
    onDeath:hv=>{
      const i=hives.indexOf(hv);if(i>=0)hives.splice(i,1);
      if(hv.swarm){hv.swarm.hive=null;if(hv.swarm.state==='gather')finish(hv.swarm,false);}
      fx.push({x:hv.x,y:hv.y,t:age,c:'#c05ad0',big:1});
      toast('🐝 Улей уничтожен!');hiveTimer=age+sec(120);
    }};
  C.addTarget(h);hives.push(h);return h;
}
function hiveTick(){
  const want=Math.max(1,Math.min(4,1+Math.floor(buildings.length/70)));
  if(buildings.length>=12&&hives.length<want&&age>=hiveTimer){
    makeHive(40,70);hiveTimer=age+sec(25);
  }
  for(const h of hives){
    if(h.hp<h.lastHp-1&&!h.swarm&&age>=h.defNext&&buildings.length){
      startSwarm(h,{size:5,instant:true});h.defNext=age+sec(60);
    }
    h.lastHp=Math.min(h.maxhp,h.hp+0.01);
    if(h.hp<h.maxhp&&age%TPS===0)h.hp=Math.min(h.maxhp,h.hp+1.5);
    if(!h.swarm&&age>=h.next&&drones.length<30&&buildings.some(b=>b.type!=='ruin'&&b.type!==WALL)){startSwarm(h);}
  }
}
function clearAll(){
  for(const d of drones.slice())removeDrone(d,true);
  for(const h of hives.slice()){const t=C.targets.indexOf(h);if(t>=0)C.targets.splice(t,1);}
  hives.length=0;swarms.length=0;fx.length=0;
}
function droneTick(){
  age++;
  if(C.peaceful){if(!peaceSeen){clearAll();peaceSeen=true;}return;}
  if(peaceSeen){peaceSeen=false;hiveTimer=age+sec(30);}
  for(const b of buildings)if(b.type===WALL&&b.hit&&age-b.hit>20)b.hit=0;
  hiveTick();
  for(const sw of swarms.slice()){
    updSwarm(sw);
    for(const d of sw.members.slice())updDrone(d,sw);
  }
  while(fx.length&&age-fx[0].t>30)fx.shift();
}
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(!guest()){try{droneTick();}catch(e){console.warn('6.29 step',e);}}
  return r;
};

// ——— отрисовка ———
function drawHive(h,sz){
  const px=(h.x*S-camX)*zoom,py=(h.y*S-camY)*zoom,r=sz*1.25;
  const pul=1+Math.sin(age/14+h.seed)*.05;
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(px,py+r*.5,r*1.05,r*.45,0,0,Math.PI*2);ctx.fill();
  const g=ctx.createRadialGradient(px,py-r*.2,r*.1,px,py,r*pul);
  g.addColorStop(0,'#8a3a8f');g.addColorStop(.6,'#4a1d52');g.addColorStop(1,'#25102c');
  ctx.fillStyle=g;ctx.strokeStyle='#14081a';ctx.lineWidth=2*zoom;
  ctx.beginPath();for(let i=0;i<10;i++){const a=i/10*6.283,k=1+.1*Math.sin(i*2.3+h.seed);ctx.lineTo(px+Math.cos(a)*r*pul*k,py+Math.sin(a)*r*.82*pul*k);}
  ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#1a0b20';
  for(let i=0;i<5;i++){const a=i*1.26+h.seed;ctx.beginPath();ctx.ellipse(px+Math.cos(a)*r*.5,py+Math.sin(a)*r*.38,r*.13,r*.09,0,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='rgba(255,90,200,'+(0.45+0.25*Math.sin(age/10+h.seed)).toFixed(2)+')';
  ctx.beginPath();ctx.arc(px,py-r*.05,r*.2,0,Math.PI*2);ctx.fill();
  if(h.hp<h.maxhp){
    const f=Math.max(0,h.hp/h.maxhp);
    ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(px-r,py-r*1.05,r*2,4*zoom);
    ctx.fillStyle='#ff5a5a';ctx.fillRect(px-r,py-r*1.05,r*2*f,4*zoom);
  }
  ctx.restore();
}
function drawDrone(d,sz){
  const T=TYPES[d.role],px=(d.x*S-camX)*zoom,py=(d.y*S-camY)*zoom,r=sz*T.sz*1.5,bob=Math.sin(age/9+d.off)*2*zoom;
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(px,py+r*1.2,r*.9,r*.35,0,0,Math.PI*2);ctx.fill();
  ctx.translate(px,py+bob);
  ctx.strokeStyle='#1a1214';ctx.lineWidth=Math.max(1,1.6*zoom);
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4,rx=Math.cos(a)*r*1.05,ry=Math.sin(a)*r*1.05;
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(rx,ry);ctx.stroke();
    ctx.fillStyle='rgba(200,210,220,.55)';ctx.beginPath();ctx.ellipse(rx,ry,r*.55,r*.55*Math.abs(Math.cos(d.rot+i)),0,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle=T.col;ctx.beginPath();
  if(d.role==='breacher'){ctx.rect(-r*.55,-r*.55,r*1.1,r*1.1);}else ctx.arc(0,0,r*.6,0,Math.PI*2);
  ctx.fill();ctx.stroke();
  if(d.role==='breacher'){ctx.fillStyle='#5a3a1a';ctx.fillRect(-r*.55,-r*.12,r*1.1,r*.24);}
  ctx.fillStyle='#fff3a0';ctx.beginPath();ctx.arc(0,0,r*.2,0,Math.PI*2);ctx.fill();
  ctx.restore();
  if(d.hp<d.maxhp){
    const f=Math.max(0,d.hp/d.maxhp);
    ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(px-r,py-r*1.9,r*2,3*zoom);
    ctx.fillStyle='#ff5a5a';ctx.fillRect(px-r,py-r*1.9,r*2*f,3*zoom);
  }
  if(d.bump&&age-d.bumpT<6&&d.bump.hp>0){
    const c=center(d.bump),bx=(c.x*S-camX)*zoom,by=(c.y*S-camY)*zoom;
    ctx.strokeStyle='rgba(120,220,255,'+(0.7*(1-(age-d.bumpT)/6)).toFixed(2)+')';ctx.lineWidth=2*zoom;
    ctx.beginPath();ctx.arc((px+bx)/2,(py+by)/2,sz*.18,0,Math.PI*2);ctx.stroke();
  }
}
const _draw=draw;
draw=function(){
  // 6.02 рисует любые цели красным шестиугольником — прячем дронов и улья на время его отрисовки, рисуем свои
  const hid=C.targets.filter(t=>t.kind==='drone'||t.kind==='hive');
  for(const t of hid){const i=C.targets.indexOf(t);if(i>=0)C.targets.splice(i,1);}
  let r;
  try{r=_draw.apply(this,arguments);}finally{for(const t of hid)C.targets.push(t);}
  try{
    drawWalls();
    const sz=S*zoom,cw=canvas.width,ch=canvas.height;
    for(const h of hives){const px=(h.x*S-camX)*zoom,py=(h.y*S-camY)*zoom;if(px>-sz*3&&py>-sz*3&&px<cw+sz*3&&py<ch+sz*3)drawHive(h,sz);}
    for(const d of drones){const px=(d.x*S-camX)*zoom,py=(d.y*S-camY)*zoom;if(px>-sz&&py>-sz&&px<cw+sz&&py<ch+sz)drawDrone(d,sz);}
    for(const f of fx){
      const k=(age-f.t)/(f.big?30:14);if(k>1)continue;
      const px=(f.x*S-camX)*zoom,py=(f.y*S-camY)*zoom;
      ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle=f.c;ctx.lineWidth=2*zoom;
      ctx.beginPath();ctx.arc(px,py,sz*(f.big?1+k*2.2:.2+k*.7),0,Math.PI*2);ctx.stroke();ctx.restore();
    }
  }catch(e){}
  return r;
};

// ——— меню: тестовая стая ———
(function(){
  const menu=$('menuPanel');if(!menu)return;
  const btn=document.createElement('button');
  btn.className='tbtn';btn.id='mfDroneBtn';btn.textContent='🐝 Стая дронов сейчас (тест)';
  btn.onclick=()=>{
    if(C.peaceful){toast('Включён мирный режим — выключи его, чтобы выпустить стаю');return;}
    const c=baseCenter();
    let h=hives.find(x=>!x.swarm);
    if(!h)h=makeHive(26,34,c);
    if(!h){toast('Не нашёл место для улья');return;}
    h.next=age;
    startSwarm(h,{size:Math.round(rnd(7,10)),instant:true});
    menu.classList.remove('open');
  };
  const sg=$('saveGame');
  if(sg)menu.insertBefore(btn,sg);else menu.appendChild(btn);
  ['mousedown','touchstart','pointerdown'].forEach(ev=>btn.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
})();

window.__mfDrones={hives,swarms,drones,TYPES,startSwarm,makeHive,clearAll,get age(){return age;},placeWall,firstWallOnRay};
})();
