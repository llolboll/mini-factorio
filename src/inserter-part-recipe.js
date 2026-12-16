// 6.50 — деталь манипулятора в сборщике делается так же быстро, как деталь конвейера, и ресурсов нужно вдвое меньше.
// В игре эти детали есть только в рецептах сборщика (assemblerRecipes), поэтому прошлые правки их не находили.
// Было: деталь конвейера — 1 шестерня + 1 железо, 60 тиков; деталь манипулятора — схема + шестерня + железо, 90 тиков.
// Стало: деталь манипулятора — шестерня + железо, 60 тиков (половина ресурсов конвейера, с округлением вверх).
(function(){
'use strict';
try{
const A=window.assemblerRecipes;
if(!A||!A.beltPart||!A.inserterPart){console.warn('6.50: нет рецептов деталей в сборщике');return;}
const half={};
for(const k in A.beltPart.input)half[k]=Math.max(1,Math.ceil(A.beltPart.input[k]/2));
A.inserterPart.input=half;
A.inserterPart.time=A.beltPart.time;
console.info('6.50: деталь манипулятора =',JSON.stringify(A.inserterPart.input),'время',A.inserterPart.time,'(конвейер:',JSON.stringify(A.beltPart.input),A.beltPart.time+')');
try{window.__mf&&window.__mf.toast&&window.__mf.toast('Деталь манипулятора: время как у конвейера, ресурсов вдвое меньше');}catch(e){}
window.__mfInserterPartRecipe={belt:'beltPart',inserter:'inserterPart',input:A.inserterPart.input,time:A.inserterPart.time};
}catch(e){console.warn('6.50: правка не запустилась',e);}
})();
