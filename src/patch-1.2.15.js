// Мини-Factorio 1.2.15 — debug: плашка с текущим зумом и размером канваса.
(function(){
'use strict';

const _render=render;
render=function(){
  _render();
  ctx.save();
  ctx.fillStyle='rgba(0,0,0,.6)';
  ctx.fillRect(10,10,220,60);
  ctx.fillStyle='#fff';
  ctx.font='bold 16px Arial';
  ctx.textAlign='left';
  ctx.fillText('zoom: '+zoom.toFixed(2),20,34);
  ctx.font='14px Arial';
  ctx.fillText('canvas: '+canvas.width+'x'+canvas.height,20,56);
  ctx.restore();
};
})();
