// 6.46 — голограммы (планы построек) и копирование схем.
// • Shift+ЛКМ — поставить голограмму выбранного здания.
// • Shift+ПКМ по голограмме — убрать её.
// • Ctrl+Shift+протяжка — скопировать все постройки в прямоугольнике.
// • Shift+ЛКМ после копирования — поставить схему голограммами.
(function(){
'use strict';
try{
if(typeof canvas==='undefined'||typeof draw!=='function'||typeof placeAt!=='function'){
  console.warn('6.46: нет canvas/draw/placeAt — голограммы выключены');return;
}
const $=id=>document.getElementById(id);
const toast=m=>{try{window.__mf.toast(m);}catch(e){}};
const S2=()=>S*zoom;
let ghosts=[];
let clip=null;
let sel=null;

try{
  const _snap=snapshot;
  snapshot=function(){
    const s=_snap.apply(this,arguments);
    s.mfGhosts=ghosts.map(g=>{const o={t:g.t,x:g.x,y:g.y};if(g.w>1||g.h>1){o.w=g.w;o.h=g.h;}if(g.rot)o.rot=g.rot;if(g.recipe)o.recipe=g.recipe;return o;});
    return s;
  };
  const _rs=restoreSave;
  restoreSave=function(d){
    const r=_rs.apply(this,arguments);
    ghosts=[];
    if(d&&Array.isArray(d.mfGhosts)){
      d.mfGhosts.slice(0,4000).forEach(o=>{
        if(!o||typeof o.t!=='string'||!Number.isInteger(o.x)||!Number.isInteger(o.y))return;
        if(o.x<0||o.y<0||o.x>=W||o.y>=H)return;
        ghosts.push({t:o.t,x:o.x,y:o.y,w:o.w||1,h:o.h||1,rot:o.rot||0,recipe:o.recipe||null});
      });
    }
    return r;
  };
}catch(e){console.warn('6.46: сохранение голограмм',e);}

function cellAt(e){
  if(!e||e.target!==canvas)return null;
  try{const c=screenToCell(e.clientX,e.clientY);if(c&&Number.isFinite(c.x)&&Number.isFinite(c.y))return c;}catch(err){}
  try{
    const r=canvas.getBoundingClientRect();
    const px=(e.clientX-r.left)*canvas.width/(r.width||1),py=(e.clientY-r.top)*canvas.height/(r.height||1);
    return{x:Math.floor((camX+px/zoom)/S),y:Math.floor((camY+py/zoom)/S)};
  }catch(err){return null;}
}
function ghostAt(x,y){
  for(let i=ghosts.length-1;i>=0;i--){
    const g=ghosts[i];
    if(x>=g.x&&x<g.x+g.w&&y>=g.y&&y<g.y+g.h)return g;
  }
  return null;
}
function occupied(x,y,w,h){
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++){
    if(buildingAt(x+dx,y+dy))return true;
  }
  return false;
}
function addGhost(g){
  if(g.x<0||g.y<0||g.x+g.w>W||g.y+g.h>H)return false;
  if(occupied(g.x,g.y,g.w,g.h))return false;
  const ex=ghostAt(g.x,g.y);
  if(ex)ghosts.splice(ghosts.indexOf(ex),1);
  ghosts.push(g);
  return true;
}
function toolSize(t){
  try{if(typeof sizeOf==='function'){const s=sizeOf(t);if(s)return s;}}catch(e){}
  const rec={assembler:[2,2],furnace:[2,2],efurnace:[2,2],boiler:[2,2],lab:[2,2],refinery:[3,2],storage:[2,2],pumpjack:[2,2],miner:[2,2],eminer:[2,2],turret:[1,1]};
  const s=rec[t]||[1,1];
  return {w:s[0],h:s[1]};
}
function placeGhostAt(t,x,y,rot,recipe){
  const sz=toolSize(t);
  return addGhost({t:t,x:x,y:y,w:sz.w,h:sz.h,rot:rot||0,recipe:recipe||null});
}
function copyRegion(x0,y0,x1,y1){
  const ax=Math.min(x0,x1),ay=Math.min(y0,y1),bx=Math.max(x0,x1),by=Math.max(y0,y1);
  const items=[];
  for(const b of buildings){
    if(b.type==='ruin')continue;
    if(b.x<ax||b.y<ay||b.x>=bx||b.y>=by)continue;
    const o={t:b.type,dx:b.x-ax,dy:b.y-ay,w:b.w||1,h:b.h||1,rot:b.rot||0};
    if(b.recipe)o.recipe=b.recipe;
    if(b.type==='inserter'&&b.dir!==undefined)o.rot=b.dir;
    if(b.type==='splitter'&&b.cfg)o.cfg=b.cfg;
    items.push(o);
  }
  if(!items.length){toast('В этой области нет построек');return false;}
  clip={w:bx-ax,h:by-ay,items:items};
  const kinds={};
  items.forEach(i=>{kinds[i.t]=(kinds[i.t]||0)+1;});
  const txt=Object.keys(kinds).map(k=>((buildingNames&&buildingNames[k])||k)+' ×'+kinds[k]).join(', ');
  toast('Скопировано построек: '+items.length+' — '+txt);
  return true;
}
function pasteClip(cx,cy){
  if(!clip)return false;
  let n=0;
  for(const it of clip.items){
    if(addGhost({t:it.t,x:cx+it.dx,y:cy+it.dy,w:it.w,h:it.h,rot:it.rot||0,recipe:it.recipe||null,cfg:it.cfg}))n++;
  }
  toast(n?('Поставлено голограмм: '+n+' из '+clip.items.length):'Здесь нет места для схемы');
  return n>0;
}

function onDown(e){
  if(e.button===2&&e.shiftKey){
    const c=cellAt(e);if(!c)return;
    const g=ghostAt(c.x,c.y);
    if(g){e.preventDefault();e.stopImmediatePropagation();ghosts.splice(ghosts.indexOf(g),1);toast('Голограмма убрана');}
    return;
  }
  if(e.button!==0||!e.shiftKey)return;
  const c=cellAt(e);if(!c)return;
  if(e.ctrlKey||e.metaKey){
    e.preventDefault();e.stopImmediatePropagation();
    sel={x0:c.x,y0:c.y,x1:c.x,y1:c.y};
    return;
  }
  e.preventDefault();e.stopImmediatePropagation();
  if(clip){if(pasteClip(c.x,c.y)){try{render(true);}catch(_){}}return;}
  const t=typeof tool!=='undefined'?tool:null;
  if(!t||t==='repair'||t==='rifle'){toast('Выбери здание в панели, потом Shift+ЛКМ поставит его голограмму');return;}
  if(placeGhostAt(t,c.x,c.y,typeof rot==='number'?rot:0)){toast('Голограмма: '+((buildingNames&&buildingNames[t])||t));try{render(true);}catch(_){}}
  else toast('Здесь уже что-то стоит');
}
function onMove(e){
  if(!sel)return;
  const c=cellAt(e);if(!c)return;
  sel.x1=c.x;sel.y1=c.y;
}
function onUp(){
  if(!sel)return;
  const s=sel;sel=null;
  copyRegion(s.x0,s.y0,s.x1,s.y1);
}
window.addEventListener('mousedown',onDown,true);
window.addEventListener('mousemove',onMove,true);
window.addEventListener('mouseup',onUp,true);

const imgs={};
function iconOf(t){
  if(imgs[t]!==undefined)return imgs[t];
  let s=null;
  try{s=(window.ICONS&&ICONS[t])||null;}catch(e){}
  if(!s){imgs[t]=null;return null;}
  const im=new Image();
  im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s.indexOf('xmlns')<0?s.replace('<svg ','<svg xmlns=\"http://www.w3.org/2000/svg\" '):s);
  imgs[t]=im;return im;
}
function drawGhosts(){
  if(!ghosts.length&&!sel)return;
  const sz=S2(),cw=canvas.width,ch=canvas.height;
  ctx.save();
  for(const g of ghosts){
    const px=(g.x*S-camX)*zoom,py=(g.y*S-camY)*zoom,w=g.w*sz,h=g.h*sz;
    if(px<-w||py<-h||px>cw||py>ch)continue;
    ctx.fillStyle='rgba(90,200,255,.13)';
    ctx.fillRect(px,py,w,h);
    ctx.strokeStyle='rgba(120,220,255,.85)';ctx.lineWidth=2*zoom;ctx.setLineDash([7*zoom,5*zoom]);
    ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,w-3*zoom,h-3*zoom);ctx.setLineDash([]);
    const im=iconOf(g.t);
    if(im&&im.complete&&im.naturalWidth){
      const s=Math.min(w,h)*.8;
      ctx.globalAlpha=.55;ctx.drawImage(im,px+(w-s)/2,py+(h-s)/2,s,s);ctx.globalAlpha=1;
    }
    if(g.rot){
      ctx.save();ctx.translate(px+w/2,py+h/2);ctx.rotate(g.rot*Math.PI/2);
      ctx.fillStyle='rgba(160,235,255,.75)';
      ctx.beginPath();ctx.moveTo(0,-h*.22);ctx.lineTo(w*.16,0);ctx.lineTo(0,h*.22);ctx.closePath();ctx.fill();ctx.restore();
    }
  }
  if(sel){
    const x=Math.min(sel.x0,sel.x1),y=Math.min(sel.y0,sel.y1);
    const w=(Math.abs(sel.x1-sel.x0)+1)*sz,h=(Math.abs(sel.y1-sel.y0)+1)*sz;
    const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
    ctx.fillStyle='rgba(120,220,255,.12)';ctx.fillRect(px,py,w,h);
    ctx.strokeStyle='#7fe3ff';ctx.lineWidth=2*zoom;ctx.setLineDash([6*zoom,4*zoom]);ctx.strokeRect(px,py,w,h);ctx.setLineDash([]);
  }
  ctx.restore();
}
const _draw=draw;
draw=function(){const r=_draw.apply(this,arguments);try{drawGhosts();}catch(e){}return r;};

const _pa=placeAt;
placeAt=function(x,y){
  if(x>=0&&y>=0&&x<W&&y<H){
    const g=ghostAt(x,y);
    if(g&&!occupied(g.x,g.y,g.w,g.h))ghosts.splice(ghosts.indexOf(g),1);
  }
  return _pa.apply(this,arguments);
};

try{
  const menu=$('menuPanel');
  if(menu&&!$('mfGhostClear')){
    const b=document.createElement('button');
    b.className='tbtn';b.id='mfGhostClear';b.textContent='👻 Убрать все голограммы';
    b.onclick=()=>{if(!ghosts.length){toast('Голограмм нет');return;}if(!confirm('Убрать все голограммы ('+ghosts.length+')?'))return;ghosts=[];try{render(true);}catch(e){}toast('Голограммы убраны');};
    const sg=$('saveGame');
    if(sg&&sg.parentNode===menu)menu.insertBefore(b,sg);else menu.appendChild(b);
    ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  }
}catch(e){}

window.__mfGhosts={get list(){return ghosts;},clear:function(){ghosts=[];},get clip(){return clip;},copyRegion:copyRegion,pasteClip:pasteClip,cellAt:cellAt};
try{console.info('6.46: голограммы включены');}catch(e){}
}catch(e){console.warn('6.46: голограммы не запустились',e);}
})();
