// 1.4.11 — быстрая логика предметов на конвейерах (без изменения правил игры).
// Что было медленно (каждый тик):
//   • laneFree/putOnBelt проверяли занятость полосы перебором ВСЕХ предметов (items.some) — на каждый предмет, переходящий на следующую ленту, и на каждую выкладку манипулятором;
//   • takeFromBelt искал предмет перебором всех предметов (items.findIndex) — и каждый ждущий манипулятор делал это КАЖДЫЙ тик;
//   • updateInserters/updateSplitters на каждом тике делали buildings.filter по всем зданиям (новый массив 2 раза за тик).
// Что теперь:
//   • индекс «клетка+полоса → предмет» (две Map), живёт между тиками, обновляется по месту; занятость полосы и поиск предмета — O(1);
//   • moveItems использует индекс и не пересоздаёт его; результат тот же, что у исходной версии (порядок предметов сохраняется);
//   • списки манипуляторов и разделителей кэшируются и пересобираются при изменении числа зданий/постановке/сносе и раз в 30 тиков.
// Если другой патч переопределил эти функции, они остаются как есть (проверка по тексту функции) — см. window.__mfLogicOpt.
// Выключить для сравнения: в консоли window.__mfFastLogic=false (включить обратно: true).
(function(){
'use strict';
const need=['moveItems','putOnBelt','takeFromBelt','laneFree','updateInserters','updateSplitters','addBuilding','removeBuilding'];
for(const n of need){if(typeof window[n]!=='function'){console.warn('1.4.11: не найдена функция '+n+' — быстрая логика выключена');return;}}
const info=window.__mfLogicOpt={helpers:false,moveItems:false,inserters:false,splitters:false};
window.__mfFastLogic=true;
const on=()=>window.__mfFastLogic!==false;
const has=(f,s)=>f.toString().indexOf(s)>=0;

// ——— индекс клетка+полоса → предмет ———
const m0=new Map(),m1=new Map();
let idxItems=null,idxLen=-1;
function rebuild(){
  m0.clear();m1.clear();
  for(let i=0;i<items.length;i++){const it=items[i];(it.lane?m1:m0).set(it.y*W+it.x,it);}
  idxItems=items;idxLen=items.length;
}
function sync(){if(idxItems!==items||idxLen!==items.length)rebuild();}

function laneFreeFast(belt,lane){sync();return !(lane?m1:m0).has(belt.y*W+belt.x);}
function putFast(belt,item,lane){
  sync();
  const m=lane?m1:m0,k=belt.y*W+belt.x;
  if(m.has(k))return false;
  const it={x:belt.x,y:belt.y,item:item,lane:lane,progress:0};
  items.push(it);m.set(k,it);idxLen=items.length;
  return true;
}
function takeFast(belt){
  sync();
  const k=belt.y*W+belt.x,a=m0.get(k),b=m1.get(k);
  const qa=!!a&&a.progress>0.75,qb=!!b&&b.progress>0.75;
  if(!qa&&!qb)return null;
  let it,i;
  if(qa&&qb){
    // как в исходной версии: берётся тот, кто раньше в массиве предметов
    const ia=items.indexOf(a),ib=items.indexOf(b);
    if(ia<0||ib<0){rebuild();return null;}
    if(ia<ib){it=a;i=ia;}else{it=b;i=ib;}
  }else{
    it=qa?a:b;i=items.indexOf(it);
    if(i<0){rebuild();return null;}
  }
  items.splice(i,1);
  (it.lane?m1:m0).delete(k);
  idxLen=items.length;
  return it.item;
}

const baseHelpers=has(laneFree,'items.some')&&has(putOnBelt,'laneFree(belt,lane)')&&has(putOnBelt,'items.push')&&has(takeFromBelt,'items.findIndex');
if(baseHelpers){
  const _lane=laneFree,_put=putOnBelt,_take=takeFromBelt;
  laneFree=function(b,l){return on()?laneFreeFast(b,l):_lane(b,l);};
  putOnBelt=function(b,i,l){return on()?putFast(b,i,l):_put(b,i,l);};
  takeFromBelt=function(b){return on()?takeFast(b):_take(b);};
  info.helpers=true;
}else console.warn('1.4.11: laneFree/putOnBelt/takeFromBelt изменены другим патчем — индекс предметов не включён');

// ——— moveItems на индексе ———
function moveFast(){
  sync();
  const bm=BELT_STEP*beltMult,src=items;
  for(let i=0;i<src.length;i++)src[i].progress+=bm;
  const next=[],dropped=[];
  for(const it of src){
    if(it.progress<1){next.push(it);continue;}
    const belt=beltAt(it.x,it.y);
    if(!belt){it.progress=1;next.push(it);continue;}
    if(belt.type==='ubelt'&&belt.role==='in'){
      if(belt.partner&&putFast(belt.partner,it.item,it.lane)){dropped.push(it);continue;}
      it.progress=1;next.push(it);continue;
    }
    const d=dirs[belt.dir],nx=belt.x+d[0],ny=belt.y+d[1];
    if(nx<0||ny<0||nx>=W||ny>=H){it.progress=1;next.push(it);continue;}
    const target=buildingAt(nx,ny);
    if(!target){it.progress=1;next.push(it);continue;}
    if(isBeltLike(target)){
      if(target.type==='ubelt'&&target.role==='out'){it.progress=1;next.push(it);continue;}
      if(target.dir===(belt.dir+2)%4){it.progress=1;next.push(it);continue;}
      if(putFast(target,it.item,it.lane)){dropped.push(it);continue;}
      it.progress=1;next.push(it);
    }
    else if(target.type==='splitter'){
      if(belt.dir===target.dir&&!target.buffer){target.buffer={item:it.item,lane:it.lane};dropped.push(it);}
      else{it.progress=1;next.push(it);}
    }
    else{it.progress=1;next.push(it);}
  }
  for(let i=0;i<dropped.length;i++){
    const d=dropped[i],m=d.lane?m1:m0,k=d.y*W+d.x;
    if(m.get(k)===d)m.delete(k);
  }
  items=next;idxItems=next;idxLen=next.length;
}
if(baseHelpers&&has(moveItems,'items.forEach(i=>i.progress+=BELT_STEP*beltMult)')&&has(moveItems,'const next=[]')&&has(moveItems,'items=next')){
  const _move=moveItems;
  moveItems=function(){return on()?moveFast():_move();};
  info.moveItems=true;
}else console.warn('1.4.11: moveItems изменён другим патчем — оставлен как есть');

// ——— кэш списков манипуляторов и разделителей ———
let ver=0,cB=null,cLen=-1,cVer=-1,cTick=-1,insList=[],splList=[];
const _add=addBuilding,_rem=removeBuilding;
addBuilding=function(){const r=_add.apply(this,arguments);ver++;return r;};
removeBuilding=function(){const r=_rem.apply(this,arguments);ver++;return r;};
function refreshLists(){
  if(cB===buildings&&cLen===buildings.length&&cVer===ver&&tick>=cTick&&tick-cTick<30)return;
  insList=[];splList=[];
  for(let i=0;i<buildings.length;i++){
    const b=buildings[i];
    if(b.type==='inserter')insList.push(b);
    else if(b.type==='splitter'&&b.parts&&b.parts[0]===b)splList.push(b);
  }
  cB=buildings;cLen=buildings.length;cVer=ver;cTick=tick;
}
window.__mfBlist=function(kind){
  if(!on()){
    return kind==='inserter'?buildings.filter(b=>b.type==='inserter'):buildings.filter(b=>b.type==='splitter'&&b.parts&&b.parts[0]===b);
  }
  refreshLists();
  return kind==='inserter'?insList:splList;
};
const SIG_I="buildings.filter(b=>b.type==='inserter')";
const SIG_S="buildings.filter(b=>b.type==='splitter'&&b.parts&&b.parts[0]===b)";
const srcI=updateInserters.toString(),srcS=updateSplitters.toString();
if(srcI.indexOf(SIG_I)>=0&&srcI.indexOf('takeFromBelt(source)')>=0){
  updateInserters=(0,eval)('('+srcI.split(SIG_I).join("__mfBlist('inserter')")+')');
  info.inserters=true;
}else console.warn('1.4.11: updateInserters изменён другим патчем — оставлен как есть');
if(srcS.indexOf(SIG_S)>=0){
  updateSplitters=(0,eval)('('+srcS.split(SIG_S).join("__mfBlist('splitter')")+')');
  info.splitters=true;
}else console.warn('1.4.11: updateSplitters изменён другим патчем — оставлен как есть');
})();
