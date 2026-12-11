// 5.30 — на нефтезаводе видно, что он делает.
// Вместо знака «?» на корпусе рисуется иконка продукта:
//   • выбранная сера или пластик — одна иконка;
//   • режим «Чередовать» — рядом сера и пластик.
(function(){
'use strict';
if(typeof recipePlate!=='function'||typeof ctx==='undefined'){
  console.warn('5.30: нет recipePlate — иконка на нефтезаводе выключена');return;
}
function sulfurIcon(cx,cy,r){
  ctx.beginPath();
  ctx.moveTo(cx-r,cy+r*.75);
  ctx.quadraticCurveTo(cx-r*.55,cy-r*.55,cx,cy-r);
  ctx.quadraticCurveTo(cx+r*.55,cy-r*.55,cx+r,cy+r*.75);
  ctx.closePath();
  ctx.fillStyle='#e8e13a';ctx.fill();
  ctx.strokeStyle='#7a6d08';ctx.lineWidth=Math.max(1,r*.18);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.5)';
  ctx.beginPath();ctx.arc(cx-r*.25,cy-r*.15,r*.2,0,Math.PI*2);ctx.fill();
}
function plasticIcon(cx,cy,r){
  ctx.fillStyle='#e6e6e6';ctx.strokeStyle='#8a949d';ctx.lineWidth=Math.max(1,r*.18);
  ctx.beginPath();
  ctx.rect(cx-r*.62,cy-r*.55,r*1.24,r*1.35);
  ctx.fill();ctx.stroke();
  ctx.fillStyle='#cfd8e1';
  ctx.fillRect(cx-r*.22,cy-r,r*.44,r*.5);
  ctx.strokeRect(cx-r*.22,cy-r,r*.44,r*.5);
  ctx.fillStyle='rgba(255,255,255,.9)';
  ctx.fillRect(cx-r*.4,cy-r*.25,r*.22,r*.55);
}
window.__mfDrawOilIcons={sulfurIcon,plasticIcon};

const _plate=recipePlate;
recipePlate=function(b,cx,cy,rad){
  if(b&&b.type==='refinery'){
    ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);
    ctx.fillStyle='#101a22';ctx.fill();
    ctx.strokeStyle='#6f8aa0';ctx.lineWidth=2;ctx.stroke();
    const pick=b.oilRecipe==='sulfur'||b.oilRecipe==='plastic'?b.oilRecipe:null;
    if(pick==='sulfur')sulfurIcon(cx,cy,rad*.62);
    else if(pick==='plastic')plasticIcon(cx,cy,rad*.62);
    else{
      sulfurIcon(cx-rad*.34,cy,rad*.38);
      plasticIcon(cx+rad*.34,cy,rad*.38);
    }
    return;
  }
  return _plate.apply(this,arguments);
};
})();
