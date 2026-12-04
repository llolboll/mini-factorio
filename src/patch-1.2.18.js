// 1.2.18 — тач-управление + мобильный UI (4 верхние кнопки, скрыт хотбар/миникарта/прочий UI)
(function(){
'use strict';
var isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0 && window.innerWidth < 1024);
window.__isMobile = isMobile;
if (!isMobile) return;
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