// 5.33 — Esc больше не выкидывает из полноэкранного режима.
// В Chromium-браузерах (Chrome, Opera, Яндекс, Edge) при входе в полный экран включается Keyboard Lock для клавиши Escape:
// короткое нажатие Esc доходит до игры (меню, закрытие окон), а полный экран остаётся.
// Выйти из полного экрана можно кнопкой ⛶, клавишей F или долгим удержанием Esc (около 2 секунд — так устроен сам браузер).
// В Firefox и Safari Keyboard Lock не поддерживается, там Esc по-прежнему выходит из полного экрана.
(function(){
'use strict';
const kb=navigator.keyboard;
if(!kb||typeof kb.lock!=='function'){
  console.warn('5.33: Keyboard Lock не поддерживается этим браузером — Esc будет выходить из полного экрана');return;
}
const isFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let locked=false;
function lock(){
  if(locked)return;
  try{
    const p=kb.lock(['Escape']);
    locked=true;
    if(p&&p.catch)p.catch(e=>{locked=false;console.warn('5.33: не удалось захватить Esc',e&&e.message);});
  }catch(e){locked=false;}
}
function unlock(){
  if(!locked)return;
  try{kb.unlock();}catch(e){}
  locked=false;
}
function sync(){if(isFs())lock();else unlock();}
document.addEventListener('fullscreenchange',sync);
document.addEventListener('webkitfullscreenchange',sync);
sync();
window.__mfEscLock={lock,unlock,sync};
})();
