// 6.45 — скопированная схема сразу видна под курсором: полупрозрачный предпросмотр всех построек (ленты, манипуляторы, сборщики)
// двигается вместе с мышью, ещё до нажатия. Зажимать Shift для просмотра больше не нужно.
// Вставка — как раньше: Shift+ЛКМ ставит схему голограммами. Поворот R, отражения X и V тоже сразу видны в предпросмотре.
(function(){
'use strict';
try{
const G=window.__mfGhosts;
if(!G||typeof draw!=='function'||typeof canvas==='undefined'){console.warn('6.45: нет голограмм — предпросмотр выключен');return;}
const COL='rgba(140,235,255,';
function clipCell(){
  if(typeof mouseX!=='number'||typeof mouseY!=='number')return null;
  if(mouseX<0||mouseY<0||mouseX>=W||mouseY>=H)return null;
  return{x:mouseX,y:mouseY};
}
function preview(){
  const c=G.clip,cell=clipCell();
  if(!c||!Array.isArray(c.items)||!c.items.length||!cell)return;
  const sz=S*zoom,cw=canvas.width,ch=canvas.height;
  ctx.save();
  const bx=(cell.x*S-camX)*zoom,by=(cell.y*S-camY)*zoom,bw=Math.max(c.w,1)*sz,bh=Math.max(c.h,1)*sz;
  ctx.fillStyle=COL+'0.07)';
  ctx.fillRect(bx,by,bw,bh);
  ctx.strokeStyle=COL+'0.55)';ctx.lineWidth=1.5*zoom;ctx.setLineDash([8*zoom,6*zoom]);
  ctx.strokeRect(bx+1,by+1,bw-2,bh-2);ctx.setLineDash([]);
  for(const it of c.items){
    const x=cell.x+it.dx,y=cell.y+it.dy,w=(it.w||1)*sz,h=(it.h||1)*sz;
    const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
    if(px<-w||py<-h||px>cw||py>ch)continue;
    ctx.fillStyle=COL+'0.18)';
    ctx.fillRect(px,py,w,h);
    ctx.strokeStyle=COL+'0.8)';ctx.lineWidth=1.4*zoom;
    ctx.strokeRect(px+.7,py+.7,w-1.4,h-1.4);
    if(typeof it.rot==='number'&&it.rot){
      ctx.save();ctx.translate(px+w/2,py+h/2);ctx.rotate(it.rot*Math.PI/2);
      ctx.fillStyle=COL+'0.85)';
      ctx.beginPath();ctx.moveTo(0,-h*.22);ctx.lineTo(w*.18,0);ctx.lineTo(0,h*.22);ctx.closePath();ctx.fill();ctx.restore();
    }
  }
  ctx.restore();
}
const _draw=draw;
draw=function(){const r=_draw.apply(this,arguments);try{preview();}catch(e){}return r;};
window.__mfBlueprintPreview=true;
}catch(e){console.warn('6.45: предпросмотр схемы не запустился',e);}
})();
