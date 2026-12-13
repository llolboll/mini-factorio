// 6.07 — убрал тестового дрона и прочую отладку из новой игры.
// Дрон-мишень больше не появляется: кнопка «Тестовая мишень» удалена, spawnDummy отключён,
// все цели чистятся при новой карте и при загрузке мира.
(function(){
'use strict';
const menu=document.getElementById('menuPanel');
if(menu){
  const b=document.getElementById('mfTestDroneBtn');
  if(b)b.remove();
}
if(window.__mfCombat){
  try{window.__mfCombat.targets.length=0;}catch(e){}
  window.__mfCombat.spawnDummy=function(){};
}
const kill=()=>{try{if(window.__mfCombat&&window.__mfCombat.targets)window.__mfCombat.targets.length=0;}catch(e){}};
try{
  const _sg=startGame;
  startGame=function(){const r=_sg.apply(this,arguments);kill();return r;};
}catch(e){}
try{
  const _rs=restoreSave;
  restoreSave=function(){const r=_rs.apply(this,arguments);kill();return r;};
}catch(e){}
})();
