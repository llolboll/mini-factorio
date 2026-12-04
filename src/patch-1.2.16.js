// Мини-Factorio 1.2.16 — вспомогательный патч: функция onScreen для culling.
// Подключается ПОСЛЕ patch-1.2.06.js и ПЕРЕД patch-1.2.12.js.
(function(){
'use strict';
window.onScreen=function(x,y,w,h){
  w=w||1;h=h||1;
  const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,sz=w*S*zoom,sz2=h*S*zoom;
  return px+sz>0&&py+sz2>0&&px<canvas.width&&py<canvas.height;
};
})();
