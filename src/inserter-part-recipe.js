// 6.51 — деталь манипулятора: рецепт задаётся явно и восстанавливается, если его нет.
// Время как у детали конвейера (60), ресурсов вдвое меньше: 1 шестерня + 1 железная пластина.
// Если сборщик почему-то не показывал рецепт, он добавляется заново с тем же названием.
(function(){
'use strict';
try{
const A=window.assemblerRecipes;
if(!A){console.warn('6.51: нет assemblerRecipes');return;}
const belt=A.beltPart||{name:'Деталь конвейера ×2',input:{gear:1,ironPlate:1},output:{beltPart:2},time:60};
const INPUT={gear:1,ironPlate:1};
A.inserterPart={name:'Деталь манипулятора',input:INPUT,output:{inserterPart:1},time:belt.time||60};
try{if(window.__mf&&window.__mf.RB)delete window.__mf.RB.inserterPart;}catch(e){}
try{
  if(window.names&&!names.inserterPart)names.inserterPart='Деталь манипулятора';
  if(window.ITEMS&&Array.isArray(ITEMS)&&ITEMS.indexOf('inserterPart')<0)ITEMS.push('inserterPart');
}catch(e){}
console.info('6.51: рецепт детали манипулятора =',JSON.stringify(A.inserterPart));
try{window.__mf&&window.__mf.toast&&window.__mf.toast('Деталь манипулятора: 1 шестерня + 1 железо, 60 тиков');}catch(e){}
window.__mfInserterPartRecipe=A.inserterPart;
}catch(e){console.warn('6.51: правка не запустилась',e);}
})();
