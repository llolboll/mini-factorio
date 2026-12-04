// Мини-Factorio 1.2.10 — кэш манипуляторов: база кэшируется, анимируется только рука.
// Подключается ПОСЛЕ patch-1.2.09.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const INS_SPRITES={};
function makeInserterBase(electric){
  const key='base_'+(electric?1:0);
  if(INS_SPRITES[key])return INS_SPRITES[key];
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const old=ctx;
  window.ctx=g;
  try{
    g.save();
    g.translate(32,32);g.scale(2,2);
    g.fillStyle='rgba(70,42,8,.3)';g.fillRect(-24,-22,48,48);
    g.fillStyle=electric?'#2a4a63':'#5a4026';g.fillRect(-25,-25,50,50);
    g.strokeStyle=electric?'#7fd4ff':'#2c1d0f';g.lineWidth=4;g.strokeRect(-25,-25,50,50);
    g.restore();
  }catch(e){}
  window.ctx=old;
  INS_SPRITES[key]=c;
  return c;
}
makeInserterBase(false);makeInserterBase(true);

const _drawInserter=drawInserter;
drawInserter=function(ins,ghost){
  if(!onScreen(ins.x,ins.y,1,1))return;
  const px=(ins.x*S-camX)*zoom,py=(ins.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2,d=dirs[ins.dir];
  const base=INS_SPRITES['base_'+(ins.electric?1:0)];
  if(base){
    ctx.save();
    if(ghost)ctx.globalAlpha=.55;
    ctx.drawImage(base,px,py,sz,sz);
    // анимация руки
    const reach=(ins.held?13:8)*zoom;
    ctx.strokeStyle=ins.electric?'#9fd8f0':'#c8742a';ctx.lineWidth=4*zoom;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(cx-d[0]*6*zoom,cy-d[1]*6*zoom);ctx.lineTo(cx+d[0]*reach,cy+d[1]*reach);ctx.stroke();
    ctx.strokeStyle='#f2c01e';ctx.lineWidth=2.4*zoom;
    const ex=cx+d[0]*reach,ey=cy+d[1]*reach;
    ctx.beginPath();ctx.moveTo(ex-d[1]*4*zoom,ey+d[0]*4*zoom);ctx.lineTo(ex+d[0]*3*zoom,ey+d[1]*3*zoom);ctx.lineTo(ex+d[1]*4*zoom,ey-d[0]*4*zoom);ctx.stroke();
    ctx.lineCap='butt';
    if(ins.held)drawItemIcon(ins.held,ex+d[0]*4*zoom,ey+d[1]*4*zoom,4*zoom);
    ctx.beginPath();ctx.arc(cx-d[0]*6*zoom,cy-d[1]*6*zoom,3*zoom,0,Math.PI*2);ctx.fillStyle='#ffb347';ctx.fill();ctx.strokeStyle='#4a2a0a';ctx.lineWidth=1*zoom;ctx.stroke();
    if(ghost&&ins.electric){ctx.save();ctx.translate(cx,cy);ctx.rotate(tick*.15);ctx.strokeStyle='#7fd4ff';ctx.lineWidth=2*zoom;ctx.beginPath();ctx.arc(0,0,10*zoom,0,Math.PI*1.5);ctx.stroke();ctx.restore();}
    ctx.restore();
    ctx.lineWidth=1;ctx.globalAlpha=1;
    return;
  }
  return _drawInserter(ins,ghost);
};
})();
