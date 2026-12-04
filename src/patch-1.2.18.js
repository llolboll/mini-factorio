// 1.2.18 — тач-управление: джойстик эмулирует WASD, тап эмулирует клик мыши, мобильный UI + вибрация
(function(){
'use strict';
var isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
window.__isMobile = isMobile;
if (!isMobile) return;
var st = document.createElement('style');
st.textContent = '#hotbar,.hotbar{transform:scale(0.7);transform-origin:bottom center}[id*="minimap" i],[class*="minimap" i],[id*="map" i],[class*="map" i],[id*="fps" i],[class*="fps" i],[id*="debug" i],[class*="debug" i],[id*="info" i],[class*="info" i]{display:none !important}button,.btn{min-height:44px;min-width:44px;font-size:15px}';
document.head.appendChild(st);
function vibrate(ms){ if (navigator.vibrate) navigator.vibrate(ms); }
var joy = document.createElement('div');
joy.style.cssText = 'position:fixed;left:20px;bottom:20px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.15);z-index:9998;touch-action:none';
var knob = document.createElement('div');
knob.style.cssText = 'position:absolute;left:40px;top:40px;width:40px;height:40px;border-radius:50%;background:rgba(255,255,255,.5)';
joy.appendChild(knob);document.body.appendChild(joy);
var keys = {w:0,a:0,s:0,d:0};
function key(k,down){
  if (keys[k]===down) return; keys[k]=down;
  document.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,bubbles:true}));
}
function joyMove(e){
  var t = e.touches ? e.touches[0] : e;
  var r = joy.getBoundingClientRect();
  var dx = t.clientX - (r.left+60), dy = t.clientY - (r.top+60);
  var dist = Math.hypot(dx,dy); if (dist>50){dx=dx/dist*50;dy=dy/dist*50;}
  knob.style.left = (40+dx)+'px'; knob.style.top = (40+dy)+'px';
  key('w', dy<-15); key('s', dy>15); key('a', dx<-15); key('d', dx>15);
}
joy.addEventListener('touchstart',function(e){vibrate(20);joyMove(e);e.preventDefault();});
joy.addEventListener('touchmove',function(e){joyMove(e);e.preventDefault();});
joy.addEventListener('touchend',function(){vibrate(10);knob.style.left='40px';knob.style.top='40px';key('w',0);key('a',0);key('s',0);key('d',0);});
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