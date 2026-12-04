// Мини-Factorio 1.2.11 — кэш разделителей: база кэшируется, анимируется только стрелка.
// Подключается ПОСЛЕ patch-1.2.10.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const SPLIT_SPRITES={};
function makeSplitterBase(dir){
  const key='base_'+dir;
  if(SPLIT_SPRITES[key])return SPLIT_SPRITES[key];
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const old=ctx;
  window.ctx=g;
  try{
    g.save();
    g.translate(32,32);g.rotate(dir*Math.PI/2);g.scale(2,2);
    g.fillStyle='rgba(0,0,0,.28)';g.fillRect(-14,-2,52,8);
    g.fillStyle='#6b4a1f';g.fillRect(-14,-14,56,56);
    g.strokeStyle='#ffb347';g.lineWidth=6;g.strokeRect(-14,-14,56,56);
    g.fillStyle='rgba(255,255,255,.12)';g.fillRect(-14,-14,56,11);
    g.restore();
  }catch(e){}
  window.ctx=old;
  SPLIT_SPRITES[key]=c;
  return c;
}
for(let d=0;d<4;d++)makeSplitterBase(d);

const _drawSplitterCell=drawSplitterCell;
drawSplitterCell=function(part,ghost){
  if(!onScreen(part.x,part.y,1,1))return;
  const px=(part.x*S-camX)*zoom,py=(part.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2,d=dirs[part.dir];
  const base=SPLIT_SPRITES['base_'+part.dir];
  if(base){
    ctx.save();
    if(ghost)ctx.globalAlpha=.55;
    ctx.drawImage(base,px,py,sz,sz);
    // анимация стрелки
    ctx.strokeStyle='#ffd166';ctx.lineWidth=2.5*zoom;
    ctx.beginPath();ctx.moveTo(cx-d[0]*8*zoom,cy-d[1]*8*zoom);ctx.lineTo(cx+d[0]*9*zoom,cy+d[1]*9*zoom);ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx+d[0]*4*zoom-d[1]*5*zoom,cy+d[1]*4*zoom+d[0]*5*zoom);
    ctx.lineTo(cx+d[0]*9*zoom,cy+d[1]*9*zoom);
    ctx.lineTo(cx+d[0]*4*zoom+d[1]*5*zoom,cy+d[1]*4*zoom-d[0]*5*zoom);
    ctx.stroke();
    ctx.restore();
    ctx.lineWidth=1;ctx.globalAlpha=1;
    return;
  }
  return _drawSplitterCell(part,ghost);
};
})();
