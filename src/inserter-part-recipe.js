// 6.48 — деталь манипулятора крафтится так же быстро, как деталь конвейера, а ресурсов нужно вдвое меньше.
// Рецепты ищутся по названиям предметов («…деталь…конвейер…» и «…деталь…манипулятор…»), поэтому подходит и при переименовании.
// Время изготовления детали манипулятора становится равным времени детали конвейера, а каждый ресурс — половина (с округлением вверх, минимум 1).
(function(){
'use strict';
try{
const mf=window.__mf;
if(!mf||!mf.RB||!mf.R){console.warn('6.48: нет рецептов — правка выключена');return;}
const nm=k=>String((window.names&&names[k])||(window.buildingNames&&buildingNames[k])||k);
const looks=(k,word)=>new RegExp('детал','i').test(nm(k))&&new RegExp(word,'i').test(nm(k));
const BE='конвейер|лент',IN='манипулятор|встав';
function find(word){
  const keys=Object.keys(mf.RB);
  let k=keys.find(x=>looks(x,word));
  if(k)return k;
  return keys.find(x=>new RegExp(word,'i').test(nm(x)));
}
let belt=find(BE),ins=find(IN);
if(!belt||!ins||belt===ins){console.warn('6.48: не нашёл рецепты деталей',{belt:belt,ins:ins});return;}
const rb=mf.RB[belt],ri=mf.RB[ins];
if(!rb||!ri||!rb.in){console.warn('6.48: рецепт без входов');return;}
const half={};
for(const k in rb.in)half[k]=Math.max(1,Math.ceil(rb.in[k]/2));
ri.in=half;
ri.t=rb.t;
try{
  const a=window.assemblerRecipes;
  if(a){
    const bk=Object.keys(a).find(k=>new RegExp('детал.*('+BE+')','i').test((a[k]&&a[k].name)||''));
    const ik=Object.keys(a).find(k=>new RegExp('детал.*('+IN+')','i').test((a[k]&&a[k].name)||''));
    if(bk&&ik){
      const nb={};
      for(const k in a[bk].input)nb[k]=Math.max(1,Math.ceil(a[bk].input[k]/2));
      a[ik].input=nb;
      a[ik].time=a[bk].time;
    }
  }
}catch(e){}
try{mf.render&&mf.render(true);}catch(e){}
try{window.__mf.toast&&window.__mf.toast('Деталь манипулятора: как деталь конвейера, ресурсов вдвое меньше');}catch(e){}
window.__mfInserterPartRecipe={belt:belt,inserter:ins};
}catch(e){console.warn('6.48: правка детали манипулятора не запустилась',e);}
})();
