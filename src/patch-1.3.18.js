// 1.3.18 — на мобильных скрывает хотбар через CSS (работает даже после загрузки hotbar.js).
// Работает только на мобильных (window.__isMobile). ПК не трогаем.
(function(){
'use strict';
if(!window.__isMobile)return;
const css=document.createElement('style');
css.textContent='#hotbar{display:none!important}';
document.head.appendChild(css);
})();
