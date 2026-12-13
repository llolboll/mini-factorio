// 6.02 — основа обороны: прочность зданий, руины с голограммой, ремонт, мини-турель, патроны и «Мирный режим».
// • У каждого здания есть прочность (hp/maxhp). Когда она падает до 0, здание рассыпается в РУИНЫ: на его месте остаётся голограмма того, что там стояло.
//   Нажми на руины — они восстановятся за половину стоимости постройки (материалы берутся из инвентаря), либо соломай руины ПКМ.
//   Парные подземные конвейеры и разделители просто исчезают без руин (у них есть связь с соседом).
// • Инструмент «🔧 Ремонт» (в боковой панели): клик по повреждённому зданию чинит его до полной прочности за 1–4 железные пластины.
// • «Мини-турель» (1×1, крафт в разделе «Производство»): стреляет по целям в радиусе 7 клеток. Патроны подаются манипулятором (с конвейера или из сундука)
//   или кладутся вручную: возьми «Патроны» в руку и кликни по турели. 1 патрон = 10 выстрелов. Патроны крафтятся (2 железные пластины → 4 патрона) и собираются в сборщике.
// • Меню → «☮ Мирный режим»: враги не появляются (сейчас врагов ещё нет — настройка заранее хранится и будет учтена). По умолчанию выключен.
// • Меню → «🎯 Тестовая мишень»: выпускает учебного дрона, который стреляет по ближайшему зданию (проверка прочности, руин и турелей). Враги появятся в следующих версиях.
// • Бой считает только хост (и одиночная игра). Состояние зданий (прочность, патроны, руины) едет к гостям вместе с обычной синхронизацией.
// • API для будущих врагов: window.__mfCombat (targets, damage, destroy, repairAt, onDestroy).
(function(){
'use strict';
const mf=window.__mf;
if(!mf||typeof placeAt!=='function'||typeof addBuilding!=='function'||typeof draw!=='function'||typeof step!=='function'||typeof toolOfBuilding!=='function'){
  console.warn('6.02: нет нужных функций (__mf/placeAt/addBuilding/draw/step) — оборона выключена');return;
}
const $=id=>document.getElementById(id);
const N=window.__mfNet;
const guest=()=>{try{return !!(N&&N.role()==='guest');}catch(e){return false;}};
const HP={miner:120,furnace:100,efurnace:120,boiler:100,turbine:120,assembler:120,lab:120,storage:100,pump:60,pumpjack:120,refinery:150,pole:20,belt:20,ubelt:20,splitter:25,inserter:25,pipe:20,turret:60};
const TUR={range:7,dmg:6,cool:Math.round(TPS/2.5),mag:10,maxAmmo:20};
const RESET0=['buffer','held'],RESETN=['bufCount','timer','coal','fuel','burn','packs','gpacks','bpacks','ammo','mag','cool'];
const DROP=['partner','parts','adjNets','nid','powered','connected','noPower'];

// ——— названия ———
names.ammo='Патроны';itemColors.ammo='#d1a63c';
buildingNames.turret='Мини-турель';buildingNames.ruin='Руины';
stats.turret='Стреляет по врагам в радиусе 7 клеток. Нужны патроны: подай манипулятором или положи вручную (патроны в руку → клик).';
stats.ruin='Разрушенное здание. Нажми на руины, чтобы восстановить за половину стоимости, или сломай ПКМ.';
try{mf.SV.ammo='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="14" width="6" height="14" rx="1.5" fill="#d1a63c" stroke="#5a4510" stroke-width="1.4"/><path d="M5 14l3-6 3 6z" fill="#b5651d" stroke="#5a4510" stroke-width="1.2"/><rect x="13" y="12" width="6" height="16" rx="1.5" fill="#e0b84c" stroke="#5a4510" stroke-width="1.4"/><path d="M13 12l3-7 3 7z" fill="#b5651d" stroke="#5a4510" stroke-width="1.2"/><rect x="21" y="14" width="6" height="14" rx="1.5" fill="#d1a63c" stroke="#5a4510" stroke-width="1.4"/><path d="M21 14l3-6 3 6z" fill="#b5651d" stroke="#5a4510" stroke-width="1.2"/></svg>';}catch(e){}

// ——— рецепты ———
try{
  const add=(out,n,inn,t,cat)=>{if(mf.RB[out])return;const r={id:out,out,n,in:inn,t,cat};mf.R.push(r);mf.RB[out]=r;};
  add('turret',1,{gear:5,ironPlate:10,copperPlate:5},2,'prod');
  add('ammo',4,{ironPlate:2},1,'part');
}catch(e){console.warn('6.02: рецепты',e);}
if(typeof assemblerRecipes!=='undefined')assemblerRecipes.ammo={name:'Патроны ×4',input:{ironPlate:2},output:{ammo:4},time:60};

// ——— иконки и боковая панель ———
ICONS.turret='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="16" cy="19" r="9" fill="#3b4650" stroke="#12181d" stroke-width="1.8"/><circle cx="16" cy="19" r="5" fill="#56636e" stroke="#12181d" stroke-width="1.2"/><rect x="15" y="3" width="4" height="15" rx="1.5" fill="#aab4bd" stroke="#12181d" stroke-width="1.3" transform="rotate(25 16 19)"/><circle cx="16" cy="19" r="2" fill="#7ee787"/></svg>';
ICONS.repair='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M7 25L19 13" stroke="#aab4bd" stroke-width="4"/><path d="M19 13a5 5 0 1 1 7-7l-3 3 1 3 3 1 3-3a5 5 0 0 1-7 7z" fill="#d1a63c" stroke="#5a4510" stroke-width="1.4" transform="translate(-3 3) scale(.85)"/><circle cx="7" cy="25" r="2.5" fill="#6a6f75" stroke="#12181d"/></svg>';
const side=$('sidebar');
function addTool(tool,tip,svg){
  if(!side||side.querySelector('[data-tool="'+tool+'"]'))return;
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=tool;
  b.innerHTML=svg+'<span class="tip">'+tip+'</span>';
  b.onclick=()=>setTool(tool);
  side.appendChild(b);
}
addTool('turret','Мини-турель',ICONS.turret);
addTool('repair','Ремонт',ICONS.repair);
try{if(Array.isArray(FREE_TOOLS)&&FREE_TOOLS.indexOf('repair')<0)FREE_TOOLS.push('repair');}catch(e){}
try{updateLocks();}catch(e){}

// ——— прочность ———
function maxOf(b){return HP[b.type]||50;}
function ensureHp(b){if(!b||b.type==='ruin'||b.hp!==undefined)return;b.maxhp=maxOf(b);b.hp=b.maxhp;}
const _add=addBuilding;
addBuilding=function(b){if(b&&b.type!=='ruin')ensureHp(b);return _add.apply(this,arguments);};
buildings.forEach(ensureHp);

const _tob=toolOfBuilding;
toolOfBuilding=function(b){if(b&&b.type==='turret')return 'turret';return _tob.apply(this,arguments);};

// ——— патроны: манипуляторы и рука ———
const _ma=machineAccept;
machineAccept=function(b,item){if(b&&b.type==='turret')return item==='ammo'&&(b.ammo||0)<TUR.maxAmmo;return _ma.apply(this,arguments);};
const _mi=machineInsert;
machineInsert=function(b,item){if(b&&b.type==='turret'&&item==='ammo'){b.ammo=(b.ammo||0)+1;return true;}return _mi.apply(this,arguments);};
try{
  mf.hookHand(orig=>function(x,y){
    try{
      if(mf.held()==='ammo'&&x>=0&&y>=0&&x<W&&y<H){
        const b=buildingAt(x,y);
        if(b&&b.type==='turret'){
          const I=mf.inv(),room=TUR.maxAmmo-(b.ammo||0),n=Math.min(I.ammo||0,room,5);
          if(n>0){b.ammo=(b.ammo||0)+n;mf.spend('ammo',n);mf.render(true);}
          else mf.toast(room<=0?'В турели полный боезапас':'Нет патронов');
          return;
        }
      }
    }catch(e){}
    return orig.apply(this,arguments);
  });
}catch(e){console.warn('6.02: ручная подача патронов недоступна',e);}

// ——— разрушение и руины ———
function snapWas(b){
  const o={};
  Object.keys(b).forEach(k=>{if(DROP.indexOf(k)<0&&k!=='hp'&&k!=='maxhp')o[k]=b[k];});
  const c=JSON.parse(JSON.stringify(o));
  RESET0.forEach(k=>{if(k in c)c[k]=null;});
  RESETN.forEach(k=>{if(k in c)c[k]=0;});
  if('run' in c)c.run=-999;
  if('inputs' in c)c.inputs={};
  if('stored' in c)c.stored={};
  return c;
}
function rawRemove(p){
  const i=buildings.indexOf(p);if(i>=0)buildings.splice(i,1);
  for(let dy=0;dy<p.h;dy++)for(let dx=0;dx<p.w;dx++)occ.delete((p.y+dy)*W+(p.x+dx));
  items=items.filter(it=>!(it.x>=p.x&&it.x<p.x+p.w&&it.y>=p.y&&it.y<p.y+p.h));
  powerDirty=true;pipeDirty=true;
}
const hooks=[];
function destroy(b){
  if(!b||b.type==='ruin')return;
  const linked=b.type==='ubelt'||b.type==='splitter';
  const list=(b.type==='ubelt'&&b.partner)?[b,b.partner]:((b.type==='splitter'&&b.parts)?b.parts.slice():[b]);
  const was=linked?null:snapWas(b);
  list.forEach(rawRemove);
  if(!linked)addBuilding({type:'ruin',x:b.x,y:b.y,w:b.w,h:b.h,was});
  hooks.forEach(f=>{try{f(b);}catch(e){}});
}
function damage(b,amt){
  if(!b||b.type==='ruin'||!(amt>0))return;
  ensureHp(b);b.hp-=amt;
  if(b.hp<=0)destroy(b);
}

// ——— ремонт ———
function costOfRuin(r){
  const was=r.was||{};
  const key=toolOfBuilding(was)||was.type;
  const rec=mf.RB[key];
  const out={};
  if(rec){for(const k in rec.in)out[k]=Math.max(1,Math.ceil(rec.in[k]/2));}
  else if(was.type==='pole')out.wood=1;
  else out.ironPlate=3;
  return out;
}
function costText(c){return Object.keys(c).map(k=>mf.nm(k)+' ×'+c[k]).join(', ');}
function canPay(c){const I=mf.inv();return Object.keys(c).every(k=>(I[k]||0)>=c[k]);}
function pay(c){for(const k in c)mf.spend(k,c[k]);}
function netSend(d){try{if(guest()&&N&&N.act)N.act('mf6',d);}catch(e){}}
function repairRuin(r,fromNet){
  if(!r||r.type!=='ruin'||!r.was)return false;
  const c=costOfRuin(r);
  if(!fromNet){
    if(!canPay(c)){mf.toast('Для ремонта нужно: '+costText(c));return false;}
    pay(c);
  }
  const nb=JSON.parse(JSON.stringify(r.was));
  rawRemove(r);
  nb.x=r.x;nb.y=r.y;nb.w=r.w;nb.h=r.h;
  nb.maxhp=HP[nb.type]||50;nb.hp=nb.maxhp;
  addBuilding(nb);
  if(!fromNet){netSend({k:'rr',x:r.x,y:r.y});try{mf.render(true);}catch(e){}}
  return true;
}
function repairAt(x,y,fromNet){
  if(x<0||y<0||x>=W||y>=H)return false;
  const b=buildingAt(x,y);
  if(!b)return false;
  if(b.type==='ruin')return repairRuin(b,fromNet);
  ensureHp(b);
  if(b.hp>=b.maxhp)return false;
  const cost={ironPlate:Math.max(1,Math.ceil((1-b.hp/b.maxhp)*4))};
  if(!fromNet){
    if(!canPay(cost)){mf.toast('Для ремонта нужно: '+costText(cost));return false;}
    pay(cost);
  }
  b.hp=b.maxhp;
  if(!fromNet){netSend({k:'rp',x,y});try{mf.render(true);}catch(e){}}
  return true;
}

// ——— установка турели и перехват кликов ———
function placeTurret(x,y,fromNet){
  if(x<0||y<0||x>=W||y>=H||!canPlace('turret',x,y))return false;
  if(!fromNet){
    const I=mf.inv();
    if(!(I.turret>0)){mf.toast('Нет мини-турелей: скрафти в инвентаре (Производство)');return false;}
    mf.spend('turret',1);
  }
  addBuilding({type:'turret',x,y,w:1,h:1,ammo:0,mag:0,cool:0,aim:0});
  if(!fromNet){netSend({k:'tp',x,y});try{mf.render(true);}catch(e){}}
  return true;
}
const _pa=placeAt;
placeAt=function(x,y,fd){
  const inb=x>=0&&y>=0&&x<W&&y<H;
  if(inb&&!fd){
    const ex=buildingAt(x,y);
    if(ex&&ex.type==='ruin'){repairRuin(ex);return;}
  }
  if(tool==='repair'){if(inb)repairAt(x,y);return;}
  if(tool==='turret'){placeTurret(x,y);return;}
  return _pa.apply(this,arguments);
};
if(N&&typeof N.on==='function'){
  N.on('mf6',(from,d)=>{
    if(!d||!Number.isInteger(d.x)||!Number.isInteger(d.y))return;
    if(d.k==='tp')placeTurret(d.x,d.y,true);
    else if(d.k==='rp')repairAt(d.x,d.y,true);
    else if(d.k==='rr'){const r=buildingAt(d.x,d.y);if(r&&r.type==='ruin')repairRuin(r,true);}
  });
}

// ——— турели и цели ———
const targets=[],tracers=[];
function turretTick(){
  for(const b of buildings){
    if(b.type!=='turret')continue;
    if(b.cool>0){b.cool--;continue;}
    const cx=b.x+.5,cy=b.y+.5;
    let best=null,bd=TUR.range*TUR.range;
    for(const t of targets){
      if(t.hp<=0)continue;
      const d=(t.x-cx)*(t.x-cx)+(t.y-cy)*(t.y-cy);
      if(d<=bd){bd=d;best=t;}
    }
    if(!best)continue;
    if(!(b.mag>0)){if((b.ammo||0)>0){b.ammo--;b.mag=TUR.mag;}else continue;}
    best.hp-=TUR.dmg;b.mag--;b.cool=TUR.cool;b.aim=Math.atan2(best.y-cy,best.x-cx);
    tracers.push({x0:cx,y0:cy,x1:best.x,y1:best.y,t:tick,c:'#ffe27a'});
  }
  for(let i=targets.length-1;i>=0;i--){if(targets[i].hp<=0){const t=targets[i];targets.splice(i,1);if(typeof t.onDeath==='function'){try{t.onDeath(t);}catch(e){}}}}
  while(tracers.length&&tick-tracers[0].t>10)tracers.shift();
}
let peace=false;
try{peace=localStorage.getItem('mf-peaceful')==='1';}catch(e){}
function dummyTick(){
  for(const t of targets){
    if(t.kind!=='dummy')continue;
    t.atk=(t.atk||0)+1;
    if(t.atk<TPS)continue;
    t.atk=0;
    let best=null,bd=36;
    for(const b of buildings){
      if(b.type==='ruin')continue;
      const d=(b.x+b.w/2-t.x)*(b.x+b.w/2-t.x)+(b.y+b.h/2-t.y)*(b.y+b.h/2-t.y);
      if(d<bd){bd=d;best=b;}
    }
    if(best){tracers.push({x0:t.x,y0:t.y,x1:best.x+best.w/2,y1:best.y+best.h/2,t:tick,c:'#ff5a5a'});damage(best,12);}
  }
}
function spawnDummy(){
  if(peace){mf.toast('Включён мирный режим — мишень не выпущена');return;}
  const cx=(camX+canvas.width/zoom/2)/S,cy=(camY+canvas.height/zoom/2)/S;
  targets.push({kind:'dummy',x:cx+(Math.random()-.5)*8,y:cy+(Math.random()-.5)*8,hp:40,maxhp:40,atk:0});
}
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(!guest()){try{turretTick();dummyTick();}catch(e){console.warn('6.02 step',e);}}
  if(tick%TPS===0)buildings.forEach(ensureHp);
  return r;
};

// ——— отрисовка ———
const imgs={};
function iconImg(key){
  if(imgs[key])return imgs[key];
  const s=ICONS[key];
  if(!s)return null;
  const im=new Image();
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.indexOf('xmlns')<0?s.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '):s);
  imgs[key]=im;return im;
}
function hpBar(b,px,py,w){
  const f=Math.max(0,Math.min(1,b.hp/b.maxhp)),h=4*zoom,y=py-6*zoom;
  ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(px,y,w,h);
  ctx.fillStyle=f>.6?'#7ee787':(f>.3?'#ffb347':'#ff5a5a');ctx.fillRect(px,y,w*f,h);
}
function drawTurret(b,px,py,sz){
  const cx=px+sz/2,cy=py+sz/2,armed=(b.ammo||0)>0||(b.mag||0)>0;
  ctx.fillStyle='#2b343b';ctx.strokeStyle='#0d1114';ctx.lineWidth=2*zoom;
  ctx.beginPath();ctx.arc(cx,cy,sz*.4,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#4a5660';ctx.beginPath();ctx.arc(cx,cy,sz*.24,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(b.aim||0);
  ctx.fillStyle='#aab4bd';ctx.fillRect(0,-sz*.07,sz*.5,sz*.14);
  ctx.strokeStyle='#12181d';ctx.lineWidth=1.2*zoom;ctx.strokeRect(0,-sz*.07,sz*.5,sz*.14);
  ctx.restore();
  ctx.fillStyle=armed?'#7ee787':((tick>>4)&1?'#ff5a5a':'#5a2a2a');
  ctx.beginPath();ctx.arc(cx,cy,sz*.1,0,Math.PI*2);ctx.fill();
  if((b.ammo||0)>0){ctx.fillStyle='#d1a63c';ctx.font='bold '+Math.max(8,sz*.28)+'px Arial';ctx.textAlign='left';ctx.textBaseline='top';ctx.fillText(String(b.ammo),px+sz*.62,py+sz*.04);}
}
function drawRuin(b,px,py,sz){
  const w=b.w*sz,h=b.h*sz,pulse=.35+.15*Math.sin(tick/18);
  ctx.fillStyle='rgba(58,48,40,.7)';ctx.fillRect(px+2*zoom,py+2*zoom,w-4*zoom,h-4*zoom);
  ctx.fillStyle='rgba(20,16,12,.55)';
  for(let i=0;i<5;i++){ctx.fillRect(px+((i*37+b.x*13)%80)/100*w,py+((i*53+b.y*7)%80)/100*h,w*.12,h*.08);}
  ctx.fillStyle='rgba(60,175,235,'+(0.14+0.06*Math.sin(tick/18)).toFixed(3)+')';ctx.fillRect(px,py,w,h);
  const key=(b.was&&(toolOfBuilding(b.was)||b.was.type))||'';
  const im=iconImg(key);
  if(im&&im.complete&&im.naturalWidth){
    const s=Math.min(w,h)*.72;
    ctx.globalAlpha=pulse+.2;ctx.drawImage(im,px+(w-s)/2,py+(h-s)/2,s,s);ctx.globalAlpha=1;
  }
  ctx.strokeStyle='rgba(90,210,255,.95)';ctx.lineWidth=2*zoom;ctx.setLineDash([6*zoom,4*zoom]);
  ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,w-3*zoom,h-3*zoom);ctx.setLineDash([]);
}
function drawCombat(){
  const sz=S*zoom,cw=canvas.width,ch=canvas.height;
  ctx.save();
  for(const b of buildings){
    const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,w=(b.w||1)*sz,h=(b.h||1)*sz;
    if(px<-w||py<-h||px>cw||py>ch)continue;
    if(b.type==='turret')drawTurret(b,px,py,sz);
    else if(b.type==='ruin')drawRuin(b,px,py,sz);
    if(b.type!=='ruin'&&b.hp!==undefined&&b.hp<b.maxhp)hpBar(b,px,py,w);
  }
  for(const t of targets){
    const px=(t.x*S-camX)*zoom,py=(t.y*S-camY)*zoom;
    if(px<-40||py<-40||px>cw+40||py>ch+40)continue;
    const r=sz*.32,bob=Math.sin(tick/12+t.x)*2*zoom;
    ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(px,py+r*1.3,r*.9,r*.4,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#8c2f33';ctx.strokeStyle='#2a0c0e';ctx.lineWidth=2*zoom;
    ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+tick*.02;ctx.lineTo(px+Math.cos(a)*r,py+bob+Math.sin(a)*r);}ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#ff5a5a';ctx.beginPath();ctx.arc(px,py+bob,r*.3,0,Math.PI*2);ctx.fill();
    const f=Math.max(0,t.hp/t.maxhp);
    ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(px-r,py-r*1.5,r*2,3*zoom);ctx.fillStyle='#ff5a5a';ctx.fillRect(px-r,py-r*1.5,r*2*f,3*zoom);
  }
  for(const t of tracers){
    const age=tick-t.t;if(age>8)continue;
    ctx.strokeStyle=t.c;ctx.globalAlpha=1-age/9;ctx.lineWidth=2*zoom;
    ctx.beginPath();ctx.moveTo((t.x0*S-camX)*zoom,(t.y0*S-camY)*zoom);ctx.lineTo((t.x1*S-camX)*zoom,(t.y1*S-camY)*zoom);ctx.stroke();
  }
  ctx.restore();
}
const _draw=draw;
draw=function(){const r=_draw.apply(this,arguments);try{drawCombat();}catch(e){}return r;};
if(typeof drawGhost==='function'){
  const _dg=drawGhost;
  drawGhost=function(){
    if((tool==='turret'||tool==='repair')&&mouseX>=0&&mouseY>=0&&mouseX<W&&mouseY<H){
      const sz=S*zoom,px=(mouseX*S-camX)*zoom,py=(mouseY*S-camY)*zoom;
      ctx.save();
      if(tool==='turret'){
        const ok=canPlace('turret',mouseX,mouseY);
        ctx.strokeStyle='rgba(255,226,122,.5)';ctx.lineWidth=1.5*zoom;ctx.setLineDash([6*zoom,5*zoom]);
        ctx.beginPath();ctx.arc(px+sz/2,py+sz/2,TUR.range*sz,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
        ctx.globalAlpha=.65;drawTurret({x:mouseX,y:mouseY,ammo:1,mag:0,aim:-.6},px,py,sz);ctx.globalAlpha=1;
        ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=3*zoom;ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,sz-3*zoom,sz-3*zoom);
      }else{
        const b=buildingAt(mouseX,mouseY);
        const ok=!!b&&(b.type==='ruin'||(b.hp!==undefined&&b.hp<b.maxhp));
        const bx=b?(b.x*S-camX)*zoom:px,by=b?(b.y*S-camY)*zoom:py,bw=b?(b.w||1)*sz:sz,bh=b?(b.h||1)*sz:sz;
        ctx.strokeStyle=ok?'#7ee787':'#8a949d';ctx.lineWidth=3*zoom;ctx.strokeRect(bx+1.5*zoom,by+1.5*zoom,bw-3*zoom,bh-3*zoom);
      }
      ctx.restore();return;
    }
    return _dg.apply(this,arguments);
  };
}

// ——— панель информации ———
if(typeof describe==='function'&&typeof row==='function'){
  const _desc=describe;
  describe=function(b){
    const d=_desc.apply(this,arguments);
    try{
      if(b.type==='ruin'){
        const w=b.was||{};
        d.title='Руины: '+(buildingNames[w.type]||w.type||'здание');
        d.rows.push(row('Ремонт',costText(costOfRuin(b))));
        d.rows.push(row('Как','клик по руинам, материалы из инвентаря','warn'));
      }else if(b.hp!==undefined){
        d.rows.push(row('Прочность',Math.ceil(b.hp)+' / '+b.maxhp,b.hp<b.maxhp*.3?'bad':(b.hp<b.maxhp?'warn':'ok')));
        if(b.type==='turret'){
          const a=(b.ammo||0)+(b.mag>0?1:0);
          d.rows.push(row('Патроны',(b.ammo||0)+' шт + '+(b.mag||0)+' выстр.',a>0?'ok':'bad'));
          d.rows.push(row('Дальность',TUR.range+' клеток'));
          d.rows.push(row('Урон',TUR.dmg+' за выстрел'));
        }
      }
    }catch(e){}
    return d;
  };
}

// ——— меню: мирный режим и тестовая мишень ———
(function(){
  const menu=$('menuPanel');
  if(!menu)return;
  const peaceBtn=document.createElement('button');
  peaceBtn.className='tbtn';peaceBtn.id='mfPeaceBtn';
  const lab=()=>{peaceBtn.textContent=peace?'☮ Мирный режим: ВКЛ (врагов нет)':'☮ Мирный режим: выкл';};
  peaceBtn.onclick=()=>{peace=!peace;try{localStorage.setItem('mf-peaceful',peace?'1':'0');}catch(e){}if(peace)targets.length=0;lab();};
  lab();
  const testBtn=document.createElement('button');
  testBtn.className='tbtn';testBtn.id='mfTestDroneBtn';testBtn.textContent='🎯 Тестовая мишень (дрон)';
  testBtn.onclick=()=>{spawnDummy();menu.classList.remove('open');};
  const sg=$('saveGame');
  if(sg){menu.insertBefore(peaceBtn,sg);menu.insertBefore(testBtn,sg);}
  else{menu.appendChild(peaceBtn);menu.appendChild(testBtn);}
  [peaceBtn,testBtn].forEach(b=>['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true})));
})();

window.__mfCombat={
  TUR,HP,targets,tracers,
  get peaceful(){return peace;},
  set peaceful(v){peace=!!v;try{localStorage.setItem('mf-peaceful',peace?'1':'0');}catch(e){}},
  addTarget:t=>{if(t&&Number.isFinite(t.x)&&Number.isFinite(t.y)&&t.hp>0){if(!t.maxhp)t.maxhp=t.hp;targets.push(t);return t;}return null;},
  damage,destroy,repairAt,spawnDummy,
  onDestroy:f=>{if(typeof f==='function')hooks.push(f);}
};
})();
