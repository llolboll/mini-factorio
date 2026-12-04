// 1.2.19 — мобильный UI: 4 верхние кнопки, скрыть хотбар/миникарту/прочий UI
(function(){
'use strict';
if (!window.__isMobile) return;
var st = document.createElement('style');
st.textContent = '#hotbar,.hotbar,[id*="minimap" i],[class*="minimap" i],[id*="map" i],[class*="map" i],[id*="fps" i],[class*="fps" i],[id*="debug" i],[class*="debug" i],[id*="info" i],[class*="info" i]{display:none !important}';
document.head.appendChild(st);
function vibrate(ms){ if (navigator.vibrate) navigator.vibrate(ms); }
function pressKey(k){
  document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
  setTimeout(function(){document.dispatchEvent(new KeyboardEvent('keyup',{key:k,bubbles:true}));},50);
}
var bar = document.createElement('div');
bar.style.cssText = 'position:fixed;top:0;left:0;right:0;display:flex;justify-content:space-around;background:rgba(0,0,0,.5);z-index:9999;padding:8px 0';
var btns = [['Рюкзак','e'],['Поворот','r'],['Меню','Escape'],['Исследование','t']];
btns.forEach(function(b){
  var el = document.createElement('button');
  el.textContent = b[0];
  el.style.cssText = 'flex:1;margin:0 4px;padding:12px 0;font-size:15px;background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:8px';
  el.addEventListener('touchstart',function(e){vibrate(15);pressKey(b[1]);e.preventDefault();});
  bar.appendChild(el);
});
document.body.appendChild(bar);
})();