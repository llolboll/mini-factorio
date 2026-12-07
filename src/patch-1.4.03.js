// 1.4.03 — крафт руками для военной ветки + экран самопроверки (виден сразу после загрузки).
// 1) В инвентаре, вкладка «Крафт»: магазин, граната, стена, бронебойный магазин (категория «Детали»), чёрная наука (категория «Наука»).
//    Открываются исследованием «Военная наука». Рецепты те же, что в сборщике.
// 2) Плашка справа вверху: версия, загрузилась ли чёрная наука (технология, рецепты, счётчик) и ошибки скриптов, если они были.
(function(){
'use strict';
const mf=window.__mf;

// ——— рецепты ручного крафта ———
let craftOk=false;
if(mf&&Array.isArray(mf.R)&&mf.RB){
  const add=(out,n,inn,t,cat)=>{
    if(mf.RB[out])return;
    const r={id:out,out,n,in:inn,t,cat};
    mf.R.push(r);mf.RB[out]=r;
  };
  add('firearmMag',1,{ironPlate:4},1,'part');
  add('wall',1,{stoneBrick:5},.5,'part');
  add('grenade',1,{ironPlate:5,coal:10},8,'part');
  add('piercingMag',2,{firearmMag:2,copperPlate:2,steel:1},6,'part');
  add('milScience',2,{piercingMag:1,grenade:1,wall:2},10,'sci');
  craftOk=!!mf.RB.milScience;
}

// ——— плашка самопроверки ———
function report(){
  const okTech=typeof techs!=='undefined'&&!!techs.militaryScience;
  const okRec=typeof assemblerRecipes!=='undefined'&&!!assemblerRecipes.milScience;
  const okHud=!!document.getElementById('milScience');
  const okIcons=!!(mf&&mf.SV&&mf.SV.milScience);
  const errs=(window.__errs||[]).slice(0,5);
  const mark=v=>v?'✅':'❌';
  const all=okTech&&okRec&&okHud&&okIcons&&craftOk&&!errs.length;
  const box=document.createElement('div');
  box.style.cssText='position:fixed;top:70px;right:8px;z-index:99999;max-width:340px;background:rgba(10,20,30,.95);border:2px solid '+(all?'#7ee787':'#ff6b6b')+';border-radius:10px;padding:8px 10px;font:12px/1.5 Arial,sans-serif;color:#e8f1ff;white-space:pre-wrap';
  box.textContent=document.title+'\n'+
    mark(okTech)+' технология «Военная наука»\n'+
    mark(okRec)+' рецепты в сборщике\n'+
    mark(okHud)+' счётчик на панели\n'+
    mark(okIcons)+' иконки\n'+
    mark(craftOk)+' ручной крафт\n'+
    (errs.length?'Ошибки скриптов:\n'+errs.join('\n'):'Ошибок скриптов нет');
  const x=document.createElement('button');
  x.textContent='✕';x.style.cssText='position:absolute;top:2px;right:4px;background:none;border:none;color:#fff;cursor:pointer;font-size:14px';
  x.onclick=()=>box.remove();
  box.appendChild(x);
  document.body.appendChild(box);
  if(all)setTimeout(()=>box.remove(),15000);
}
setTimeout(report,1000);
})();
