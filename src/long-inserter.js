// Мини-Factorio — длинный манипулятор
// Отрисовка, призрак, постановка, иконка технологии и подсказка.

ICONS.longInserter='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="22" width="12" height="6" rx="2" fill="#4a5258" stroke="#1b2229" stroke-width="1.5"/><path d="M10 22V12l14-8" stroke="#cfd5da" stroke-width="3.5"/><circle cx="10" cy="12" r="2.5" fill="#ffb347" stroke="#1b2229" stroke-width="1"/><path d="M24 4l6 2M24 4l2 6" stroke="#e8c24a" stroke-width="3"/></svg>';

const _drawInserter=drawInserter;
drawInserter=function(ins,ghost=false){
  if(!ins.long)return _drawInserter(ins,ghost);
  const px=(ins.x*S-camX)*zoom,py=(ins.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2,d=dirs[ins.dir];
  ctx.globalAlpha=ghost?.55:1;
  ctx.fillStyle='rgba(70,42,8,.3)';ctx.fillRect(px+8*zoom,py+10*zoom,sz-12*zoom,sz-12*zoom);
  ctx.fillStyle='#5a4026';ctx.fillRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  ctx.strokeStyle='#2c1d0f';ctx.lineWidth=2*zoom;ctx.strokeRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  const reach=(ins.held?22:16)*zoom;
  ctx.strokeStyle='#c8742a';ctx.lineWidth=4*zoom;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(cx-d[0]*6*zoom,cy-d[1]*6*zoom);ctx.lineTo(cx+d[0]*reach,cy+d[1]*reach);ctx.stroke();
  ctx.strokeStyle='#f2c01e';ctx.lineWidth=2.4*zoom;
  const ex=cx+d[0]*reach,ey=cy+d[1]*reach;
  ctx.beginPath();ctx.moveTo(ex-d[1]*4*zoom,ey+d[0]*4*zoom);ctx.lineTo(ex+d[0]*3*zoom,ey+d[1]*3*zoom);ctx.lineTo(ex+d[1]*4*zoom,ey-d[0]*4*zoom);ctx.stroke();
  ctx.lineCap='butt';
  if(ins.held)drawItemIcon(ins.held,ex+d[0]*4*zoom,ey+d[1]*4*zoom,4*zoom);
  ctx.beginPath();ctx.arc(cx-d[0]*6*zoom,cy-d[1]*6*zoom,3*zoom,0,Math.PI*2);ctx.fillStyle='#ffb347';ctx.fill();ctx.strokeStyle='#4a2a0a';ctx.lineWidth=1*zoom;ctx.stroke();
  ctx.lineWidth=1;ctx.globalAlpha=1;
};

const _drawGhost=drawGhost;
drawGhost=function(){
  if(tool!=='longInserter')return _drawGhost();
  if(mouseX<0||mouseY<0)return;
  const ok=canPlace(tool,mouseX,mouseY),sz=S*zoom;
  drawInserter({x:mouseX,y:mouseY,dir:rot,held:null,long:true},true);
  const d=dirs[rot],back=dirs[(rot+2)%4];
  ctx.strokeStyle=ok?'rgba(126,231,135,.55)':'rgba(255,90,90,.55)';ctx.lineWidth=2*zoom;
  ctx.setLineDash([4*zoom,3*zoom]);
  [[mouseX+back[0]*2,mouseY+back[1]*2],[mouseX+d[0]*2,mouseY+d[1]*2]].forEach(([gx,gy])=>{
    if(gx<0||gy<0||gx>=W||gy>=H)return;
    ctx.strokeRect((gx*S-camX)*zoom+2*zoom,(gy*S-camY)*zoom+2*zoom,sz-4*zoom,sz-4*zoom);
  });
  ctx.setLineDash([]);ctx.lineWidth=1;
};

const _handleTap=handleTap;
handleTap=function(e){
  if(tool!=='longInserter')return _handleTap(e);
  const cell=screenToCell(e.clientX,e.clientY),x=cell.x,y=cell.y;
  if(x<0||y<0||x>=W||y>=H)return;
  if(!canPlace(tool,x,y))return;
  addBuilding({type:'inserter',x,y,dir:rot,timer:0,held:null,electric:false,long:true});
};

const _describe=describe;
describe=function(b){
  const d=_describe(b);
  if(b.type==='inserter'&&b.long){d.title='Длинный манипулятор';d.desc='Берёт и кладёт предметы через одну клетку.';}
  return d;
};
