// 1.3.02 — упрощённая отрисовка при зуме <= 0.50 + показ версии.
// Подменяются функции рисования (как в terrain-render.js и patch-1.2.14.js): клетки (в т.ч. вода), деревья, здания, предметы.
// При зуме > 0.50 всё вызывается как раньше.
(function(){
'use strict';
const VERSION='1.3.02';
const LOW_ZOOM=0.5;
const low=()=>zoom<=LOW_ZOOM+1e-9;

function showVersion(){
  const l=document.createElement('div');
  l.style.cssText='position:fixed;right:8px;bottom:0;font:10px Arial,sans-serif;color:#9fb8c9;opacity:.55;z-index:5;pointer-events:none';
  const upd=()=>{l.textContent='v'+VERSION+(low()?' · LOD':'');};
  upd();setInterval(upd,250);
  document.body.appendChild(l);
  const h=document.querySelector('#startScreen h1');if(h)h.textContent+=' '+VERSION;
  const m=document.querySelector('#menuPanel h3');if(m)m.textContent+=' · v'+VERSION;
}
showVersion();

const TERRAIN={ground:'#c8a05e',tree:'#68883a',water:'#2f7d8c',ironOre:'#7d8a99',copperOre:'#c8733f',coal:'#2a2c2e'};
const _drawTerrain=drawTerrain;
drawTerrain=function(x,y){
  if(!low())return _drawTerrain(x,y);
  const sz=S*zoom,px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
  const L=Math.floor(px),T=Math.floor(py);
  ctx.fillStyle=TERRAIN[grid[y][x].type]||TERRAIN.ground;
  ctx.fillRect(L,T,Math.ceil(px+sz)-L,Math.ceil(py+sz)-T);
};

function skipWhenLow(name){
  const orig=window[name];
  if(typeof orig!=='function')return;
  window[name]=function(){
    if(low())return;
    return orig.apply(this,arguments);
  };
}
skipWhenLow('drawTrees');
skipWhenLow('drawItemIcon');
skipWhenLow('drawPoles');
skipWhenLow('drawParts');

function flat(name,colorOf){
  const orig=window[name];
  if(typeof orig!=='function')return;
  window[name]=function(b,ghost){
    if(!low()||ghost)return orig.apply(this,arguments);
    const sz=S*zoom,px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
    ctx.fillStyle=colorOf(b);
    ctx.fillRect(px,py,(b.w||1)*sz,(b.h||1)*sz);
  };
}
flat('drawMinerG',b=>b.electric?'#2f5d7a':'#55606a');
flat('drawFurnaceG',()=>'#6a5446');
flat('drawEFurnaceG',()=>'#4b5a68');
flat('drawAssemblerG',()=>'#3a5068');
flat('drawBoilerG',()=>'#7b8590');
flat('drawTurbineG',()=>'#5a8798');
flat('drawPumpG',()=>'#3d86b3');
flat('drawStorageG',()=>'#b88442');
flat('drawLabG',()=>'#5f7f6c');
flat('drawBelt',()=>'#3a4147');
flat('drawUBelt',()=>'#343d44');
flat('drawPipe',()=>'#2a5f86');
flat('drawSplitterCell',()=>'#6b4a1f');
flat('drawInserter',()=>'#c8742a');
})();