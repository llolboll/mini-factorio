// 1.3.19 — на мобильных скрывает хотбар через CSS (работает даже после загрузки hotbar.js).
// Мобильность определяется по touch, а не по window.__isMobile (который нигде не выставляется).
(function(){
'use strict';
const isMobile=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
if(!isMobile)return;
const css=document.createElement('style');
css.textContent='#hotbar{display:none!important}';
document.head.appendChild(css);
})();
