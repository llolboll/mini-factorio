// 6.41 — уже стоящие улья больше не переносятся. Дистанция применяется только к НОВЫМ ульям в момент появления.
// Раньше проверка шла каждую секунду, и если рядом с ульем поставить манипулятор, улей телепортировался (казалось, что он исчез).
// Теперь улей, который уже был в мире при загрузке, остаётся на месте навсегда; новый улей один раз ставится на кольцо 75–115 клеток от базы,
// не ближе 60 клеток до построек, и после этого тоже не двигается. Если подходящего места не нашлось, улей просто остаётся там, где появился.
(function(){
'use strict';
try{
const D=window.__mfDrones;
if(!D||!Array.isArray(D.hives)){console.warn('6.41: нет ульев — дистанция не настроена');return;}
const R0=75,R1=115,MIN_BUILD=60;
const rnd=(a,b)=>a+Math.random()*(b-a);
const old=new Set(D.hives);   // улья, которые уже стояли до этой правки — не трогаем
function baseCenter(){
  let x=0,y=0,n=0;
  for(const b of buildings){if(b.type==='ruin')continue;x+=b.x+(b.w||1)/2;y+=b.y+(b.h||1)/2;n++;}
  if(n)return{x:x/n,y:y/n};
  return{x:(camX+canvas.width/zoom/2)/S,y:(camY+canvas.height/zoom/2)/S};
}
function farEnough(x,y,base){
  if(Math.hypot(x-base.x,y-base.y)<R0)return false;
  for(const b of buildings){
    if(b.type==='wall')continue;
    if(Math.hypot(b.x+(b.w||1)/2-x,b.y+(b.h||1)/2-y)<MIN_BUILD)return false;
  }
  return true;
}
function findSpot(base,self){
  for(let k=0;k<80;k++){
    const a=Math.random()*Math.PI*2,r=rnd(R0,R1);
    const x=Math.floor(base.x+Math.cos(a)*r)+.5,y=Math.floor(base.y+Math.sin(a)*r)+.5;
    if(x<4||y<4||x>=W-4||y>=H-4)continue;
    const c=grid[Math.floor(y)]&&grid[Math.floor(y)][Math.floor(x)];
    if(!c||c.type==='water')continue;
    if(buildingAt(Math.floor(x),Math.floor(y)))continue;
    if(!farEnough(x,y,base))continue;
    if(D.hives.some(h=>h!==self&&Math.hypot(h.x-x,h.y-y)<40))continue;
    return{x,y};
  }
  return null;
}
let t=0;
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  if(++t%8)return r;
  try{
    const base=baseCenter();
    for(const h of D.hives){
      if(!h||h.hp<=0||h.swarm)continue;
      if(h._mfSettled)continue;
      if(old.has(h)){h._mfSettled=true;continue;}   // старый улей — оставляем как есть
      const p=farEnough(h.x,h.y,base)?null:findSpot(base,h);
      if(p){h.x=p.x;h.y=p.y;}
      h._mfSettled=true;                             // проверяем ровно один раз, при появлении
    }
  }catch(e){}
  return r;
};
window.__mfHiveDistance={R0,R1,MIN_BUILD};
}catch(e){console.warn('6.41: дистанция ульев не запустилась',e);}
})();
