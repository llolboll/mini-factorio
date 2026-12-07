// 1.3.11 — при сносе здания всё, что в нём лежало, попадает в рюкзак (сундук, входы/выходы машин, уголь, наука в лаборатории,
// предмет в руке манипулятора, предметы на конвейере). Жидкости в трубах не возвращаются.
// Нужен window.__mf из загрузчика. Подключать после patch-1.3.08.js.
(function(){
'use strict';
const M=window.__mf;
if(!M||typeof M.add!=='function'||typeof M.inv!=='function'){console.warn('patch-1.3.11: window.__mf не найден, патч не активен');return;}
const SLOTS=80,STACK=100;
const itemOf=v=>typeof v==='string'?v:(v&&typeof v.item==='string'?v.item:null);
function put(o,k,n){if(k&&n>0)o[k]=(o[k]||0)+Math.floor(n);}

function contents(b){
  const o={};
  const group=(b.parts&&b.parts.length)?b.parts:[b];
  group.forEach(p=>{
    if(p.stored)for(const k in p.stored)put(o,k,p.stored[k]);
    if(p.inputs)for(const k in p.inputs)put(o,k,p.inputs[k]);
    const bi=itemOf(p.buffer);
    if(bi)put(o,bi,typeof p.buffer==='string'?(p.bufCount||1):1);
    put(o,'coal',p.coal);
    put(o,'redScience',p.packs);
    put(o,'greenScience',p.gpacks);
    put(o,'blueScience',p.bpacks);
    const h=itemOf(p.held);
    if(h)put(o,h,1);
  });
  return o;
}

function onBelt(b,o){
  const cells=[b];
  if(b.partner)cells.push(b.partner);
  if(b.parts)b.parts.forEach(p=>{if(cells.indexOf(p)<0)cells.push(p);});
  items.forEach(i=>{
    if(cells.some(c=>i.x>=c.x&&i.x<c.x+(c.w||1)&&i.y>=c.y&&i.y<c.y+(c.h||1)))put(o,i.item,1);
  });
}

function give(o){
  const ks=Object.keys(o).filter(k=>o[k]>0);
  if(!ks.length)return;
  ks.forEach(k=>M.add(k,o[k]));
  const shown=ks.slice(0,4).map(k=>M.nm(k)+' ×'+o[k]).join(', ')+(ks.length>4?' …':'');
  let used=0;
  const inv=M.inv();
  for(const k in inv)used+=Math.ceil((inv[k]||0)/STACK);
  M.toast('В рюкзак: '+shown+(used>SLOTS?' · рюкзак переполнен, освободи место!':''));
  M.render(true);
}

const _removeBuilding=removeBuilding;
removeBuilding=function(b){
  if(!b)return _removeBuilding(b);
  const was=buildings.indexOf(b)>=0;
  let loot=null;
  if(was){
    try{
      loot=contents(b);
      if(b.type==='belt'||b.type==='ubelt'||b.type==='splitter')onBelt(b,loot);
    }catch(e){loot=null;console.warn('patch-1.3.11: не удалось собрать содержимое',e);}
  }
  const r=_removeBuilding(b);
  try{
    if(loot&&buildings.indexOf(b)<0)give(loot);
  }catch(e){console.warn('patch-1.3.11: не удалось вернуть предметы',e);}
  return r;
};
})();
