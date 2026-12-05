// 1.3.09 (пробный) — персонаж как в Factorio: ходит на WASD/стрелках, камера следует за ним, смотрит на курсор. Выключается кнопкой в меню.
(function(){
'use strict';
if(window.__isMobile)return;
const KEY='mf-char',SPEED=0.13,R=0.32;
let enabled=true;
try{enabled=localStorage.getItem(KEY)!=='off';}catch(e){}
const ch={x:0,y:0,ang:0,phase:0,moving:false};
let mcx=-1,mcy=-1;

function reset(){
  ch.x=(camX+canvas.width/zoom/2)/S;
  ch.y=(camY+canvas.height/zoom/2)/S;
}
reset();

const PASS=new Set(['belt','ubelt','inserter','splitter','pole']);
function solidCell(cx,cy){
  if(cx<0||cy<0||cx>=W||cy>=H)return true;
  const row=grid[cy],g=row&&row[cx];
  if(!g)return false;
  if(g.type==='water'||g.type==='tree')return true;
  const b=buildingAt(cx,cy);
  return !!(b&&!PASS.has(b.type));
}
function blockedAt(px,py){
  return solidCell(Math.floor(px-R),Math.floor(py-R))||solidCell(Math.floor(px+R),Math.floor(py-R))||
         solidCell(Math.floor(px-R),Math.floor(py+R))||solidCell(Math.floor(px+R),Math.floor(py+R));
}
function moveChar(dx,dy){
  const stuck=blockedAt(ch.x,ch.y);
  const ox=ch.x,oy=ch.y;
  if(stuck||!blockedAt(ch.x+dx,ch.y))ch.x+=dx;
  if(stuck||!blockedAt(ch.x,ch.y+dy))ch.y+=dy;
  return Math.hypot(ch.x-ox,ch.y-oy);
}

window.addEventListener('mousemove',e=>{mcx=e.clientX;mcy=e.clientY;});
canvas.addEventListener('mouseleave',()=>{mcx=-1;mcy=-1;});

const _updateCamera=updateCamera;
updateCamera=function(){
  if(!enabled)return _updateCamera();
  const ae=document.activeElement,typing=ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA');
  let dx=0,dy=0;
  if(!typing){
    if(keys['w']||keys['ц']||keys['arrowup'])dy-=1;
    if(keys['s']||keys['ы']||keys['arrowdown'])dy+=1;
    if(keys['a']||keys['ф']||keys['arrowleft'])dx-=1;
    if(keys['d']||keys['в']||keys['arrowright'])dx+=1;
  }
  ch.moving=false;
  if(dx||dy){
    const n=Math.hypot(dx,dy),sp=SPEED*(keys['shift']?1.6:1);
    const moved=moveChar(dx/n*sp,dy/n*sp);
    if(moved>0.001){ch.moving=true;ch.phase+=moved*2.4;ch.walkAng=Math.atan2(dy,dx);}
  }
  const tx=ch.x*S-canvas.width/zoom/2,ty=ch.y*S-canvas.height/zoom/2;
  if(Math.abs(tx-camX)>3000||Math.abs(ty-camY)>3000){camX=tx;camY=ty;}
  else{camX+=(tx-camX)*0.2;camY+=(ty-camY)*0.2;}
  camX=Math.max(0,Math.min(Math.max(0,W*S-canvas.width/zoom),camX));
  camY=Math.max(0,Math.min(Math.max(0,H*S-canvas.height/zoom),camY));
};

function angDiff(a,b){let d=b-a;while(d>Math.PI)d-=Math.PI*2;while(d<-Math.PI)d+=Math.PI*2;return d;}
function drawChar(){
  const px=(ch.x*S-camX)*zoom,py=(ch.y*S-camY)*zoom;
  if(px<-80||py<-80||px>canvas.width+80||py>canvas.height+80)return;
  let target=ch.ang;
  if(mcx>=0){
    const r=canvas.getBoundingClientRect();
    const wx=((mcx-r.left)*(canvas.width/r.width)/zoom+camX)/S,wy=((mcy-r.top)*(canvas.height/r.height)/zoom+camY)/S;
    if(Math.hypot(wx-ch.x,wy-ch.y)>0.25)target=Math.atan2(wy-ch.y,wx-ch.x);
  }else if(ch.moving&&ch.walkAng!==undefined)target=ch.walkAng;
  ch.ang+=angDiff(ch.ang,target)*0.25;
  ctx.save();
  ctx.translate(px,py);ctx.scale(zoom,zoom);
  ctx.fillStyle='rgba(0,0,0,.28)';
  ctx.beginPath();ctx.ellipse(3,6,11,8,0,0,Math.PI*2);ctx.fill();
  ctx.rotate(ch.ang);
  const sw=ch.moving?Math.sin(ch.phase)*5:0;
  ctx.fillStyle='#3b3f45';ctx.strokeStyle='#14171a';ctx.lineWidth=1.2;
  [[sw,-4.5],[-sw,4.5]].forEach(p=>{ctx.beginPath();ctx.ellipse(p[0],p[1],5,3.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();});
  rr(-12,-7,7,14,3,'#555d66','#1b2026',1.4);
  ctx.beginPath();ctx.ellipse(0,0,8,11,0,0,Math.PI*2);
  ctx.fillStyle='#e0902a';ctx.fill();ctx.strokeStyle='#5a3408';ctx.lineWidth=1.6;ctx.stroke();
  ctx.fillStyle='rgba(255,240,180,.55)';ctx.fillRect(-1,-9,2.4,18);
  ctx.fillStyle='#c97a1d';ctx.strokeStyle='#5a3408';ctx.lineWidth=1.2;
  [-1,1].forEach(s=>{
    const sh=ch.moving?Math.sin(ch.phase+(s>0?0:Math.PI))*2.5:0;
    ctx.beginPath();ctx.ellipse(4+sh,s*11,4.6,3.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  });
  ctx.beginPath();ctx.arc(2,0,6.5,0,Math.PI*2);
  ctx.fillStyle='#f1f1ea';ctx.fill();ctx.strokeStyle='#3a3d40';ctx.lineWidth=1.4;ctx.stroke();
  ctx.beginPath();ctx.ellipse(6,0,2.6,4.2,0,0,Math.PI*2);
  ctx.fillStyle='#2b78a8';ctx.fill();
  ctx.restore();
}
const _draw=draw;
draw=function(){
  _draw();
  if(enabled)drawChar();
};

const _startGame=startGame;
startGame=function(){_startGame();reset();};
const _restoreSave=restoreSave;
restoreSave=function(d){_restoreSave(d);reset();};

const menu=document.getElementById('menuPanel');
if(menu){
  const btn=document.createElement('button');
  btn.className='tbtn';
  const upd=()=>{btn.textContent='🧍 Персонаж: '+(enabled?'вкл':'выкл');};
  upd();
  btn.onclick=()=>{
    enabled=!enabled;
    if(enabled)reset();
    try{localStorage.setItem(KEY,enabled?'on':'off');}catch(e){}
    upd();
  };
  menu.appendChild(btn);
}
})();
