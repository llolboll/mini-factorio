// Мини-Factorio — отрисовка труб: жидкость показывается цветной заливкой, без цифр.
// Переопределяет drawPipe из render.js. Должен загружаться после render.js.
// Логика жидкостей (fluids.js) не затрагивается.
(function(){
  const FULL=10;
  const fluidColor=f=>f==='steam'?'#cfd8e3':(f==='water'?'#2f9fd8':null);

  function fill(b,x,y,w,h){
    const col=fluidColor(b.fluid),amt=b.amount||0;
    if(!col||amt<=0)return;
    const level=Math.min(1,amt/FULL),fh=h*level;
    ctx.fillStyle=col;
    ctx.fillRect(x,y+h-fh,w,fh);
    ctx.fillStyle='rgba(255,255,255,.22)';
    ctx.fillRect(x,y+h-fh,w,Math.min(fh,2*zoom));
  }

  drawPipe=function(b,ghost=false,under=false){
    const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom;
    ctx.globalAlpha=ghost?.55:1;
    if(under){
      ctx.fillStyle='#182430';ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
      fill(b,px+11*zoom,py+11*zoom,sz-22*zoom,sz-22*zoom);
      ctx.strokeStyle=b.fluid==='steam'?'#cfd8e3':(b.fluid==='water'?'#7fd4ff':'#4a5a68');
      ctx.setLineDash([4*zoom,3*zoom]);ctx.lineWidth=2.5*zoom;
      ctx.strokeRect(px+9*zoom,py+9*zoom,sz-18*zoom,sz-18*zoom);ctx.setLineDash([]);
    }else{
      ctx.fillStyle='#39434b';ctx.fillRect(px+5*zoom,py+5*zoom,sz-10*zoom,sz-10*zoom);
      ctx.fillStyle='#2c363f';ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
      fill(b,px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
      ctx.strokeStyle='#79858e';ctx.lineWidth=2.5*zoom;
      ctx.strokeRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
    }
    ctx.lineWidth=1;ctx.globalAlpha=1;
  };
})();
