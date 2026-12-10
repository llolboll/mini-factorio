// 5.18 (на базе 5.17) — разделители можно ставить вплотную друг к другу: выход разделителя может подавать предмет прямо в следующий разделитель
// (того же направления), а не только на ленту. Раньше updateSplitters понимал только ленты, и цепочка «разделитель → разделитель» стояла.
// Теперь для ВСЕХ разделителей работает общий код. Режим «Нет/Нет» — честная балансировка: входы обслуживаются по очереди (кто первый — меняется каждый тик),
// выходы чередуются, занятый выход пропускается. У настроенных в окне 5.16 — приоритеты и фильтр.
// Предмет, переданный в соседний разделитель, пересылается дальше только на следующем тике, поэтому цепочка не телепортирует предметы.
(function(){
'use strict';
if(typeof updateSplitters!=='function'||typeof putOnBelt!=='function'||typeof buildingAt!=='function'||typeof dirs==='undefined'){
  console.warn('5.18: не найдены функции разделителей — цепочки разделителей выключены');return;
}
const OPP={L:'R',R:'L'};
const nowTick=()=>(typeof tick==='number'?tick:0);
function sidesOf(sp){
  const d=dirs[sp.dir],r=[-d[1],d[0]],a=sp.parts[0],b=sp.parts[1];
  return (a.x*r[0]+a.y*r[1])>(b.x*r[0]+b.y*r[1])?['R','L']:['L','R'];
}
// принять предмет из выхода out: лента, либо свободная клетка соседнего разделителя того же направления
function give(sp,out,item,lane){
  if(!out)return false;
  if(isBeltLike(out)){
    if(out.dir===(sp.dir+2)%4||(out.type==='ubelt'&&out.role==='out'))return false;
    return putOnBelt(out,item,lane)||putOnBelt(out,item,1-lane);
  }
  if(out.type==='splitter'&&out.dir===sp.dir&&!out.buffer){
    out.buffer={item:item,lane:lane};out.recv=nowTick();return true;
  }
  return false;
}
function run(sp){
  const c=sp.cfg||{},d=dirs[sp.dir],sd=sidesOf(sp),idxOf=s=>sd.indexOf(s);
  let order;
  if(c.inPrio&&idxOf(c.inPrio)>=0)order=[idxOf(c.inPrio),1-idxOf(c.inPrio)];
  else{sp.sflip=!sp.sflip;order=sp.sflip?[1,0]:[0,1];}
  const t=nowTick();
  order.forEach(pi=>{
    const part=sp.parts[pi];
    if(!part||!part.buffer||part.recv===t)return;
    const item=part.buffer.item,lane=part.buffer.lane;
    let outIdx,plain=false;
    if(c.filter&&(c.filterSide==='L'||c.filterSide==='R')){
      outIdx=[idxOf(item===c.filter?c.filterSide:OPP[c.filterSide])];
    }else if(c.outPrio&&idxOf(c.outPrio)>=0){
      outIdx=[idxOf(c.outPrio),1-idxOf(c.outPrio)];
    }else{outIdx=sp.side===0?[0,1]:[1,0];plain=true;}
    for(const idx of outIdx){
      const op=sp.parts[idx];
      if(give(sp,buildingAt(op.x+d[0],op.y+d[1]),item,lane)){
        part.buffer=null;
        if(plain)sp.side=1-idx;
        break;
      }
    }
  });
}
const _update=updateSplitters;
updateSplitters=function(){
  const mine=[];
  for(let i=0;i<buildings.length;i++){
    const b=buildings[i];
    if(b.type==='splitter'&&b.parts&&b.parts[0]===b)mine.push(b);
  }
  if(!mine.length)return _update.apply(this,arguments);
  mine.forEach(sp=>{sp.__p=sp.parts;sp.parts=null;});
  let r;
  try{r=_update.apply(this,arguments);}
  finally{mine.forEach(sp=>{sp.parts=sp.__p;delete sp.__p;});}
  mine.forEach(run);
  return r;
};
window.__mfSplitterChain={run:run};
})();
