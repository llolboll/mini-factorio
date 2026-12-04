// 1.2.18 — тач: тап по миру эмулирует клик мыши, скрыт лишний UI (без джойстика)
(function(){
'use strict';
var isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
window.__isMobile = isMobile;
if (!isMobile) return;
var st = document.createElement('style');
st.textContent = '#hotbar,.hotbar,[id*="minimap" i],[class*="minimap" i],[id*="map" i],[class*="map" i],[id*="fps" i],[class*="fps" i],[id*="debug" i],[class*="debug" i],[id*="info" i],[class*="info" i]{display:none !important}';
document.head.appendChild(st);
var cv = document.querySelector('canvas');
if (cv){
  cv.addEventListener('touchstart',function(e){
    var t = e.touches[0];
    ['mousedown','mouseup','click'].forEach(function(type){
      cv.dispatchEvent(new MouseEvent(type,{clientX:t.clientX,clientY:t.clientY,bubbles:true}));
    });
    e.preventDefault();
  });
}
})();