// 6.34 — личный автомат (без правок загрузчика: предмет добавляется как у отсыпки; клик по автомату в инвентаре берёт его как инструмент). Предмет «Автомат» (инвентарь → Производство: 8 шестерёнок, 15 железных пластин, 3 платы), инструмент в боковой панели и хотбаре, клавиша F — взять/убрать.
// Стреляет из центра экрана (точка, где «стоит» игрок) в сторону курсора: зажми ЛКМ (на телефоне — палец). Дальность 9 клеток, 6 выстрелов в секунду, урон 4 за выстрел (с бронебойными 8).
// Патроны — обычные «Патроны» из инвентаря: 1 патрон = 4 выстрела; если обычные кончились, берутся бронебойные. Пули летят над стенами. Бьёт дронов и ульев (всё, что есть в __mfCombat.targets).
// В сетевой игре гость стреляет локально и шлёт выстрелы хосту (действие «rifle»): урон считает хост, трассеры видят все.
(function(){
'use strict';
try{
const mf=window.__mf,C=window.__mfCombat;
if(!mf||!C||typeof step!=='function'||typeof draw!=='function'||typeof placeAt!=='function'||typeof setTool!=='function'){
  console.warn('6.34: нет __mfCombat — автомат выключен');return;
}
const ID='rifle',RANGE=9,SHOTS=4,PER_SEC=6,DMG={n:4,a:8};
const $=id=>document.getElementById(id);
const N=window.__mfNet;
const guest=()=>{try{return !!(N&&N.role&&N.role()==='guest');}catch(e){return false;}};
const live=()=>{try{return !!(N&&N.live&&N.live());}catch(e){return false;}};
const toast=m=>{try{mf.toast(m);}catch(e){}};

names[ID]='Автомат';buildingNames[ID]='Автомат';
stats[ID]='Личное оружие: зажми ЛКМ, стреляет из центра экрана к курсору на 9 клеток. Тратит обычные патроны (1 патрон = 4 выстрела). Клавиша F — взять или убрать.';
if(mf.ITEMS.indexOf(ID)<0)mf.ITEMS.push(ID);
mf.CAT[ID]='build';
const SVG='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h21l3 -2h2v6h-2l-3 -1H15l-2 7H9l1.5 -7H3z" fill="#4a5560" stroke="#12181d" stroke-width="1.6"/><rect x="14" y="15" width="6" height="7" rx="1" fill="#d1a63c" stroke="#5a4510" stroke-width="1.2"/><path d="M5 16.5h14" stroke="#9aa8b6" stroke-width="1.2"/><circle cx="28" cy="16" r="1.2" fill="#ffe27a"/></svg>';
ICONS[ID]=SVG;mf.SV[ID]=SVG;
if(!mf.RB[ID]){const r={id:ID,out:ID,n:1,in:{gear:8,ironPlate:15,circuit:3},t:3,cat:'prod'};mf.R.push(r);mf.RB[ID]=r;}
const side=$('sidebar');
if(side&&!side.querySelector('[data-tool="'+ID+'"]')){
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=ID;
  b.innerHTML=SVG+'<span class="tip">Автомат (F): зажми ЛКМ, стреляет к курсору, тратит патроны</span>';
  b.onclick=()=>setTool(ID);
  side.appendChild(b);
}
try{if(Array.isArray(FREE_TOOLS)&&FREE_TOOLS.indexOf(ID)<0)FREE_TOOLS.push(ID);}catch(e){}
try{updateLocks();}catch(e){}
const box=$('controls');
if(box&&!box.querySelector('[data-tool="'+ID+'"]')){
  const b=document.createElement('button');
  b.dataset.tool=ID;b.textContent='🔫 Автомат';
  b.onclick=()=>setTool(tool===ID?null:ID);
  box.appendChild(b);
}

const _st=setTool;
setTool=function(t){
  if(t===ID&&!((mf.inv()[ID]||0)>0)){toast('Нет автомата: скрафти в инвентаре (Производство): 8 шестерёнок, 15 железа, 3 платы');return;}
  if(t!==ID)firing=false;
  return _st.apply(this,arguments);
};
const _pa=placeAt;
placeAt=function(x,y,fd){if(tool===ID)return;return _pa.apply(this,arguments);};
const _tob=toolOfBuilding;
toolOfBuilding=function(b){return _tob.apply(this,arguments);};

let firing=false,cool=0,rounds=0,rtype='n',mx=0,my=0,lastFlash=-99,age=0,noAmmoT=0;
const sparks=[];
function viewCenter(){return{x:(camX+canvas.width/zoom/2)/S,y:(camY+canvas.height/zoom/2)/S};}
function cursorWorld(){
  const r=canvas.getBoundingClientRect(),px=(mx-r.left)*canvas.width/(r.width||1),py=(my-r.top)*canvas.height/(r.height||1);
  return{x:(camX+px/zoom)/S,y:(camY+py/zoom)/S};
}
function applyShot(ox,oy,tx,ty,dmg){
  const dx=tx-ox,dy=ty-oy,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
  let best=null,bt=RANGE;
  for(const t of C.targets){
    if(!(t.hp>0)||!Number.isFinite(t.x)||!Number.isFinite(t.y))continue;
    const rad=t.kind==='hive'?1.15:(t.kind==='drone'?.55:.6);
    const vx=t.x-ox,vy=t.y-oy,proj=vx*ux+vy*uy;
    if(proj<0||proj>RANGE)continue;
    if(Math.abs(vx*uy-vy*ux)<=rad&&proj<bt){bt=proj;best=t;}
  }
  const len=best?bt:RANGE,ex=ox+ux*len,ey=oy+uy*len;
  if(best)best.hp-=dmg;
  C.tracers.push({x0:ox+ux*.6,y0:oy+uy*.6,x1:ex,y1:ey,t:tick,c:dmg>=DMG.a?'#8fb0ff':'#fff2a0'});
  if(best)sparks.push({x:ex,y:ey,t:age});
}
function fire(){
  if(rounds<=0){
    const I=mf.inv();
    if((I.ammo||0)>0){mf.spend('ammo',1);rounds=SHOTS;rtype='n';}
    else if((I.apAmmo||0)>0){mf.spend('apAmmo',1);rounds=SHOTS;rtype='a';}
    else{if(age-noAmmoT>45){toast('Нет патронов для автомата');noAmmoT=age;}firing=false;return;}
    try{mf.render(true);}catch(e){}
  }
  rounds--;
  const o=viewCenter(),c=cursorWorld(),sp=(Math.random()-.5)*.07;
  const a=Math.atan2(c.y-o.y,c.x-o.x)+sp,tx=o.x+Math.cos(a)*10,ty=o.y+Math.sin(a)*10,dmg=DMG[rtype];
  lastFlash=age;
  if(guest()){
    C.tracers.push({x0:o.x+Math.cos(a)*.6,y0:o.y+Math.sin(a)*.6,x1:o.x+Math.cos(a)*RANGE,y1:o.y+Math.sin(a)*RANGE,t:tick,c:rtype==='a'?'#8fb0ff':'#fff2a0'});
    try{if(live()&&N.act)N.act('rifle',{ox:+o.x.toFixed(2),oy:+o.y.toFixed(2),tx:+tx.toFixed(2),ty:+ty.toFixed(2),a:rtype==='a'?1:0});}catch(e){}
  }else{
    applyShot(o.x,o.y,tx,ty,dmg);
    try{if(live()&&N.act)N.act('rifle',{ox:+o.x.toFixed(2),oy:+o.y.toFixed(2),tx:+tx.toFixed(2),ty:+ty.toFixed(2),a:rtype==='a'?1:0,v:1});}catch(e){}
  }
}
if(N&&typeof N.on==='function'){
  N.on('rifle',(from,d)=>{
    if(!d||![d.ox,d.oy,d.tx,d.ty].every(Number.isFinite))return;
    const ox=d.ox,oy=d.oy,dmg=d.a?DMG.a:DMG.n;
    if(guest()){
      const dx=d.tx-ox,dy=d.ty-oy,L=Math.hypot(dx,dy)||1;
      C.tracers.push({x0:ox+dx/L*.6,y0:oy+dy/L*.6,x1:ox+dx/L*RANGE,y1:oy+dy/L*RANGE,t:tick,c:d.a?'#8fb0ff':'#fff2a0'});
    }else{
      const dx=d.tx-ox,dy=d.ty-oy,L=Math.hypot(dx,dy)||1;
      applyShot(ox,oy,ox+dx/L*10,oy+dy/L*10,dmg);
    }
  });
}
const _step=step;
step=function(){
  const r=_step.apply(this,arguments);
  age++;
  try{if(mf.held&&mf.held()===ID){mf.setHeldRaw(null);try{updateHeld();}catch(e){}setTool(ID);}}catch(e){}
  if(cool>0)cool--;
  if(tool===ID&&firing&&cool<=0){fire();cool=Math.max(1,Math.round(TPS/PER_SEC));}
  while(sparks.length&&age-sparks[0].t>8)sparks.shift();
  return r;
};

// ввод: мышь и палец
window.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY;},true);
try{canvas.addEventListener('mousedown',e=>{mx=e.clientX;my=e.clientY;if(tool===ID&&e.button===0)firing=true;},true);
window.addEventListener('mouseup',e=>{if(e.button===0)firing=false;},true);
canvas.addEventListener('touchstart',e=>{const t=e.touches[0];if(t){mx=t.clientX;my=t.clientY;}if(tool===ID)firing=true;},{capture:true,passive:true});
canvas.addEventListener('touchmove',e=>{const t=e.touches[0];if(t){mx=t.clientX;my=t.clientY;}},{capture:true,passive:true});
window.addEventListener('touchend',()=>{firing=false;},true);
window.addEventListener('blur',()=>{firing=false;});}catch(e){console.warn('6.34 ввод',e);}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.code!=='KeyF')return;
  const tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  setTool(tool===ID?null:ID);
});

// прицел и HUD
if(typeof drawGhost==='function'){
  const _dg=drawGhost;
  drawGhost=function(){
    if(tool!==ID)return _dg.apply(this,arguments);
    try{
      const cw=canvas.width,ch=canvas.height,cx=cw/2,cy=ch/2,r=canvas.getBoundingClientRect();
      const px=(mx-r.left)*cw/(r.width||1),py=(my-r.top)*ch/(r.height||1);
      const ang=Math.atan2(py-cy,px-cx),sz=S*zoom;
      ctx.save();
      ctx.strokeStyle='rgba(255,226,122,.35)';ctx.lineWidth=1.5;ctx.setLineDash([8,6]);
      ctx.beginPath();ctx.arc(cx,cy,RANGE*sz,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle='#2b343b';ctx.strokeStyle='#0d1114';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(cx,cy,sz*.3,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.translate(cx,cy);ctx.rotate(ang);
      ctx.fillStyle='#aab4bd';ctx.fillRect(sz*.1,-sz*.07,sz*.6,sz*.14);ctx.strokeRect(sz*.1,-sz*.07,sz*.6,sz*.14);
      ctx.fillStyle='#6a747e';ctx.fillRect(sz*.05,-sz*.1,sz*.22,sz*.2);
      if(age-lastFlash<3){ctx.fillStyle='rgba(255,226,122,.9)';ctx.beginPath();ctx.moveTo(sz*.7,0);ctx.lineTo(sz*1.0,-sz*.12);ctx.lineTo(sz*.95,0);ctx.lineTo(sz*1.0,sz*.12);ctx.closePath();ctx.fill();}
      ctx.restore();
      ctx.save();
      ctx.strokeStyle='#ffe27a';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(px,py,9,0,Math.PI*2);ctx.moveTo(px-14,py);ctx.lineTo(px-4,py);ctx.moveTo(px+4,py);ctx.lineTo(px+14,py);ctx.moveTo(px,py-14);ctx.lineTo(px,py-4);ctx.moveTo(px,py+4);ctx.lineTo(px,py+14);ctx.stroke();
      const I=mf.inv(),total=(I.ammo||0)*SHOTS+(I.apAmmo||0)*SHOTS+rounds;
      ctx.font='bold 13px Arial';ctx.textAlign='left';ctx.textBaseline='top';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.75)';
      const t='🔫 '+total+(rounds>0?' ('+(rtype==='a'?'бронеб.':'обыч.')+')':'');
      ctx.strokeText(t,px+16,py+10);ctx.fillStyle=total>0?'#fff2a0':'#ff6b6b';ctx.fillText(t,px+16,py+10);
      ctx.restore();
      for(const s of sparks){
        const k=(age-s.t)/8;if(k>1)continue;
        const sx=(s.x*S-camX)*zoom,sy=(s.y*S-camY)*zoom;
        ctx.save();ctx.globalAlpha=1-k;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(sx,sy,4+k*10,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
    }catch(e){}
  };
}
window.__mfRifle={applyShot,get firing(){return firing;},RANGE};
}catch(e){console.warn('6.34: автомат не запустился',e);}
})();
