// 1.3.10 (пробный) — персонаж как в Factorio: ходит на WASD/стрелках, камера следует за ним, смотрит на курсор.
// Новое в 1.3.10: выбор цвета комбинезона и ник игрока над персонажем (настройки в меню). Выключается кнопкой в меню.
(function(){
'use strict';
if(window.__isMobile)return;
const KEY='mf-char',LOOK='mf-char-look',SPEED=0.13,R=0.32;
const COLORS=['#e0902a','#d94a4a','#4aa3d8','#52c46a','#b36ae0','#f0d24a','#e6e6e6','#3a3f46'];
let enabled=true;
try{enabled=localStorage.getItem(KEY)!=='off';}catch(e){}
const look={name:'Игрок',color:COLORS[0]};
try{
  const s=JSON.parse(localStorage.getItem(LOOK)||'null');
  if(s&&typeof s.name==='string')look.name=s.name.slice(0,16);
  if(s&&/^#[0-9a-fA-F]{6}$/.test(s.color||''))look.color=s.color;
}catch(e){}
function saveLook(){try{localStorage.setItem(LOOK,JSON.stringify(look));}catch(e){}}
function shade(hex,f){
  const n=parseInt(hex.slice(1),16);
  let r=n>>16&255,g=n>>8&255,b=n&255;
  if(f>=0){r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f;}
  else{r*=1+f;g*=1+f;b*=1+f;}
  return 'rgb('+Math.round(r)+','+Math.round(g)+','+Math.round(b)+')';
}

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

function drawName(px,py){
  const name=look.name.trim();
  if(!name)return;
  const fs=Math.max(11,Math.min(18,13*zoom));
  ctx.save();
  ctx.font='bold '+fs+'px Arial';
  ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(name).width+14,h=fs+7;
  const x=px-w/2,y=py-26*zoom-h;
  rr(x,y,w,h,h/2,'rgba(10,20,30,.66)');
  ctx.fillStyle='#fff';
  ctx.fillText(name,px,y+h/2+1);
  ctx.restore();
}

function drawChar(){
  const px=(ch.x*S-camX)*zoom,py=(ch.y*S-camY)*zoom;
  if(px<-120||py<-120||px>canvas.width+120||py>canvas.height+120)return;
  let target=ch.ang;
  if(mcx>=0){
    const r=canvas.getBoundingClientRect();
    const wx=((mcx-r.left)*(canvas.width/r.width)/zoom+camX)/S,wy=((mcy-r.top)*(canvas.height/r.height)/zoom+camY)/S;
    if(Math.hypot(wx-ch.x,wy-ch.y)>0.25)target=Math.atan2(wy-ch.y,wx-ch.x);
  }else if(ch.moving&&ch.walkAng!==undefined)target=ch.walkAng;
  ch.ang+=angDiff(ch.ang,target)*0.25;
  const suit=look.color,suitDark=shade(suit,-.2),suitEdge=shade(suit,-.6),stripe=shade(suit,.55);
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
  ctx.fillStyle=suit;ctx.fill();ctx.strokeStyle=suitEdge;ctx.lineWidth=1.6;ctx.stroke();
  ctx.globalAlpha=.7;ctx.fillStyle=stripe;ctx.fillRect(-1,-9,2.4,18);ctx.globalAlpha=1;
  ctx.fillStyle=suitDark;ctx.strokeStyle=suitEdge;ctx.lineWidth=1.2;
  [-1,1].forEach(s=>{
    const sh=ch.moving?Math.sin(ch.phase+(s>0?0:Math.PI))*2.5:0;
    ctx.beginPath();ctx.ellipse(4+sh,s*11,4.6,3.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  });
  ctx.beginPath();ctx.arc(2,0,6.5,0,Math.PI*2);
  ctx.fillStyle='#f1f1ea';ctx.fill();ctx.strokeStyle='#3a3d40';ctx.lineWidth=1.4;ctx.stroke();
  ctx.beginPath();ctx.ellipse(6,0,2.6,4.2,0,0,Math.PI*2);
  ctx.fillStyle='#2b78a8';ctx.fill();
  ctx.restore();
  drawName(px,py);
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

// настройки в меню
const menu=document.getElementById('menuPanel');
if(menu){
  const box=document.createElement('div');
  box.style.cssText='display:flex;flex-direction:column;gap:6px;border-top:1px solid rgba(127,163,184,.3);padding-top:6px';
  const title=document.createElement('span');
  title.style.cssText='font-size:12px;color:#9fb8c9';
  title.textContent='🧍 Персонаж';
  box.appendChild(title);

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
  box.appendChild(btn);

  const inp=document.createElement('input');
  inp.type='text';inp.maxLength=16;inp.placeholder='Ник игрока';inp.value=look.name;inp.autocomplete='off';
  inp.style.cssText='padding:6px 8px;border-radius:8px;border:1px solid #33566e;background:#0b141c;color:#e8f1ff;font-size:13px;min-width:0';
  ['keydown','keyup','keypress'].forEach(t=>inp.addEventListener(t,e=>e.stopPropagation()));
  inp.addEventListener('input',()=>{look.name=inp.value.replace(/[\u0000-\u001f]/g,'').slice(0,16);saveLook();});
  box.appendChild(inp);

  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';
  const sw=[];
  const mark=()=>sw.forEach(s=>{s.style.outline=(s.dataset.c.toLowerCase()===look.color.toLowerCase())?'2px solid #ffd166':'2px solid transparent';});
  COLORS.forEach(c=>{
    const s=document.createElement('button');
    s.dataset.c=c;s.title=c;
    s.style.cssText='width:24px;height:24px;border-radius:50%;border:1px solid #0b141c;cursor:pointer;padding:0;background:'+c;
    s.onclick=()=>{look.color=c;saveLook();colorInp.value=c;mark();};
    sw.push(s);row.appendChild(s);
  });
  const colorInp=document.createElement('input');
  colorInp.type='color';colorInp.value=look.color;colorInp.title='Свой цвет';
  colorInp.style.cssText='width:30px;height:26px;padding:0;border:none;background:none;cursor:pointer';
  colorInp.addEventListener('input',()=>{look.color=colorInp.value;saveLook();mark();});
  row.appendChild(colorInp);
  box.appendChild(row);
  mark();
  menu.appendChild(box);
}
})();
