// Мини-Factorio 1.2.09 — кэш труб: 4 направления × 3 жидкости рисуются в offscreen-canvas.
// Подключается ПОСЛЕ patch-1.2.08.js и ПЕРЕД hotbar.js.
(function(){
'use strict';

const PIPE_SPRITES={};
const FLUIDS=['water','steam','oil'];
function makePipeSprite(dir,fluid,under){
  const key=dir+'_'+fluid+'_'+(under?1:0);
  if(PIPE_SPRITES[key])return PIPE_SPRITES[key];
  const c=document.createElement('canvas');c.width=c.height=64;
  const g=c.getContext('2d');
  const old=ctx;
  window.ctx=g;
  try{
    g.save();
    g.translate(32,32);g.rotate(dir*Math.PI/2);g.scale(2,2);
    if(under){
      g.fillStyle='#182430';g.fillRect(-24,-24,48,48);
      g.strokeStyle=fluid==='steam'?'#cfd8e3':(fluid==='water'?'#7fd4ff':'#4a5a68');
      g.setLineDash([8,6]);g.lineWidth=5;
      g.strokeRect(-23,-23,46,46);g.setLineDash([]);
    }else{
      g.fillStyle='#39434b';g.fillRect(-27,-27,54,54);
      g.fillStyle=fluid==='steam'?'#6a7480':(fluid==='water'?'#1d4e6b':'#2c363f');
      g.fillRect(-24,-24,48,48);
      g.strokeStyle='#79858e';g.lineWidth=5;g.strokeRect(-25,-25,50,50);
    }
    g.restore();
  }catch(e){}
  window.ctx=old;
  PIPE_SPRITES[key]=c;
  return c;
}
for(let d=0;d<4;d++)for(const f of FLUIDS){makePipeSprite(d,f,false);makePipeSprite(d,f,true);}

const _drawPipe=drawPipe;
drawPipe=function(b,ghost,under){
  if(!onScreen(b.x,b.y,1,1))return;
  const fluid=b.fluid||'water';
  const sp=PIPE_SPRITES[b.dir+'_'+fluid+'_'+(under?1:0)];
  if(sp){
    const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom;
    ctx.save();
    if(ghost)ctx.globalAlpha=.55;
    ctx.drawImage(sp,px,py,sz,sz);
    if(b.amount>0){
      ctx.fillStyle=fluid==='steam'?'#e8f1ff':'#8fe3ff';
      ctx.font='bold '+(9*zoom)+'px Arial';ctx.textAlign='center';
      ctx.fillText(b.amount,px+sz/2,py+sz/2+3*zoom);
    }
    ctx.restore();
    return;
  }
  return _drawPipe(b,ghost,under);
};
})();
