// 5.19 — метки на самих разделителях: видно настройки, не открывая окно.
//   • голубой треугольник у заднего края клетки — приоритет входа (этот вход идёт первым);
//   • оранжевый треугольник у переднего края клетки — приоритет выхода (предметы идут сюда, пока выход принимает);
//   • иконка предмета в клетке — фильтр: этот предмет идёт только на сторону этой клетки;
//   • перечёркнутый серый круг в соседней клетке — «все остальные предметы» (при включённом фильтре).
// Разделитель без настроек (режим «Нет/Нет», балансировка) остаётся без меток. Метки рисуются поверх сцены, на дальнем масштабе (< 0.45) не рисуются.
(function(){
'use strict';
if(typeof draw!=='function'||typeof ctx==='undefined'||typeof dirs==='undefined'||typeof S==='undefined'){
  console.warn('5.19: не найдены draw/ctx — метки разделителей выключены');return;
}
const IN_COL='#4fd1ff',OUT_COL='#ffb347';
function sidesOf(sp){
  const d=dirs[sp.dir],r=[-d[1],d[0]],a=sp.parts[0],b=sp.parts[1];
  return (a.x*r[0]+a.y*r[1])>(b.x*r[0]+b.y*r[1])?['R','L']:['L','R'];
}
function tri(cx,cy,d,size,col){
  const px=-d[1],py=d[0];
  ctx.beginPath();
  ctx.moveTo(cx+d[0]*size,cy+d[1]*size);
  ctx.lineTo(cx-d[0]*size*0.6+px*size*0.85,cy-d[1]*size*0.6+py*size*0.85);
  ctx.lineTo(cx-d[0]*size*0.6-px*size*0.85,cy-d[1]*size*0.6-py*size*0.85);
  ctx.closePath();
  ctx.fillStyle=col;ctx.fill();
  ctx.lineWidth=Math.max(1,size*0.25);ctx.strokeStyle='rgba(0,0,0,.8)';ctx.stroke();
}
function itemMark(item,cx,cy,sz){
  const r=sz*0.27;
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
  ctx.fillStyle='rgba(10,20,30,.85)';ctx.fill();
  let drawn=false;
  try{if(typeof drawItemIcon==='function'){drawItemIcon(item,cx,cy,sz*0.17);drawn=true;}}catch(e){}
  if(!drawn){
    let col='#ccc';try{col=(typeof itemColors!=='undefined'&&itemColors[item])||col;}catch(e){}
    ctx.beginPath();ctx.arc(cx,cy,r*0.62,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
  }
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
  ctx.lineWidth=Math.max(1.5,sz*0.06);ctx.strokeStyle='#ffffff';ctx.stroke();
}
function notMark(cx,cy,sz){
  const r=sz*0.22;
  ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
  ctx.fillStyle='rgba(10,20,30,.6)';ctx.fill();
  ctx.lineWidth=Math.max(1.5,sz*0.06);ctx.strokeStyle='#9aa8b4';ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-r*0.7,cy+r*0.7);ctx.lineTo(cx+r*0.7,cy-r*0.7);ctx.stroke();
}
function marks(sp,camx,camy,zm,cw,ch){
  const c=sp.cfg;
  if(!c||!(c.inPrio||c.outPrio||c.filter))return;
  const sz=S*zm,d=dirs[sp.dir],sd=sidesOf(sp);
  const cell=side=>sp.parts[sd.indexOf(side)];
  const center=p=>[(p.x*S-camx)*zm+sz/2,(p.y*S-camy)*zm+sz/2];
  const a=center(sp.parts[0]),b=center(sp.parts[1]);
  if(Math.max(a[0],b[0])<-sz||Math.max(a[1],b[1])<-sz||Math.min(a[0],b[0])>cw+sz||Math.min(a[1],b[1])>ch+sz)return;
  if(c.filter&&(c.filterSide==='L'||c.filterSide==='R')){
    const fp=cell(c.filterSide),op=cell(OPP(c.filterSide));
    const fc=center(fp),oc=center(op);
    itemMark(c.filter,fc[0],fc[1],sz);
    notMark(oc[0],oc[1],sz);
  }
  if(c.inPrio){const p=center(cell(c.inPrio));tri(p[0]-d[0]*sz*0.34,p[1]-d[1]*sz*0.34,d,sz*0.15,IN_COL);}
  if(c.outPrio&&!c.filter){const p=center(cell(c.outPrio));tri(p[0]+d[0]*sz*0.34,p[1]+d[1]*sz*0.34,d,sz*0.15,OUT_COL);}
}
const OPP=s=>s==='L'?'R':'L';
const _draw=draw;
draw=function(){
  const r=_draw.apply(this,arguments);
  try{
    if(zoom<0.45)return r;
    let any=false;
    ctx.save();ctx.setTransform(1,0,0,1,0,0);
    for(let i=0;i<buildings.length;i++){
      const b=buildings[i];
      if(b.type==='splitter'&&b.parts&&b.parts[0]===b&&b.cfg)marks(b,camX,camY,zoom,canvas.width,canvas.height);
    }
    ctx.restore();
  }catch(e){try{ctx.restore();}catch(_){}}
  return r;
};

// легенда в окне 5.16
function addLegend(p){
  if(p.querySelector('#mfSplitLegend'))return;
  const l=document.createElement('div');l.id='mfSplitLegend';
  l.style.cssText='margin-top:8px;padding-top:6px;border-top:1px solid #33566e;color:#8fa6b8;font-size:11px;line-height:1.5';
  const row=(col,txt)=>{const r=document.createElement('div');const s=document.createElement('b');s.textContent='▶ ';s.style.color=col;r.appendChild(s);r.appendChild(document.createTextNode(txt));return r;};
  const t=document.createElement('div');t.textContent='Метки на разделителе:';t.style.cssText='color:#e8f1ff;font-weight:bold';l.appendChild(t);
  l.appendChild(row(IN_COL,'приоритет входа'));
  l.appendChild(row(OUT_COL,'приоритет выхода'));
  const f=document.createElement('div');f.textContent='◉ иконка предмета — фильтр; ⊘ — все остальные';l.appendChild(f);
  p.appendChild(l);
}
try{
  const mo=new MutationObserver(()=>{const p=document.getElementById('mfSplitPanel');if(p){addLegend(p);}});
  mo.observe(document.body,{childList:true});
  const p0=document.getElementById('mfSplitPanel');if(p0)addLegend(p0);
}catch(e){}
})();
