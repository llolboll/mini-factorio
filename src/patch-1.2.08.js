// Мини-Factorio 1.2.08 — кэш лент: 4 направления рисуются в offscreen-canvas, анимация через смещение, а не перерисовку.
// Подключается ПОСЛЕ patch-1.2.07.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const BELT_SPRITES=[];
function makeBeltSprite(dir){
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const old=ctx;
  window.ctx=g;
  try{
    // рисуем статичную часть ленты (без анимации)
    g.save();
    g.translate(32,32);g.rotate(dir*Math.PI/2);g.scale(2,2); // S=32, zoom=1
    g.fillStyle='#1b1f22';g.fillRect(-16,-16,32,32);
    const grad=g.createLinearGradient(0,-13,0,13);
    grad.addColorStop(0,'#2e3338');grad.addColorStop(.5,'#4a5157');grad.addColorStop(1,'#2e3338');
    g.fillStyle=grad;g.fillRect(-16,-13,32,26);
    g.fillStyle='#6d747b';g.fillRect(-16,-16,32,3);g.fillRect(-16,13,32,3);
    g.fillStyle='#9aa3ab';g.fillRect(-16,-16,32,1);g.fillRect(-16,13,32,1);
    g.fillStyle='#14181b';g.fillRect(-16,-13,32,1.5);g.fillRect(-16,11.5,32,1.5);
    g.restore();
  }catch(e){}
  window.ctx=old;
  return c;
}
for(let d=0;d<4;d++)BELT_SPRITES.push(makeBeltSprite(d));

const _drawBelt=drawBelt;
drawBelt=function(b,ghost){
  if(!onScreen(b.x,b.y,1,1))return;
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom;
  const sp=BELT_SPRITES[b.dir];
  if(sp){
    ctx.save();
    if(ghost)ctx.globalAlpha=.55;
    ctx.drawImage(sp,px,py,sz,sz);
    // анимация: рисуем движущиеся полосы поверх
    ctx.translate(px+sz/2,py+sz/2);ctx.rotate(b.dir*Math.PI/2);ctx.scale(zoom,zoom);
    const off=(tick*BELT_STEP*beltMult*S)%16;
    ctx.strokeStyle='#f2c01e';ctx.lineWidth=2.6;ctx.lineJoin='miter';ctx.lineCap='butt';
    for(let k=-1;k<=2;k++){
      const u=off+k*16;
      ctx.globalAlpha=(ghost?.55:1)*0.95;
      ctx.beginPath();ctx.moveTo(u-4,-7);ctx.lineTo(u+3,0);ctx.lineTo(u-4,7);ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth=1;ctx.globalAlpha=1;
    return;
  }
  return _drawBelt(b,ghost);
};
})();
