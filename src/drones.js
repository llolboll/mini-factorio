// 6.35 — волны зависят от загрязнения: первая не раньше 15 минут игры; улей атакует, только если в его чанке есть загрязнение (от 30), а каждый дрон при вылете «съедает» его (разведчик 4, боец 8, таранщик 24). Не хватает загрязнения — стая вылетает меньше или не вылетает совсем.
// 6.30 — стены и дроны. Стена (камень) — блок с прочностью; дроны не могут пролететь через стены (над ними «невидимая стена»), поэтому сначала ломают их, а потом добираются до турелей.
// • Стена: рецепт «5 камня → 2 стены» (инвентарь → Логистика), инструмент «Стена» (его можно положить в хотбар). Прочность 300, ломается и чинится как остальные здания (руины, 🔧).
// • Улья: враги-дроны живут в ульях в 40–70 клетках от базы. Улей 400 прочности, турели могут стрелять по нему. Улья появляются, когда на базе уже есть 12+ построек (мирный режим их отключает).
// • Стая: от 5 до 10 дронов, собираются у улья (по одному вылетают), затем строем идут к точке сбора в 10 клетках от цели и ждут отставших, после чего атакуют все вместе.
//   Роли: разведчик (быстрый, хрупкий), боец (основная масса), таранщик (медленный, крепкий, ×2.5 урона по стенам, в стае от 6 дронов).
//   Тактика: цель стаи — ближайшая постройка, турели в приоритете, ленты и трубы в последнюю очередь. Если на линии до цели есть стена — все бьют стену. Стрелять сквозь стену по турели дроны не могут (нет «линии огня»).
//   Если дрон упёрся в стену, стая запоминает её как преграду и ломает. Когда в стае остаётся ≤ 1/3 и таранщиков нет, она отступает к улью. Если ударить по улью, он выпускает защитную стаю из 5 дронов.
// • 6.30: улья и летящие стаи сохраняются в мир (поле mfDz в сохранении); гостю хост шлёт позиции дронов и ульев ~7 раз в секунду (только отрисовка, бой считает хост);
//   улья и дроны видны на миникарте и большой карте (слой «🐝 Улья и дроны»); у уже построенных турелей прочность поднимается до 120.
// • Загрязнение включается автоматически (patch 6.09 его выключал); у улья над ним показывается ☁ с текущим уровнем в его чанке.
// • Бой считает только хост (и одиночная игра). Тестовая кнопка «🐝 Стая дронов сейчас» — в меню по Esc.
(function(){
'use strict';
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||!C.HP||typeof step!=='function'||typeof draw!=='function'||typeof addBuilding!=='function'||typeof placeAt!=='function'){
  console.warn('6.29: нет __mfCombat — стены и дроны выключены');return;
}
const $=id=>document.getElementById(id);
const N=window.__mfNet;
const guest=()=>{try{return !!(N&&N.role&&N.role()==='guest');}catch(e){return false;}};
const isHost=()=>{try{return !!(N&&N.role&&N.role()==='host'&&N.players()>1);}catch(e){return false;}};
const WALL='wall';
const toast=m=>{try{mf.toast(m);}catch(e){}};
const alertAll=m=>{toast(m);try{if(isHost()&&N.msg)N.msg('dzt',m);}catch(e){}};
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
const ROLES=['scout','fighter','breacher'];
const PEN={turret:-10,belt:14,ubelt:14,pipe:14,undergroundPipe:14,splitter:10,inserter:8,pole:6};
const FIRST_WAVE=15*60*TPS,START_POL=30,COST={scout:4,fighter:8,breacher:24};
const played=()=>(typeof tick==='number'&&isFinite(tick)?tick:age);
const polAt=h=>{const A=window.__mfPollution;return A&&A.at?A.at(h.x,h.y):0;};
function polTake(h,n){
  const A=window.__mfPollution;if(!A||!h)return false;
  const cx=Math.floor(h.x/A.CH),cy=Math.floor(h.y/A.CH);
  if(A.atChunk(cx,cy)<n)return false;
  return A.consume(cx,cy,n)>=n-1e-6;
}
try{const A=window.__mfPollution;if(A&&typeof A.setEnabled==='function'&&typeof A.enabled==='function'&&!A.enabled())A.setEnabled(true);}catch(e){}
let age=0,hiveTimer=0,peaceSeen=false,idc=0;
const hives=[],swarms=[],drones=[],fx=[];
const remote={hives:[],drones:[],rt:0},gH=new Map(),gD=new Map();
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
  const T=TYPES[role],h=sw.hive,a=Math.random()*6.283,bx=h?h.x:sw.lx,by=h?h.y:sw.ly;
  const d={kind:'drone',id:++idc,role,sw,x:bx+Math.cos(a)*1.6,y:by+Math.sin(a)*1.6,hp:T.hp,maxhp:T.hp,cd:Math.floor(Math.random()*TPS),
    ang:a,off:Math.random()*6.283,orb:1.5+Math.random()*1.8,r:T.r,rot:Math.random()*6.283,
    onDeath:dd=>{removeDrone(dd,false);}};
  C.addTarget(d);drones.push(d);sw.members.push(d);return d;
}
function mkSwarm(h,size,instant){
  const nB=size>=9?2:(size>=6?1:0),nS=size>=7?2:1,roles=[];
  for(let i=0;i<nB;i++)roles.push('breacher');
  for(let i=0;i<nS;i++)roles.push('scout');
  while(roles.length<size)roles.push('fighter');
  const sw={hive:h,size,roles,state:'gather',members:[],spawned:0,lx:h?h.x:0,ly:h?h.y:0,obj:null,target:null,breach:null,breachUntil:0,
    rally:null,t0:age,waitT:0,evalT:0,objT:0,retreated:false,instant:!!instant,total:size};
  swarms.push(sw);if(h)h.swarm=sw;return sw;
}
function intervalTicks(){return sec(Math.max(110,260-buildings.length*.6)*rnd(.85,1.15));}
function startSwarm(h,opts){
  if(!h||h.swarm||drones.length>34)return null;
  opts=opts||{};
  const threat=Math.min(5,Math.floor(buildings.length/80));
  const size=opts.size||Math.max(5,Math.min(10,5+threat+(Math.random()<.5?1:0)));
  const sw=mkSwarm(h,size,opts.instant);
  sw.free=!!opts.free;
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
    if(!h)return;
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
    if(!h){finish(sw,false);return;}
    sw.lx=h.x;sw.ly=h.y;
    if(sw.spawned<sw.size&&(sw.instant||(age-sw.t0)%sec(.6)===0)){
      const n=sw.instant?sw.size-sw.spawned:1;
      for(let i=0;i<n;i++){
        const role=sw.roles[sw.spawned];
        if(!sw.free&&!polTake(h,COST[role])){if(!sw.starveT)sw.starveT=age;break;}
        mkDrone(sw,role);sw.spawned++;sw.starveT=0;
      }
    }
    if(sw.spawned<sw.size&&sw.starveT&&age-sw.starveT>sec(25)){
      if(sw.spawned>=3){sw.size=sw.spawned;sw.roles=sw.roles.slice(0,sw.spawned);sw.total=sw.spawned;}
      else{finish(sw,false);return;}
    }
    if(sw.spawned>=sw.size&&age-sw.t0>(sw.instant?sec(1):sw.size*sec(.6)+sec(2))){
      const o=pickObjective(sw);
      if(!o||Math.hypot(center(o).x-h.x,center(o).y-h.y)>140){finish(sw,false);return;}
      const oc=center(o),dx=h.x-oc.x,dy=h.y-oc.y,l=Math.hypot(dx,dy)||1,R=Math.min(10,l);
      sw.rally={x:oc.x+dx/l*R,y:oc.y+dy/l*R};
      sw.state='march';sw.waitT=0;
      const dirs=['востока','юго-востока','юга','юго-запада','запада','северо-запада','севера','северо-востока'];
      const ang=Math.atan2(h.y-oc.y,h.x-oc.x),ix=((Math.round(ang/(Math.PI/4))%8)+8)%8;
      alertAll('⚠ Стая из '+sw.size+' дронов летит с '+dirs[ix]);
    }
    return;
  }
  if(nAlive===0){finish(sw,sw.retreated);return;}
  if(sw.state==='march'){
    let sum=0;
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
function mkHive(x,y,o){
  o=o||{};
  const hp0=o.hp||400;
  const h={kind:'hive',id:++idc,x,y,hp:hp0,maxhp:400,swarm:null,next:o.next!==undefined?age+o.next:age+sec(rnd(60,120)),defNext:0,
    seed:Number.isFinite(o.seed)?o.seed:Math.random()*10,lastHp:hp0,
    onDeath:hv=>{
      const i=hives.indexOf(hv);if(i>=0)hives.splice(i,1);
      if(hv.swarm){hv.swarm.hive=null;if(hv.swarm.state==='gather')finish(hv.swarm,false);}
      fx.push({x:hv.x,y:hv.y,t:age,c:'#c05ad0',big:1});
      alertAll('🐝 Улей уничтожен!');hiveTimer=age+sec(120);
    }};
  C.addTarget(h);hives.push(h);return h;
}
function makeHive(r0,r1,center0){
  const c=center0||baseCenter(),p=findHiveSpot(c.x,c.y,r0,r1);
  if(!p)return null;
  return mkHive(p.x,p.y);
}
function hiveTick(){
  const want=Math.max(1,Math.min(4,1+Math.floor(buildings.length/70)));
  if(buildings.length>=12&&hives.length<want&&age>=hiveTimer){
    makeHive(32,56);hiveTimer=age+sec(25);
  }
  for(const h of hives){
    if(h.hp<h.lastHp-1&&!h.swarm&&age>=h.defNext&&buildings.length){
      startSwarm(h,{size:5,instant:true,free:true});h.defNext=age+sec(60);
    }
    h.lastHp=Math.min(h.maxhp,h.hp+0.01);
    if(h.hp<h.maxhp&&age%TPS===0)h.hp=Math.min(h.maxhp,h.hp+1.5);
    if(!h.swarm&&age>=h.next&&played()>=FIRST_WAVE&&polAt(h)>=START_POL&&drones.length<30&&buildings.some(b=>b.type!=='ruin'&&b.type!==WALL)){startSwarm(h);}
  }
}
function clearAll(){
  for(const d of drones.slice())removeDrone(d,true);
  for(const h of hives.slice()){const t=C.targets.indexOf(h);if(t>=0)C.targets.splice(t,1);}
  hives.length=0;swarms.length=0;fx.length=0;
}
function pack(){
  return{h:hives.map(h=>[h.id,+h.x.toFixed(1),+h.y.toFixed(1),Math.round(h.hp)]),
    d:drones.map(d=>[d.id,+d.x.toFixed(2),+d.y.toFixed(2),ROLES.indexOf(d.role),Math.round(d.hp)])};
}
function droneTick(){
  age++;
  if(age%TPS===0)for(const b of buildings)if(b.type==='turret'&&b.maxhp&&b.maxhp<120){b.hp=Math.min(120,b.hp/b.maxhp*120);b.maxhp=120;}
  if(C.peaceful){
    if(!peaceSeen){clearAll();peaceSeen=true;}
    if(age%8===0&&isHost()&&N.msg)N.msg('dz',pack());
    return;
  }
  if(peaceSeen){peaceSeen=false;hiveTimer=age+sec(30);}
  for(const b of buildings)if(b.type===WALL&&b.hit&&age-b.hit>20)b.hit=0;
  hiveTick();
  for(const sw of swarms.slice()){
    updSwarm(sw);
    for(const d of sw.members.slice())updDrone(d,sw);
  }
  while(fx.length&&age-fx[0].t>30)fx.shift();
  if(age%4===0&&isHost()&&N.msg)N.msg('dz',pack());
}

// ——— сохранение в мир ———
function saveState(){
  if(!hives.length&&!swarms.length)return null;
  const sw=[];
  for(const s of swarms){
    const hx=hives.indexOf(s.hive);
    if(hx<0&&s.state==='gather')continue;
    sw.push({h:hx,size:s.size,total:s.total,state:s.state,ret:s.retreated?1:0,lx:+s.lx.toFixed(2),ly:+s.ly.toFixed(2),rally:s.rally,roles:s.roles,spawned:s.spawned,
      m:s.members.map(d=>[d.role,+d.x.toFixed(2),+d.y.toFixed(2),Math.round(d.hp)])});
  }
  return{v:1,hives:hives.map(h=>({x:h.x,y:h.y,hp:Math.round(h.hp),n:Math.max(0,h.next-age),s:+h.seed.toFixed(3)})),swarms:sw,ht:Math.max(0,hiveTimer-age)};
}
function loadState(d){
  clearAll();
  if(!d||!Array.isArray(d.hives))return;
  const ok=v=>typeof v==='number'&&isFinite(v);
  const hv=d.hives.slice(0,8).map(o=>(o&&ok(o.x)&&ok(o.y))?mkHive(o.x,o.y,{hp:Math.max(1,Math.min(400,ok(o.hp)?o.hp:400)),next:ok(o.n)?Math.max(0,o.n):undefined,seed:ok(o.s)?o.s:undefined}):null);
  hiveTimer=age+(ok(d.ht)?Math.max(0,d.ht):0);
  const STATES=['gather','march','assault','retreat'];
  for(const o of (Array.isArray(d.swarms)?d.swarms:[]).slice(0,8)){
    if(!o||STATES.indexOf(o.state)<0)continue;
    const h=hv[o.h]||null;
    if(!h&&o.state==='gather')continue;
    if(h&&h.swarm)continue;
    const roles=(Array.isArray(o.roles)?o.roles:[]).filter(r=>ROLES.indexOf(r)>=0).slice(0,10);
    if(!roles.length)continue;
    const sw=mkSwarm(h,Math.max(roles.length,Math.min(10,o.size|0)),false);
    sw.roles=roles;sw.total=Math.max(1,Math.min(10,(o.total|0)||roles.length));sw.state=o.state;sw.retreated=!!o.ret;
    if(ok(o.lx)&&ok(o.ly)){sw.lx=o.lx;sw.ly=o.ly;}
    sw.spawned=Math.max(0,Math.min(roles.length,o.spawned|0));
    sw.t0=age-sw.spawned*sec(.6);
    if(o.rally&&ok(o.rally.x)&&ok(o.rally.y))sw.rally={x:o.rally.x,y:o.rally.y};
    for(const m of (Array.isArray(o.m)?o.m:[]).slice(0,10)){
      if(!Array.isArray(m)||ROLES.indexOf(m[0])<0||!ok(m[1])||!ok(m[2]))continue;
      const dd=mkDrone(sw,m[0]);dd.x=m[1];dd.y=m[2];dd.hp=Math.max(1,Math.min(TYPES[m[0]].hp,ok(m[3])?m[3]:TYPES[m[0]].hp));
    }
    if(sw.state==='march'&&!sw.rally)sw.state='assault';
    if(sw.state!=='gather'&&!sw.members.length)finish(sw,false);
  }
}
const _snap=snapshot;
snapshot=function(){
  const s=_snap.apply(this,arguments);
  try{const z=saveState();if(z)s.mfDz=z;else delete s.mfDz;}catch(e){}
  return s;
};
const _rs=restoreSave;
restoreSave=function(d){
  const r=_rs.apply(this,arguments);
  try{loadState(d&&d.mfDz);}catch(e){console.warn('6.30 load',e);}
  return r;
};
if(typeof startGame==='function'){
  const _sg=startGame;
  startGame=function(){try{clearAll();}catch(e){}return _sg.apply(this,arguments);};
}

// ——— гость: состояние дронов от хоста ———
if(N&&typeof N.onMsg==='function'){
  N.onMsg('dz',(from,d)=>{
    if(!guest()||!d||!Array.isArray(d.h)||!Array.isArray(d.d))return;
    remote.hives=d.h.slice(0,10);remote.drones=d.d.slice(0,60);remote.rt=performance.now();
  });
  N.onMsg('dzt',(from,t)=>{if(guest()&&typeof t==='string')toast(t.slice(0,120));});
}
function syncRemote(){
  const fresh=performance.now()-remote.rt<2500;
  const seenH=new Set(),seenD=new Set();
  if(fresh){
    for(const a of remote.hives){
      if(!Array.isArray(a)||!isFinite(a[1])||!isFinite(a[2]))continue;
      let h=gH.get(a[0]);if(!h){h={kind:'hive',x:a[1],y:a[2],maxhp:400,seed:a[0]%10};gH.set(a[0],h);}
      h.hp=a[3];seenH.add(a[0]);
    }
    for(const a of remote.drones){
      if(!Array.isArray(a)||!isFinite(a[1])||!isFinite(a[2])||!ROLES[a[3]])continue;
      let d=gD.get(a[0]);
      if(!d){d={kind:'drone',role:ROLES[a[3]],x:a[1],y:a[2],off:a[0]*1.7,rot:0};gD.set(a[0],d);}
      d.tx=a[1];d.ty=a[2];d.hp=a[4];d.maxhp=TYPES[d.role].hp;seenD.add(a[0]);
    }
  }
  for(const k of Array.from(gH.keys()))if(!seenH.has(k))gH.delete(k);
  for(const k of Array.from(gD.keys()))if(!seenD.has(k))gD.delete(k);
  for(const d of gD.values()){d.x+=(d.tx-d.x)*.35;d.y+=(d.ty-d.y)*.35;d.rot+=.5;}
}
const viewHives=()=>guest()?Array.from(gH.values()):hives;
const viewDrones=()=>guest()?Array.from(gD.values()):drones;

const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(!guest()){try{droneTick();}catch(e){console.warn('6.29 step',e);}}
  else age++;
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
  const pv=polAt(h);
  if(pv>=1){ctx.font='bold '+Math.max(10,Math.round(sz*.34))+'px Arial';ctx.textAlign='center';ctx.textBaseline='top';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.75)';const tx='☁ '+Math.round(pv);ctx.strokeText(tx,px,py+r*.95);ctx.fillStyle=pv>=START_POL?'#ffb35c':'#c9b8d0';ctx.fillText(tx,px,py+r*.95);}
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
    if(guest())syncRemote();
    const sz=S*zoom,cw=canvas.width,ch=canvas.height;
    for(const h of viewHives()){const px=(h.x*S-camX)*zoom,py=(h.y*S-camY)*zoom;if(px>-sz*3&&py>-sz*3&&px<cw+sz*3&&py<ch+sz*3)drawHive(h,sz);}
    for(const d of viewDrones()){const px=(d.x*S-camX)*zoom,py=(d.y*S-camY)*zoom;if(px>-sz&&py>-sz&&px<cw+sz&&py<ch+sz)drawDrone(d,sz);}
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
    if(guest()){toast('В сетевой игре стаю выпускает хост');return;}
    if(C.peaceful){toast('Включён мирный режим — выключи его, чтобы выпустить стаю');return;}
    const c=baseCenter();
    let h=hives.find(x=>!x.swarm);
    if(!h)h=makeHive(26,34,c);
    if(!h){toast('Не нашёл место для улья');return;}
    h.next=age;
    startSwarm(h,{size:Math.round(rnd(7,10)),instant:true,free:true});
    menu.classList.remove('open');
  };
  const sg=$('saveGame');
  if(sg)menu.insertBefore(btn,sg);else menu.appendChild(btn);
  ['mousedown','touchstart','pointerdown'].forEach(ev=>btn.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
})();

// ——— миникарта и большая карта ———
(function(){
  const mm=$('minimap');
  if(mm){
    const ov=document.createElement('canvas');ov.width=160;ov.height=90;
    ov.style.cssText='position:absolute;left:3px;top:3px;width:calc(100% - 6px);height:auto;aspect-ratio:160/90;pointer-events:none;image-rendering:pixelated;border-radius:6px;z-index:1';
    mm.appendChild(ov);
    const g=ov.getContext('2d');
    setInterval(()=>{
      if(mm.style.display==='none')return;
      g.clearRect(0,0,160,90);
      const hs=viewHives(),ds=viewDrones();
      if(!hs.length&&!ds.length)return;
      const ox=Math.floor((camX+canvas.width/zoom/2)/S)-80,oy=Math.floor((camY+canvas.height/zoom/2)/S)-45;
      for(const d of ds){
        const x=d.x-ox,y=d.y-oy;if(x<0||y<0||x>=160||y>=90)continue;
        const big=d.role==='breacher';
        g.fillStyle=big?'#ff9a3c':'#ff4a4a';g.fillRect(Math.floor(x),Math.floor(y),big?2:1,big?2:1);
      }
      const blink=(Date.now()>>8)&1;
      for(const h of hs){
        let x=h.x-ox,y=h.y-oy;const inside=x>=2&&y>=2&&x<158&&y<88;
        x=Math.max(3,Math.min(157,x));y=Math.max(3,Math.min(87,y));
        g.fillStyle=inside?'#c05ad0':(blink?'#ff5ad8':'#7a2a88');g.fillRect(Math.floor(x)-2,Math.floor(y)-2,5,5);
        g.strokeStyle='#fff';g.lineWidth=1;g.strokeRect(Math.floor(x)-1.5,Math.floor(y)-1.5,4,4);
      }
    },250);
  }
  try{
    if(window.__mfMap&&typeof window.__mfMap.addLayer==='function'){
      window.__mfMap.addLayer({id:'hives',label:'🐝 Улья и дроны',on:true,draw(g,v){
        for(const d of viewDrones()){
          const p=v.px(d.x,d.y);g.fillStyle=d.role==='breacher'?'#ff9a3c':'#ff4a4a';g.beginPath();g.arc(p[0],p[1],Math.max(2,v.s*.35),0,Math.PI*2);g.fill();
        }
        for(const h of viewHives()){
          const p=v.px(h.x,h.y),r=Math.max(7,v.s*1.6);
          g.fillStyle='#8a3a8f';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(p[0],p[1],r,0,Math.PI*2);g.fill();g.stroke();
          g.fillStyle='#fff';g.font='bold 12px Arial';g.textAlign='center';g.textBaseline='top';
          g.fillText('Улей '+Math.round(h.hp||0)+'/'+(h.maxhp||400)+' · ☁ '+Math.round(polAt(h)),p[0],p[1]+r+3);
        }
      }});
    }
  }catch(e){console.warn('6.30 map layer',e);}
})();

window.__mfDrones={hives,swarms,drones,TYPES,startSwarm,makeHive,mkHive,clearAll,saveState,loadState,get age(){return age;},placeWall,firstWallOnRay};
})();
