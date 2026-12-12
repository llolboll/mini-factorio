// 5.35 — захват Esc в полном экране (Keyboard Lock). lock() работает только в верхнеуровневом окне, не в iframe.
// Диагностика: патч пишет в консоль строку [5.35 Esc] при загрузке и на каждом шаге.
(function(){
'use strict';
const kb=navigator.keyboard;
const log=(...a)=>console.log('%c[5.35 Esc]','color:#7fd4ff',...a);
log('патч загружен; верхнее окно:',window.top===window,'; Keyboard Lock доступен:',!!(kb&&kb.lock),'; адрес:',location.pathname);
if(!kb||typeof kb.lock!=='function'){
  log('Keyboard Lock не поддерживается этим браузером — Esc будет выходить из полного экрана');return;
}
const isFs=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
let locked=false,pending=false,tries=0;
async function lock(){
  if(!isFs()||locked||pending)return;
  pending=true;
  log('полный экран есть, запрашиваю захват Esc (если вылез запрос разрешения у адресной строки — нажми «Разрешить»)');
  try{
    await kb.lock(['Escape']);
    locked=true;log('Esc захвачен: короткое нажатие больше не выходит из полного экрана');
  }catch(e){
    log('не удалось захватить Esc —',e&&e.name,e&&e.message);
  }
  pending=false;
}
function unlock(){if(locked){try{kb.unlock();}catch(e){}locked=false;log('Esc отпущен');}}
function sync(){isFs()?lock():unlock();}
document.addEventListener('fullscreenchange',function(){log('fullscreenchange, полный экран:',isFs());sync();});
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
sync();
})();
