// 5.35 — захват Esc в полном экране (Keyboard Lock).
// Важно: lock() работает только в верхнеуровневом окне (не внутри iframe), поэтому index.html теперь перенаправляет на игру, а не встраивает её.
// Захват повторяется несколько раз сразу после клика по кнопке полного экрана; причина отказа пишется в консоль.
(function(){
'use strict';
const kb=navigator.keyboard;
const log=(...a)=>console.log('%c[5.35 Esc]','color:#7fd4ff',...a);
if(!kb||typeof kb.lock!=='function'){
  log('Keyboard Lock не поддерживается этим браузером — Esc будет выходить из полного экрана');return;
}
const isFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let locked=false,tries=0;
async function lock(){
  if(!isFs()||locked)return;
  try{
    await kb.lock(['Escape']);
    locked=true;log('Esc захвачен: короткое нажатие больше не выходит из полного экрана');
  }catch(e){
    log('не удалось захватить Esc —',e&&e.name,e&&e.message);
    if(e&&e.name==='InvalidStateError')tries=99;
  }
}
function unlock(){if(locked){try{kb.unlock();}catch(e){}locked=false;}}
function sync(){isFs()?lock():unlock();}
document.addEventListener('fullscreenchange',sync);
document.addEventListener('webkitfullscreenchange',sync);
function retry(){
  tries=0;clearInterval(retry.t);
  retry.t=setInterval(function(){
    if(!isFs()||locked||++tries>12){clearInterval(retry.t);return;}
    lock();
  },200);
}
document.addEventListener('click',function(e){
  const t=e.target;
  if(t&&t.closest&&t.closest('#fsBtn,#playFs,#playWin'))setTimeout(retry,30);
},true);
document.addEventListener('keydown',function(e){
  if(e.key==='f'||e.key==='F'||e.key==='а'||e.key==='А')setTimeout(retry,30);
},true);
if(window.top!==window)log('игра во фрейме: Keyboard Lock там не работает, открой игру не через iframe');
sync();
})();
