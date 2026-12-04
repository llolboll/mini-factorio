// 1.3.01 — LOD при зуме <= 0.50 + показ версии.
(function(){
'use strict';
const VERSION='1.3.01';
const LOW_ZOOM=0.5;
const COL={ground:[200,160,96],tree:[96,122,54],water:[38,118,132],ironOre:[125,138,153],copperOre:[200,115,63],coal:[40,42,44]};
const BCOL={belt:'#3a4147',ubelt:'#343d44',pipe:'#2a5f86',miner:'#55606a',furnace:'#6a5446',efurnace:'#4b5a68',assembler:'#3a5068',boiler:'#7b8590',turbine:'#5a8798',pump:'#3d86b3',storage:'#b88442',lab:'#5f7f6c',splitter:'#6b4a1f',inserter:'#c8742a',pole:'#6b4a2b'};
let tex=null,tctx=null,timg=null,texAt=0;
function showVersion(){
  const l=document.createElement('div');
  l.textContent='v'+VERSION;
  l.style.cssText='position:fixed;right:8px;bottom:0;font:10px Arial,sans-serif;color:#9fb8c9;opacity:.55;z-index:5;pointer-events:none';
  document.body.appendChild(l);
  const h=document.querySelector('#startScreen h1');if(h)h.textContent+=' '+VERSION;
  const m=document.querySelector('#menuPanel h3');if(m)m.textContent+=' · v'+VERSION;
}
showVersion();
function buildTex(){
  if(!tex){tex=document.createElement('canvas');tex.width=W;tex.height=H;tctx=tex.getContext('2d');timg=tctx.createImageData(W,H);}
  const d=timg.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const cell=grid[y]&&grid[y][x];
    const c=COL[cell?cell.type:'ground']||COL.ground;
    const i=(y*W+x)*4;
    d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;
  }
  tctx.putImageData(timg,0,0);
}
function drawLow(){
  ensureView();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#8a6a38';ctx.fillRect(0,0,canvas.width,canvas.height);
  const now=performance.now();
  if(!tex||now-texAt>500){buildTex();texAt=now;}
  ctx.imageSmoothingEnabled=true;
  ctx.drawImage(tex,-camX*zoom,-camY*zoom,W*S*zoom,H*S*zoom);
  const sz=S*zoom,cw=canvas.width,ch=canvas.height;
  for(const b of buildings){
    const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
    const w=(b.w||1)*sz,h=(b.h||1)*sz;
    if(px+w<0||py+h<0||px>cw||py>ch)continue;
    if(b.type==='pole'){ctx.fillStyle=BCOL.pole;ctx.fillRect(px+sz*.35,py+sz*.35,sz*.3,sz*.3);continue;}
    ctx.fillStyle=(b.type==='miner'&&b.electric)?'#2f5d7a':(BCOL[b.type]||'#888');
    ctx.fillRect(px,py,w,h);
  }
  if(tool)drawGhost();
  updateInfoPanel();
}
const _draw=draw;
draw=function(){
  if(!(zoom<=LOW_ZOOM+1e-9))return _draw();
  try{drawLow();}catch(e){console.error('patch-1.3.01: low-detail failed, using original draw',e);return _draw();}
};
})();