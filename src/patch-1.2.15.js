// Мини-Factorio 1.2.15 — debug: плашка с зумом внизу слева, рядом с FPS.
(function(){
'use strict';

const _render=render;
render=function(){
  _render();
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.6)';
  ctx.fillRect(10,canvas.height-80,220,60);
  ctx.fillStyle='#fff';
  ctx.font='bold 16px Arial';
  ctx.textAlign='left';
  ctx.fillText('zoom: '+zoom.toFixed(2),20,canvas.height-56);
  ctx.font='14px Arial';
  ctx.fillText('canvas: '+canvas.width+'x'+canvas.height,20,canvas.height-34);
  ctx.restore();
};
})();
