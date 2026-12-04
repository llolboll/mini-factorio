// Мини-Factorio 1.2.15 — плашка с зумом выше счётчика FPS.
(function(){
'use strict';

const _render=render;
render=function(){
  _render();
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.6)';
  ctx.fillRect(10,10,180,40);
  ctx.fillStyle='#fff';
  ctx.font='bold 16px Arial';
  ctx.textAlign='left';
  ctx.fillText('zoom: '+zoom.toFixed(2),20,36);
  ctx.restore();
};
})();
