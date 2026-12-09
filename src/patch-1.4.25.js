// 1.4.25 — каменный пол кистью от 1×1 до 9×9.
// Панель размера слева внизу появляется, когда выбран инструмент «Каменный пол» (🧱). ЛКМ кладёт квадрат выбранного размера, ПКМ убирает пол в таком же квадрате (блоки возвращаются).
// Каждая новая плитка тратит 1 каменный блок; если блоков не хватает, кладётся сколько есть. Здания и подземные трубы ПКМ-квадратом не сносятся.
(function(){
'use strict';
const F=window.__mfFloors;
if(!F||typeof F.place!=='function'||typeof placeAt!=='function'||typeof removeAt!=='function'||typeof drawGhost!=='function'){console.warn('1.4.25: нет каменного пола (1.4.14) — кисть выключена');return;}
const SIZES=[1,2,3,4,5,6,7,8,9];
let size=1;
try{const s=parseInt(localStorage.getItem('mf-floor-size'),10);if(SIZES.indexOf(s)>=0)size=s;}catch(e){}
const saveSize=()=>{try{localStorage.setItem('mf-floor-size',String(size));}catch(e){}};
const lo=n=>-((n-1)>>1),hi=n=>n>>1;
const inMap=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
const _pa=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool==='floor'&&size>1){
    for(let dy=lo(size);dy<=hi(size);dy++)for(let dx=lo(size);dx<=hi(size);dx++){
      const xx=x+dx,yy=y+dy;
      if(inMap(xx,yy))F.place(xx,yy);
    }
    return;
  }
  return _pa.apply(this,arguments);
};
const _rm=removeAt;
removeAt=function(x,y){
  if(tool==='floor'&&size>1){
    for(let dy=lo(size);dy<=hi(size);dy++)for(let dx=lo(size);dx<=hi(size);dx++){
      const xx=x+dx,yy=y+dy;
      if(!inMap(xx,yy))continue;
      if(typeof buildingAt==='function'&&buildingAt(xx,yy))continue;
      if(typeof undergroundAt==='function'&&undergroundAt(xx,yy))continue;
      _rm(xx,yy);
    }
    return;
  }
  return _rm.apply(this,arguments);
};
const _dg=drawGhost;
drawGhost=function(){
  const r=_dg.apply(this,arguments);
  if(tool==='floor'&&size>1&&mouseX>=0&&mouseY>=0){
    const sz=S*zoom,a=lo(size),px=((mouseX+a)*S-camX)*zoom,py=((mouseY+a)*S-camY)*zoom,w=size*sz;
    ctx.globalAlpha=.18;ctx.fillStyle='#9aa0aa';ctx.fillRect(px,py,w,w);ctx.globalAlpha=1;
    ctx.strokeStyle='#7ee787';ctx.lineWidth=3*zoom;ctx.setLineDash([6*zoom,4*zoom]);
    ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,w-3*zoom,w-3*zoom);ctx.setLineDash([]);ctx.lineWidth=1;
  }
  return r;
};
const panel=document.createElement('div');
panel.className='panel';
panel.style.cssText='position:fixed;left:8px;bottom:44px;z-index:11;display:none;flex-direction:column;gap:6px;padding:8px;width:176px';
const title=document.createElement('div');
title.textContent='🧱 Размер пола';
title.style.cssText='color:#ffd166;font-weight:bold;font-size:13px';
const grid9=document.createElement('div');
grid9.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:4px';
const els=[];
SIZES.forEach(n=>{
  const b=document.createElement('button');
  b.textContent=n+'×'+n;b.className='tbtn';b.style.cssText='padding:5px 0;font-size:12px';
  b.onclick=()=>{size=n;saveSize();sync();};
  grid9.appendChild(b);els.push(b);
});
const hint=document.createElement('div');
hint.style.cssText='font-size:11px;color:#9fb8c9;line-height:1.35';
hint.textContent='ЛКМ — положить квадрат, ПКМ — убрать. Каждая плитка = 1 каменный блок.';
panel.append(title,grid9,hint);
['mousedown','touchstart','wheel'].forEach(ev=>panel.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
document.body.appendChild(panel);
function sync(){
  panel.style.display=tool==='floor'?'flex':'none';
  els.forEach((b,i)=>{b.style.outline=SIZES[i]===size?'2px solid #ffd166':'none';});
}
const _set=setTool;
setTool=function(t){const r=_set.apply(this,arguments);sync();return r;};
setInterval(sync,300);
sync();
})();
