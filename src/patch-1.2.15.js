// Мини-Factorio 1.2.15 — вывод зума прямо в рендере через текст (без отдельной плашки).
(function(){
'use strict';

const _render=render;
render=function(){
  _render();
  ctx.save();
  ctx.fillStyle='#fff';
  ctx.font='bold 18px Arial';
  ctx.textAlign='left';
  ctx.fillText('zoom: '+zoom.toFixed(2),20,canvas.height-20);
  ctx.restore();
};
})();
