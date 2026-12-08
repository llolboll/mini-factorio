// 1.4.08 — быстрая отрисовка предметов на конвейерах.
// Раньше каждый предмет каждый кадр рисовался векторно (тень-эллипс, save/restore, пути и заливки) и на каждый предмет заново
// считалась форма ленты (3 поиска зданий). Теперь:
//   • предмет рисуется одним drawImage из готового спрайта (спрайт строится из настоящей drawItemIcon — иконки и их патчи не расходятся);
//   • предметы вне экрана отсекаются до любых вычислений;
//   • форма ленты (прямая/поворот) считается один раз за кадр на ленту, а не на каждый предмет;
//   • при зуме ≤ 0.50 (LOD) вместо невидимых иконок и тёмных пятен рисуются цветные точки пачкой.
// Логика движения предметов не менялась. Выключить для сравнения: в консоли window.__mfFastItems=false
(function(){
'use strict';
if(typeof draw!=='function'||typeof drawTrees!=='function'||typeof drawItemIcon!=='function'||typeof beltAt!=='function'||typeof dirs==='undefined'){
  console.warn('1.4.08: не найдены draw/drawTrees/drawItemIcon/beltAt/dirs — быстрая отрисовка предметов выключена');return;
}
window.__mfFastItems=true;
const EMPTY=[];
const HALF=S/2;
const cache=new Map();
const pending=new Set();
const curveCache=new Map();
let hidden=null,done=false;

const lowZoom=()=>zoom<=0.5+1e-9;
const zKey=()=>Math.max(5,Math.min(50,Math.round(zoom*20)));

// ——— форма ленты (копия логики из belt-render.js, но с кэшем на кадр) ———
const feeds=(f,dir)=>!!f&&f.dir===dir&&(f.type==='belt'||f.type==='splitter'||(f.type==='ubelt'&&f.role==='out'));
function beltCurve(b){
  const d=dirs[b.dir];
  if(feeds(buildingAt(b.x-d[0],b.y-d[1]),b.dir))return 0;
  const pr=dirs[(b.dir+1)%4],pl=dirs[(b.dir+3)%4];
  const fr=feeds(buildingAt(b.x+pr[0],b.y+pr[1]),(b.dir+3)%4);
  const fl=feeds(buildingAt(b.x+pl[0],b.y+pl[1]),(b.dir+1)%4);
  if(fr&&!fl)return 1;
  if(fl&&!fr)return -1;
  return 0;
}
function curveOf(b){
  const k=b.y*W+b.x;
  let c=curveCache.get(k);
  if(c===undefined){c=beltCurve(b);curveCache.set(k,c);}
  return c;
}

// ——— спрайты предметов ———
// Иконка рисуется настоящей drawItemIcon в углу основного холста (он всё равно полностью перерисуется в draw())
// и копируется в маленький холст вместе с тенью.
function makeSprite(item,zk){
  const z=zk/20,r=5.2*z,half=Math.ceil(r*1.5)+3,N=half*2;
  const c=document.createElement('canvas');c.width=c.height=N;
  const g=c.getContext('2d');
  g.fillStyle='rgba(0,0,0,.28)';
  g.beginPath();g.ellipse(half+1.5*z,half+3.5*z,5*z,3*z,0,0,Math.PI*2);g.fill();
  try{
    ctx.setTransform(1,0,0,1,0,0);
    ctx.save();
    ctx.globalAlpha=1;
    ctx.beginPath();ctx.rect(0,0,N,N);ctx.clip();
    ctx.clearRect(0,0,N,N);
    drawItemIcon(item,half,half,r);
    ctx.restore();
    g.drawImage(canvas,0,0,N,N,0,0,N,N);
  }catch(e){console.warn('1.4.08: не удалось построить спрайт '+item,e);}
  return {c:c,h:half};
}
function getSprite(item,zk){
  const key=item+'|'+zk;
  let s=cache.get(key);
  if(!s){
    if(cache.size>1500)cache.clear();
    s=makeSprite(item,zk);cache.set(key,s);
  }
  return s;
}
function prepareSprites(){
  if(lowZoom())return;
  const zk=zKey();
  if(typeof itemColors!=='undefined')for(const k in itemColors)getSprite(k,zk);
  if(pending.size){pending.forEach(k=>getSprite(k,zk));pending.clear();}
}

// ——— отрисовка предметов ———
function renderItems(list){
  done=true;
  const sz=S*zoom,cw=canvas.width,ch=canvas.height,margin=sz+24;
  const low=lowZoom(),zk=zKey();
  const dots=low?new Map():null;
  ctx.globalAlpha=1;
  for(let n=0;n<list.length;n++){
    const it=list[n];
    const cx0=(it.x*S-camX)*zoom,cy0=(it.y*S-camY)*zoom;
    if(cx0<-margin||cy0<-margin||cx0>cw+margin||cy0>ch+margin)continue;
    const belt=beltAt(it.x,it.y);
    if(belt&&belt.type==='ubelt'){
      if(belt.role==='in'&&it.progress>0.5)continue;
      if(belt.role==='out'&&it.progress<0.5)continue;
    }
    let px=cx0+sz/2,py=cy0+sz/2;
    if(belt){
      const d=dirs[belt.dir],p=dirs[(belt.dir+1)%4],off=it.lane?7:-7;
      const s=belt.type==='belt'?curveOf(belt):0;
      let lx,ly;
      if(!s){lx=(it.progress-.5)*S;ly=off;}
      else{
        const th=Math.PI+it.progress*Math.PI/2,r=HALF-off*s;
        lx=HALF+r*Math.cos(th);
        ly=s*(HALF+r*Math.sin(th));
      }
      px+=(d[0]*lx+p[0]*ly)*zoom;
      py+=(d[1]*lx+p[1]*ly)*zoom;
    }
    if(px<-20||py<-20||px>cw+20||py>ch+20)continue;
    if(low){
      let a=dots.get(it.item);
      if(!a){a=[];dots.set(it.item,a);}
      a.push(px,py);
      continue;
    }
    const key=it.item+'|'+zk;
    const spr=cache.get(key);
    if(spr){
      ctx.drawImage(spr.c,Math.round(px)-spr.h,Math.round(py)-spr.h);
    }else{
      pending.add(it.item);
      ctx.fillStyle=(typeof itemColors!=='undefined'&&itemColors[it.item])||'#fff';
      ctx.fillRect(px-2,py-2,4,4);
    }
  }
  if(low){
    dots.forEach((a,item)=>{
      ctx.fillStyle=(typeof itemColors!=='undefined'&&itemColors[item])||'#ddd';
      for(let k=0;k<a.length;k+=2)ctx.fillRect(a[k]-1.5,a[k+1]-1.5,3,3);
    });
  }
}

// ——— подключение к draw(): оригинальный цикл предметов видит пустой список, настоящие рисуем перед деревьями ———
const _draw=draw;
draw=function(){
  if(!window.__mfFastItems)return _draw.apply(this,arguments);
  prepareSprites();
  curveCache.clear();
  hidden=items;done=false;
  items=EMPTY;
  try{
    _draw.apply(this,arguments);
  }finally{
    items=hidden;
  }
  if(!done){
    // draw() не дошёл до drawTrees (другая сборка) — рисуем предметы поверх
    renderItems(hidden);
  }
  hidden=null;
};
const _drawTrees=drawTrees;
drawTrees=function(){
  if(hidden){
    items=hidden;
    renderItems(hidden);
  }
  return _drawTrees.apply(this,arguments);
};
})();
