// 6.49 — исправление 6.48: рецепты находятся и без слова «деталь» в названии.
// Деталь манипулятора (или сам манипулятор, если детали в игре нет) делается столько же времени,
// сколько деталь конвейера, а ресурсов нужно ровно вдвое меньше (с округлением вверх, минимум 1).
(function(){
'use strict';
try{
const mf=window.__mf;
if(!mf||!mf.RB){console.warn('6.49: нет рецептов');return;}
const nm=k=>String((window.names&&names[k])||(window.buildingNames&&buildingNames[k])||k);
const RB=mf.RB;
const keys=Object.keys(RB);
function pick(re,ids){
  let k=keys.find(x=>re.test(nm(x)));
  if(k)return k;
  for(const id of ids){if(RB[id])return id;}
  return null;
}
const belt=pick(/конвейер|лент|транспорт[её]р/i,['beltPart','belt','bp']);
const ins=pick(/манипулятор|встав/i,['inserterPart','inserter','ins','ip']);
console.info('6.49 рецепты:',belt&&(belt+' ('+nm(belt)+')'),ins&&(ins+' ('+nm(ins)+')'));
if(!belt||!ins||belt===ins){
  console.warn('6.49: не нашёл пару рецептов. Все названия:',keys.map(k=>k+'='+nm(k)).join(', '));
  return;
}
const rb=RB[belt],ri=RB[ins];
const half={};
for(const k in rb.in)half[k]=Math.max(1,Math.ceil(rb.in[k]/2));
ri.in=half;
ri.t=rb.t;
try{
  const a=window.assemblerRecipes;
  if(a){
    const bk=Object.keys(a).find(k=>/конвейер|лент/i.test((a[k]&&a[k].name)||''));
    const ik=Object.keys(a).find(k=>/манипулятор|встав/i.test((a[k]&&a[k].name)||''));
    if(bk&&ik){
      const nb={};
      for(const k in a[bk].input)nb[k]=Math.max(1,Math.ceil(a[bk].input[k]/2));
      a[ik].input=nb;a[ik].time=a[bk].time;
    }
  }
}catch(e){}
try{mf.render&&mf.render(true);}catch(e){}
try{window.__mf.toast&&window.__mf.toast('Манипулятор: время как у конвейера, ресурсов вдвое меньше');}catch(e){}
window.__mfInserterPartRecipe={belt:belt,inserter:ins};
}catch(e){console.warn('6.49: правка не запустилась',e);}
})();
