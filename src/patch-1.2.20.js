// 1.2.20 — мобильный UI: хотбар на 3 слота внизу, скрыты верхняя и нижняя панели
(function(){
'use strict';
if (!window.__isMobile) return;
var st = document.createElement('style');
st.textContent = '#topbar,#controls,[id*="minimap" i],[class*="minimap" i],[id*="map" i],[class*="map" i],[id*="fps" i],[class*="fps" i],[id*="debug" i],[class*="debug" i],[id*="info" i],[class*="info" i]{display:none !important}';
document.head.appendChild(st);
function vibrate(ms){ if (navigator.vibrate) navigator.vibrate(ms); }
function pressKey(k){
  document.dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));
  setTimeout(function(){document.dispatchEvent(new KeyboardEvent('keyup',{key:k,bubbles:true}));},50);
}
var bar = document.createElement('div');
bar.style.cssText = 'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:8px;z-index:9999';
['1','2','3'].forEach(function(k){
  var el = document.createElement('button');
  el.textContent = k;
  el.style.cssText = 'width:56px;height:56px;font-size:20px;background:rgba(255,255,255,.2);color:#fff;border:0;border-radius:8px';
  el.addEventListener('touchstart',function(e){vibrate(15);pressKey(k);e.preventDefault();});
  bar.appendChild(el);
});
document.body.appendChild(bar);
})();