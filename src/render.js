// Мини-Factorio — render
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function rr(x,y,w,h,r,fill,stroke,lw){
  ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
  ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);
  ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
  if(fill){ctx.fillStyle=fill;ctx.fill();}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lw||2;ctx.stroke();}
}
function vgrad(y0,y1,c0,c1){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,c0);g.addColorStop(1,c1);return g;}
function gearPath(r,teeth){
  ctx.beginPath();
  for(let i=0;i<teeth*2;i++){
    const a=i*Math.PI/teeth,rad=(i%2===0)?r:r*0.78;
    const a2=a+Math.PI/teeth*0.5;
    ctx.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
    ctx.lineTo(Math.cos(a2)*rad,Math.sin(a2)*rad);
  }
  ctx.closePath();
}
function drawGear(cx,cy,r,ang,fill,edge){
  ctx.save();ctx.translate(cx,cy);ctx.rotate(ang);
  gearPath(r,8);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1.5;ctx.stroke();
  ctx.beginPath();ctx.arc(0,0,r*0.35,0,Math.PI*2);ctx.fillStyle='#1c2832';ctx.fill();
  ctx.restore();
}
function withBuilding(b,ghost,fn){
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
  ctx.save();ctx.globalAlpha=ghost?.55:1;
  ctx.translate(px,py);ctx.scale(zoom,zoom);
  const w=b.w*S,h=b.h*S;
  rr(9,12,w-4,h-4,12,'rgba(70,42,8,.30)');
  fn(w,h);
  ctx.restore();
}
function recipeOutputColor(b){
  const r=recipeOf(b);
  if(!r)return null;
  return itemColors[Object.keys(r.output)[0]];
}
function recipeBadge(b,cx,cy){
  const col=recipeOutputColor(b);
  if(col){
    ctx.beginPath();ctx.arc(cx,cy,8,0,Math.PI*2);ctx.fillStyle='#111a22';ctx.fill();
    ctx.beginPath();ctx.arc(cx,cy,5.5,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();
  }else{
    ctx.fillStyle='#ffd166';ctx.font='bold 14px Arial';ctx.textAlign='center';ctx.fillText('?',cx,cy+5);
  }
}

const hsh=(x,y,k)=>{const n=Math.sin(x*127.1+y*311.7+k*74.7)*43758.5453;return n-Math.floor(n);};
function rock(px,py,r,base,light,seed){
  ctx.beginPath();
  for(let i=0;i<6;i++){const a=i*Math.PI/3+seed,rad=r*(0.75+0.35*hsh(seed,i,3));ctx.lineTo(px+Math.cos(a)*rad,py+Math.sin(a)*rad);}
  ctx.closePath();ctx.fillStyle=base;ctx.fill();
  ctx.beginPath();ctx.arc(px-r*.25,py-r*.3,r*.35,0,Math.PI*2);ctx.fillStyle=light;ctx.fill();
}
function drawItemIcon(item,cx,cy,r){
  ctx.save();ctx.lineJoin='round';ctx.lineWidth=Math.max(1,r*.18);
  if(item==='ironOre')rock(cx,cy,r,'#7d8a99','#c9d3de',1.3);
  else if(item==='copperOre')rock(cx,cy,r,'#c8733f','#f0b27a',2.1);
  else if(item==='coal')rock(cx,cy,r,'#232526','#5d6266',3.7);
  else if(item==='ironPlate'||item==='copperPlate'){
    const c=item==='ironPlate'?['#cfd8e1','#7f8b97']:['#e3955c','#9a5a2c'];
    ctx.fillStyle=c[0];ctx.strokeStyle=c[1];ctx.beginPath();ctx.rect(cx-r,cy-r*.65,r*2,r*1.3);ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.45)';ctx.fillRect(cx-r*.8,cy-r*.5,r*1.2,r*.25);
  }
  else if(item==='gear')drawGear(cx,cy,r*1.05,0,'#d9b04a','#5a4510');
  else if(item==='wire'){
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle='#d9894a';ctx.fill();ctx.strokeStyle='#7a4310';ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,r*.45,0,Math.PI*2);ctx.fillStyle='#3b2412';ctx.fill();
    ctx.strokeStyle='#f0b27a';ctx.beginPath();ctx.arc(cx,cy,r*.75,0.3,2.2);ctx.stroke();
  }
  else if(item==='circuit'){
    ctx.fillStyle='#3fae5a';ctx.strokeStyle='#1e5a2e';ctx.beginPath();ctx.rect(cx-r,cy-r,r*2,r*2);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#c8f0cf';ctx.lineWidth=Math.max(1,r*.14);
    ctx.beginPath();ctx.moveTo(cx-r*.7,cy-r*.3);ctx.lineTo(cx,cy-r*.3);ctx.lineTo(cx,cy+r*.5);ctx.lineTo(cx+r*.7,cy+r*.5);ctx.stroke();
    ctx.fillStyle='#1d3a24';ctx.fillRect(cx-r*.3,cy-r*.1,r*.6,r*.5);
  }
  else if(item==='redScience'){
    ctx.fillStyle='#e0434d';ctx.strokeStyle='#5a0f14';
    ctx.beginPath();ctx.moveTo(cx-r*.3,cy-r);ctx.lineTo(cx+r*.3,cy-r);ctx.lineTo(cx+r*.3,cy-r*.3);ctx.lineTo(cx+r,cy+r*.8);ctx.lineTo(cx-r,cy+r*.8);ctx.lineTo(cx-r*.3,cy-r*.3);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(cx-r*.15,cy-r*.9,r*.12,r*.6);
  }
  else if(item==='greenScience'){
    ctx.fillStyle='#4cc45a';ctx.strokeStyle='#14501c';
    ctx.beginPath();ctx.moveTo(cx-r*.3,cy-r);ctx.lineTo(cx+r*.3,cy-r);ctx.lineTo(cx+r*.3,cy-r*.3);ctx.lineTo(cx+r,cy+r*.8);ctx.lineTo(cx-r,cy+r*.8);ctx.lineTo(cx-r*.3,cy-r*.3);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='rgba(255,255,255,.5)';ctx.fillRect(cx-r*.15,cy-r*.9,r*.12,r*.6);
  }
  else if(item==='beltPart'){
    ctx.fillStyle='#d6a62a';ctx.strokeStyle='#5a4208';ctx.beginPath();ctx.rect(cx-r,cy-r*.55,r*2,r*1.1);ctx.fill();ctx.stroke();
    ctx.fillStyle='#2b2f33';ctx.fillRect(cx-r*.7,cy-r*.2,r*1.4,r*.4);
  }
  else if(item==='inserterPart'){
    ctx.strokeStyle='#c8742a';ctx.lineWidth=Math.max(1.5,r*.35);ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(cx-r*.8,cy+r*.7);ctx.lineTo(cx,cy-r*.2);ctx.lineTo(cx+r*.8,cy-r*.7);ctx.stroke();
    ctx.fillStyle='#f2c01e';ctx.beginPath();ctx.arc(cx+r*.8,cy-r*.7,r*.28,0,Math.PI*2);ctx.fill();
  }
  else{ctx.fillStyle=itemColors[item]||'#fff';ctx.beginPath();ctx.arc(cx,cy,r*.8,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
function drawIO(w,h,col){
  col=col||'#f2c01e';
  rr(w/2-10,0,20,5,2,col,'#7a5a08',1);rr(w/2-10,h-5,20,5,2,col,'#7a5a08',1);
  rr(0,h/2-10,5,20,2,col,'#7a5a08',1);rr(w-5,h/2-10,5,20,2,col,'#7a5a08',1);
}
function rivets(w,h,col){
  [[9,9],[w-9,9],[9,h-9],[w-9,h-9]].forEach(([x,y])=>{ctx.beginPath();ctx.arc(x,y,2.6,0,Math.PI*2);ctx.fillStyle=col||'#9fb0be';ctx.fill();ctx.strokeStyle='#0d141a';ctx.lineWidth=1;ctx.stroke();});
}
function recipePlate(b,cx,cy,rad){
  ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.fillStyle='#101a22';ctx.fill();ctx.strokeStyle='#6f8aa0';ctx.lineWidth=2;ctx.stroke();
  const r=recipeOf(b);
  if(r)drawItemIcon(Object.keys(r.output)[0],cx,cy,rad*.62);
  else{ctx.fillStyle='#ffd166';ctx.font='bold 22px Arial';ctx.textAlign='center';ctx.fillText('?',cx,cy+8);}
}
function drawFurnaceG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const working=b.recipe&&b.timer>0;
    rr(2,6,w-4,h-8,9,vgrad(0,h,'#6a5446','#3d2f27'),'#1d1510',3);
    ctx.strokeStyle='rgba(20,10,5,.4)';ctx.lineWidth=1.5;
    for(let r=0;r<4;r++){const yy=14+r*11;ctx.beginPath();ctx.moveTo(5,yy);ctx.lineTo(w-5,yy);ctx.stroke();
      for(let xx=(r%2?12:20);xx<w-5;xx+=16){ctx.beginPath();ctx.moveTo(xx,yy);ctx.lineTo(xx,yy+11);ctx.stroke();}}
    rr(2,6,w-4,8,6,'rgba(255,255,255,.12)');
    rr(w-22,0,15,15,3,vgrad(0,15,'#5a4d42','#2f2620'),'#1a1410',2);
    const ox=w/2-15,oy=h-32;
    rr(ox,oy,30,22,11,'#120b07','#2c2118',3);
    if(working){
      const fl=11+Math.sin(tick*.3)*2.5;
      const g=ctx.createRadialGradient(w/2,oy+15,1,w/2,oy+15,fl+6);
      g.addColorStop(0,'rgba(255,235,130,.95)');g.addColorStop(.5,'rgba(255,120,25,.85)');g.addColorStop(1,'rgba(150,30,0,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(w/2,oy+15,fl+6,0,Math.PI*2);ctx.fill();
      for(let i=0;i<3;i++){const rise=(tick*.6+i*9)%26;ctx.fillStyle=`rgba(210,210,210,${Math.max(0,.4-rise/70)})`;ctx.beginPath();ctx.arc(w-14+Math.sin(tick*.1+i)*3,-rise,3+rise/12,0,Math.PI*2);ctx.fill();}
    }else{ctx.fillStyle=(b.fuel>0||b.coal>0)?'rgba(200,70,10,.55)':'rgba(120,40,10,.25)';ctx.beginPath();ctx.arc(w/2,oy+15,6,0,Math.PI*2);ctx.fill();}
    recipePlate(b,18,26,13);
  });
}
function drawEFurnaceG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const working=b.recipe&&b.timer>0;
    rr(3,3,w-6,h-6,9,vgrad(0,h,'#4b5a68','#27323c'),'#0f1720',3);
    rr(10,10,w-20,h-20,6,'#1b2630','#6f8aa0',2);
    const glow=working?(.55+.45*Math.sin(tick*.2)):0;
    for(let i=0;i<4;i++){const yy=20+i*10;
      ctx.strokeStyle=working?`rgba(255,${120+Math.floor(glow*80)},30,${.7+glow*.3})`:'#5a3a2a';ctx.lineWidth=3;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(18,yy);for(let x=18;x<=w-18;x+=8)ctx.lineTo(x+4,yy+(((x-18)/8)%2===0?-3:3));ctx.stroke();ctx.lineCap='butt';}
    if(working){const g=ctx.createRadialGradient(w/2,h/2,2,w/2,h/2,40);g.addColorStop(0,`rgba(255,160,50,${.3+glow*.2})`);g.addColorStop(1,'rgba(255,100,20,0)');ctx.fillStyle=g;ctx.fillRect(10,10,w-20,h-20);}
    rivets(w,h);drawIO(w,h);
    recipePlate(b,w/2,h/2,17);
    const lamp=!b.recipe?'#e0463c':(working?'#52e07a':'#ffc247');
    ctx.beginPath();ctx.arc(w-16,h-16,4.5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-16,h-16,3,0,Math.PI*2);ctx.fillStyle=lamp;ctx.fill();
  });
}
function drawAssemblerG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const working=b.recipe&&b.timer>0;
    rr(3,3,w-6,h-6,9,vgrad(0,h,'#3a5068','#1d2d3c'),'#0b1219',3);
    rr(10,10,w-20,h-20,6,'#1b2b3a','#4f6b82',2);
    rr(3,3,w-6,10,8,'rgba(255,255,255,.10)');
    if(working){ctx.strokeStyle=`rgba(126,231,135,${.45+.3*Math.sin(tick*.2)})`;ctx.lineWidth=3;ctx.strokeRect(13,13,w-26,h-26);}
    rivets(w,h);drawIO(w,h);
    recipePlate(b,w/2,h/2,19);
    const lamp=!b.recipe?'#e0463c':(working?'#52e07a':'#ffc247');
    ctx.beginPath();ctx.arc(w-16,h-16,4.5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-16,h-16,3,0,Math.PI*2);ctx.fillStyle=lamp;ctx.fill();
  });
}
function drawLabG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const active=b.working;
    rr(6,9,w-8,h-9,11,'rgba(0,0,0,.35)');
    rr(3,4,w-6,h-9,11,vgrad(0,h,'#5f7f6c','#25423a'),'#0f1d18',3);
    rr(3,4,w-6,12,8,'rgba(255,255,255,.14)');
    rr(14,18,w-28,h-42,9,'#0f1d18','#7ee787',2);
    ctx.strokeStyle='#bfe9d0';ctx.lineWidth=2.5;ctx.lineJoin='round';
    ctx.beginPath();ctx.moveTo(40,30);ctx.lineTo(56,30);ctx.moveTo(43,30);ctx.lineTo(43,44);ctx.lineTo(34,64);ctx.lineTo(62,64);ctx.lineTo(53,44);ctx.lineTo(53,30);ctx.stroke();
    ctx.fillStyle=active?'#7ee787':'#3e6a52';ctx.beginPath();ctx.moveTo(38,56);ctx.lineTo(58,56);ctx.lineTo(62,64);ctx.lineTo(34,64);ctx.closePath();ctx.fill();
    if(active){for(let i=0;i<3;i++){const r=(tick*.6+i*9)%24;ctx.fillStyle=`rgba(126,231,135,${Math.max(0,.7-r/30)})`;ctx.beginPath();ctx.arc(44+i*5+Math.sin(tick*.1+i)*2,54-r,2,0,Math.PI*2);ctx.fill();}}
    const lamp=!currentTech?'#e0463c':(active?'#52e07a':'#ffc247');
    ctx.beginPath();ctx.arc(w-18,h-14,5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-18,h-14,3.5,0,Math.PI*2);ctx.fillStyle=lamp;ctx.fill();
  });
}
function drawMinerG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const cx=w/2,cy=h/2,R=Math.min(w,h)/2-3;
    const run=!b.noPower&&(b.timer>0||ghost);
    const g=ctx.createRadialGradient(cx-R*.35,cy-R*.4,R*.1,cx,cy,R);
    g.addColorStop(0,'#8a9099');g.addColorStop(.55,'#454b52');g.addColorStop(1,'#1c2024');
    ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();
    ctx.strokeStyle='#0e1114';ctx.lineWidth=3;ctx.stroke();
    ctx.strokeStyle='rgba(215,225,235,.35)';ctx.lineWidth=1.6;
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*R*.4,cy+Math.sin(a)*R*.4);ctx.lineTo(cx+Math.cos(a)*R*.98,cy+Math.sin(a)*R*.98);ctx.stroke();}
    ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+.3,r2=R*.68;ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);}ctx.closePath();ctx.stroke();
    ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3+.3+Math.PI/6,r2=R*.88;ctx.lineTo(cx+Math.cos(a)*r2,cy+Math.sin(a)*r2);}ctx.closePath();ctx.stroke();
    if(run){ctx.save();ctx.translate(cx,cy);ctx.rotate(tick*.08);ctx.strokeStyle='rgba(240,176,48,.85)';ctx.lineWidth=3;ctx.setLineDash([10,9]);ctx.beginPath();ctx.arc(0,0,R*.52,0,Math.PI*2);ctx.stroke();ctx.restore();}
    ctx.beginPath();ctx.arc(cx,cy,R*.36,0,Math.PI*2);ctx.fillStyle='#12171b';ctx.fill();ctx.strokeStyle=b.electric?'#7fd4ff':'#d98c1f';ctx.lineWidth=2.5;ctx.stroke();
    drawItemIcon(b.resource,cx,cy,R*.24);
    if(b.electric){ctx.fillStyle='#ffd166';ctx.strokeStyle='#7a5a08';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w-12,6);ctx.lineTo(w-22,20);ctx.lineTo(w-16,20);ctx.lineTo(w-20,34);ctx.lineTo(w-8,16);ctx.lineTo(w-15,16);ctx.closePath();ctx.fill();ctx.stroke();}
  });
}
function drawBoilerG(b,ghost){
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom;
  const horizontal=b.w>=b.h;
  ctx.save();ctx.globalAlpha=ghost?.55:1;
  if(horizontal){ctx.translate(px,py);ctx.scale(zoom,zoom);}
  else{ctx.translate(px+b.w*S*zoom,py);ctx.rotate(Math.PI/2);ctx.scale(zoom,zoom);}
  const L=Math.max(b.w,b.h)*S,T=Math.min(b.w,b.h)*S;
  const burning=b.burn>0;
  rr(5,8,L-6,T-8,10,'rgba(0,0,0,.35)');
  rr(3,5,L-6,T-10,12,vgrad(0,T,'#7b8590','#3c444d'),'#161b20',3);
  rr(3,5,L-6,9,8,'rgba(255,255,255,.16)');
  ctx.strokeStyle='rgba(0,0,0,.28)';ctx.lineWidth=2;
  for(let x=44;x<L-16;x+=18){ctx.beginPath();ctx.moveTo(x,9);ctx.lineTo(x,T-9);ctx.stroke();}
  rr(3,5,38,T-10,12,vgrad(0,T,'#5f2d18','#3a190b'),'#1d0d06',3);
  rr(9,T/2-12,26,24,8,'#150b06','#2c1a10',2);
  if(burning){
    const g=ctx.createRadialGradient(22,T/2,1,22,T/2,18);
    g.addColorStop(0,'rgba(255,230,120,.95)');g.addColorStop(.6,'rgba(255,110,20,.8)');g.addColorStop(1,'rgba(160,30,0,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(22,T/2+Math.sin(tick*.3)*1.5,16,0,Math.PI*2);ctx.fill();
  }
  rr(14,0,12,8,2,'#2a2e33','#14171a',1.5);
  rr(L-10,T/2-8,10,16,3,'#5d6a75','#1c2328',2);
  rr(L/2-8,T-8,16,8,3,'#2a5f86','#12354f',2);
  for(let i=0;i<Math.min(b.coal,5);i++){
    ctx.beginPath();ctx.arc(48+i*8,T-14,2.8,0,Math.PI*2);ctx.fillStyle='#111';ctx.fill();
  }
  ctx.restore();
}
function drawTurbineG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    const active=(tick-b.run)<TPS+10;
    rr(6,9,w-8,h-9,12,'rgba(0,0,0,.35)');
    rr(3,4,w-6,h-9,12,vgrad(0,h,'#5a8798','#2b4854'),'#10202a',3);
    rr(3,4,w-6,10,8,'rgba(255,255,255,.14)');
    rr(0,h/2-8,7,16,2,'#4c5c66','#14202a',1.5);
    rr(w-7,h/2-8,7,16,2,'#4c5c66','#14202a',1.5);
    const cx=w/2,cy=h/2-1;
    ctx.beginPath();ctx.arc(cx,cy,32,0,Math.PI*2);ctx.fillStyle='#10181e';ctx.fill();
    ctx.strokeStyle='#9bbccc';ctx.lineWidth=3;ctx.stroke();
    ctx.save();ctx.translate(cx,cy);ctx.rotate(active?tick*.18:0);
    ctx.strokeStyle='#d6e4ec';ctx.lineWidth=4;
    for(let i=0;i<6;i++){ctx.save();ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(26,0);ctx.stroke();ctx.restore();}
    ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.strokeStyle='#8fb1c2';ctx.lineWidth=3;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.fillStyle='#e7c14b';ctx.fill();ctx.strokeStyle='#6a5316';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();
    if(active){
      for(let i=0;i<3;i++){
        const rise=(tick*.7+i*10)%28;
        ctx.fillStyle=`rgba(235,240,245,${Math.max(0,.35-rise/80)})`;
        ctx.beginPath();ctx.arc(w-14+Math.sin(tick*.1+i)*3,8-rise,3+rise/10,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.beginPath();ctx.arc(w-16,h-14,5,0,Math.PI*2);ctx.fillStyle='#10171d';ctx.fill();
    ctx.beginPath();ctx.arc(w-16,h-14,3.5,0,Math.PI*2);ctx.fillStyle=active?'#52e07a':'#6a7680';ctx.fill();
  });
}
function drawPumpG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    rr(5,8,w-6,h-8,6,'rgba(0,0,0,.35)');
    rr(3,4,w-6,h-8,7,vgrad(0,h,'#3d86b3','#1c4a69'),'#0e2a3d',2.5);
    ctx.save();ctx.translate(w/2,h/2-1);ctx.rotate(tick*.15);
    ctx.strokeStyle='#cfeaf7';ctx.lineWidth=2.5;
    for(let i=0;i<3;i++){ctx.rotate(Math.PI*2/3);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(8,0);ctx.stroke();}
    ctx.restore();
    ctx.beginPath();ctx.arc(w/2,h/2-1,2.5,0,Math.PI*2);ctx.fillStyle='#e8f6ff';ctx.fill();
  });
}
function drawStorageG(b,ghost){
  withBuilding(b,ghost,(w,h)=>{
    rr(5,10,w-6,h-10,4,'rgba(0,0,0,.35)');
    rr(3,6,w-6,h-9,4,vgrad(0,h,'#b88442','#7a5324'),'#3e2810',2.5);
    ctx.strokeStyle='rgba(50,30,10,.55)';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(4,14);ctx.lineTo(w-4,14);ctx.stroke();
    ctx.fillStyle='#cfd5da';ctx.fillRect(w/2-3,12,6,6);
    ctx.strokeStyle='#4a4f54';ctx.lineWidth=1;ctx.strokeRect(w/2-3,12,6,6);
    const total=Object.values(b.stored).reduce((a,v)=>a+v,0);
    if(total){ctx.fillStyle='#fff';ctx.font='bold 9px Arial';ctx.textAlign='center';ctx.fillText(total>999?'999+':total,w/2,h-6);}
  });
}
function drawBelt(b,ghost=false){
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2;
  ctx.globalAlpha=ghost?.55:1;
  ctx.fillStyle='rgba(70,42,8,.28)';ctx.fillRect(px+3*zoom,py+5*zoom,sz-2*zoom,sz-2*zoom);
  ctx.save();
  ctx.beginPath();ctx.rect(px,py,sz,sz);ctx.clip();
  ctx.fillStyle='#1b1f22';ctx.fillRect(px,py,sz,sz);
  ctx.translate(cx,cy);ctx.rotate(b.dir*Math.PI/2);ctx.scale(zoom,zoom);
  const off=(tick*BELT_STEP*beltMult*S)%16;
  const g=ctx.createLinearGradient(0,-13,0,13);
  g.addColorStop(0,'#2e3338');g.addColorStop(.5,'#4a5157');g.addColorStop(1,'#2e3338');
  ctx.fillStyle=g;ctx.fillRect(-16,-13,32,26);
  for(let k=-2;k<=2;k++){
    const u=off+k*16-8;
    ctx.fillStyle='rgba(0,0,0,.30)';ctx.fillRect(u-1.5,-13,3,26);
    ctx.fillStyle='rgba(255,255,255,.09)';ctx.fillRect(u+1.5,-13,2,26);
  }
  ctx.fillStyle='#6d747b';ctx.fillRect(-16,-16,32,3);ctx.fillRect(-16,13,32,3);
  ctx.fillStyle='#9aa3ab';ctx.fillRect(-16,-16,32,1);ctx.fillRect(-16,13,32,1);
  ctx.fillStyle='#14181b';ctx.fillRect(-16,-13,32,1.5);ctx.fillRect(-16,11.5,32,1.5);
  ctx.strokeStyle='#f2c01e';ctx.lineWidth=2.6;ctx.lineJoin='miter';ctx.lineCap='butt';
  for(let k=-1;k<=2;k++){
    const u=off+k*16;
    ctx.globalAlpha=(ghost?.55:1)*0.95;
    ctx.beginPath();ctx.moveTo(u-4,-7);ctx.lineTo(u+3,0);ctx.lineTo(u-4,7);ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth=1;ctx.globalAlpha=1;
}
function drawUBelt(b,ghost=false){
  const cx=(b.x*S-camX)*zoom+S*zoom/2,cy=(b.y*S-camY)*zoom+S*zoom/2;
  const isIn=b.role==='in';
  ctx.save();ctx.globalAlpha=ghost?.6:1;
  ctx.translate(cx,cy);ctx.rotate(b.dir*Math.PI/2);ctx.scale(zoom,zoom);
  ctx.fillStyle='#202529';ctx.fillRect(-14,-14,28,28);
  ctx.fillStyle='#343d44';ctx.fillRect(-12,-12,24,24);
  ctx.strokeStyle='#ffb347';ctx.lineWidth=2;
  const off=(tick*(32*BELT_STEP*0.5))%14;
  for(const s of [-7,7]){
    for(let k=0;k<2;k++){
      const t=((k*14+off)%28)-14;
      if((isIn&&t<0)||(!isIn&&t>0)){
        ctx.beginPath();ctx.moveTo(t-3,s-3);ctx.lineTo(t+3,s);ctx.lineTo(t-3,s+3);ctx.stroke();
      }
    }
  }
  const hx=isIn?0:-16;
  const g=ctx.createLinearGradient(hx,0,hx+16,0);
  if(isIn){g.addColorStop(0,'#7a838b');g.addColorStop(1,'#3a4249');}
  else{g.addColorStop(0,'#3a4249');g.addColorStop(1,'#7a838b');}
  rr(hx,-15,16,30,4,g,'#14181b',2);
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(hx+2,-13,12,5);
  ctx.fillStyle='#07090b';
  if(isIn){ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(5,-8);ctx.lineTo(5,8);ctx.lineTo(0,11);ctx.closePath();ctx.fill();}
  else{ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(-5,-8);ctx.lineTo(-5,8);ctx.lineTo(0,11);ctx.closePath();ctx.fill();}
  ctx.strokeStyle='#ffb347';ctx.lineWidth=2;
  const ax=isIn?9:-7;
  ctx.beginPath();ctx.moveTo(ax-3,-4);ctx.lineTo(ax+3,0);ctx.lineTo(ax-3,4);ctx.stroke();
  ctx.restore();
}
function drawPipe(b,ghost=false,under=false){
  const px=(b.x*S-camX)*zoom,py=(b.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2;
  ctx.globalAlpha=ghost?.55:1;
  if(under){
    ctx.fillStyle='#182430';ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
    ctx.strokeStyle=b.fluid==='steam'?'#cfd8e3':(b.fluid==='water'?'#7fd4ff':'#4a5a68');
    ctx.setLineDash([4*zoom,3*zoom]);ctx.lineWidth=2.5*zoom;
    ctx.strokeRect(px+9*zoom,py+9*zoom,sz-18*zoom,sz-18*zoom);ctx.setLineDash([]);
  }else{
    ctx.fillStyle='#39434b';ctx.fillRect(px+5*zoom,py+5*zoom,sz-10*zoom,sz-10*zoom);
    ctx.fillStyle=b.fluid==='steam'?'#6a7480':(b.fluid==='water'?'#1d4e6b':'#2c363f');
    ctx.fillRect(px+8*zoom,py+8*zoom,sz-16*zoom,sz-16*zoom);
    ctx.strokeStyle='#79858e';ctx.lineWidth=2.5*zoom;ctx.strokeRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  }
  ctx.lineWidth=1;
  if(b.amount>0){ctx.fillStyle=b.fluid==='steam'?'#e8f1ff':'#8fe3ff';ctx.font=`bold ${9*zoom}px Arial`;ctx.textAlign='center';ctx.fillText(b.amount,cx,cy+3*zoom);}
  ctx.globalAlpha=1;
}
function drawSplitterCell(part,ghost=false){
  const px=(part.x*S-camX)*zoom,py=(part.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2,d=dirs[part.dir];
  ctx.globalAlpha=ghost?.55:1;
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(px+3*zoom,py+sz-4*zoom,sz-6*zoom,4*zoom);
  ctx.fillStyle='#6b4a1f';ctx.fillRect(px+2*zoom,py+2*zoom,sz-4*zoom,sz-4*zoom);
  ctx.strokeStyle='#ffb347';ctx.lineWidth=3*zoom;ctx.strokeRect(px+2*zoom,py+2*zoom,sz-4*zoom,sz-4*zoom);
  ctx.fillStyle='rgba(255,255,255,.12)';ctx.fillRect(px+2*zoom,py+2*zoom,sz-4*zoom,(sz-4*zoom)*0.22);
  ctx.strokeStyle='#ffd166';ctx.lineWidth=2.5*zoom;
  ctx.beginPath();ctx.moveTo(cx-d[0]*8*zoom,cy-d[1]*8*zoom);ctx.lineTo(cx+d[0]*9*zoom,cy+d[1]*9*zoom);ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx+d[0]*4*zoom-d[1]*5*zoom,cy+d[1]*4*zoom+d[0]*5*zoom);
  ctx.lineTo(cx+d[0]*9*zoom,cy+d[1]*9*zoom);
  ctx.lineTo(cx+d[0]*4*zoom+d[1]*5*zoom,cy+d[1]*4*zoom-d[0]*5*zoom);
  ctx.stroke();
  ctx.lineWidth=1;ctx.globalAlpha=1;
}
function drawInserter(ins,ghost=false){
  const px=(ins.x*S-camX)*zoom,py=(ins.y*S-camY)*zoom,sz=S*zoom,cx=px+sz/2,cy=py+sz/2,d=dirs[ins.dir];
  ctx.globalAlpha=ghost?.55:1;
  ctx.fillStyle='rgba(70,42,8,.3)';ctx.fillRect(px+8*zoom,py+10*zoom,sz-12*zoom,sz-12*zoom);
  ctx.fillStyle=ins.electric?'#2a4a63':'#5a4026';ctx.fillRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  ctx.strokeStyle=ins.electric?'#7fd4ff':'#2c1d0f';ctx.lineWidth=2*zoom;ctx.strokeRect(px+7*zoom,py+7*zoom,sz-14*zoom,sz-14*zoom);
  const reach=(ins.held?13:8)*zoom;
  ctx.strokeStyle=ins.electric?'#9fd8f0':'#c8742a';ctx.lineWidth=4*zoom;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(cx-d[0]*6*zoom,cy-d[1]*6*zoom);ctx.lineTo(cx+d[0]*reach,cy+d[1]*reach);ctx.stroke();
  ctx.strokeStyle='#f2c01e';ctx.lineWidth=2.4*zoom;
  const ex=cx+d[0]*reach,ey=cy+d[1]*reach;
  ctx.beginPath();ctx.moveTo(ex-d[1]*4*zoom,ey+d[0]*4*zoom);ctx.lineTo(ex+d[0]*3*zoom,ey+d[1]*3*zoom);ctx.lineTo(ex+d[1]*4*zoom,ey-d[0]*4*zoom);ctx.stroke();
  ctx.lineCap='butt';
  if(ins.held)drawItemIcon(ins.held,ex+d[0]*4*zoom,ey+d[1]*4*zoom,4*zoom);
  ctx.beginPath();ctx.arc(cx-d[0]*6*zoom,cy-d[1]*6*zoom,3*zoom,0,Math.PI*2);ctx.fillStyle='#ffb347';ctx.fill();ctx.strokeStyle='#4a2a0a';ctx.lineWidth=1*zoom;ctx.stroke();
  if(ghost&&ins.electric){ctx.save();ctx.translate(cx,cy);ctx.rotate(tick*.15);ctx.strokeStyle='#7fd4ff';ctx.lineWidth=2*zoom;ctx.beginPath();ctx.arc(0,0,10*zoom,0,Math.PI*1.5);ctx.stroke();ctx.restore();}
  ctx.lineWidth=1;ctx.globalAlpha=1;
}
function drawGhost(){
  if(mouseX<0||mouseY<0)return;
  const ok=canPlace(tool,mouseX,mouseY);
  const sz=S*zoom;
  if(tool==='belt')drawBelt({x:mouseX,y:mouseY,dir:rot},true);
  else if(tool==='undergroundBelt'){
    const p=findUPartner(mouseX,mouseY,rot);
    drawUBelt({x:mouseX,y:mouseY,dir:rot,role:p?'out':'in',partner:p},true);
    if(p){
      ctx.strokeStyle='rgba(127,212,255,.6)';ctx.lineWidth=2*zoom;ctx.setLineDash([5*zoom,4*zoom]);
      ctx.beginPath();ctx.moveTo((p.x*S-camX)*zoom+sz/2,(p.y*S-camY)*zoom+sz/2);ctx.lineTo((mouseX*S-camX)*zoom+sz/2,(mouseY*S-camY)*zoom+sz/2);ctx.stroke();
      ctx.setLineDash([]);ctx.lineWidth=1;
    }
  }
  else if(tool==='pipe')drawPipe({x:mouseX,y:mouseY,fluid:null,amount:0},true,false);
  else if(tool==='undergroundPipe')drawPipe({x:mouseX,y:mouseY,fluid:null,amount:0},true,true);
  else if(tool==='pole')drawPoleGhost(mouseX,mouseY);
  else if(tool==='inserter')drawInserter({x:mouseX,y:mouseY,dir:rot,held:null,electric:false},true);
  else if(tool==='electricInserter')drawInserter({x:mouseX,y:mouseY,dir:rot,held:null,electric:true},true);
  else if(tool==='splitter'){
    const c2=splitterSecondCell(mouseX,mouseY,rot);
    drawSplitterCell({x:mouseX,y:mouseY,dir:rot},true);
    drawSplitterCell({x:c2.x,y:c2.y,dir:rot},true);
    ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=3*zoom;
    [[mouseX,mouseY],[c2.x,c2.y]].forEach(([gx,gy])=>ctx.strokeRect((gx*S-camX)*zoom+2*zoom,(gy*S-camY)*zoom+2*zoom,sz-4*zoom,sz-4*zoom));
    ctx.lineWidth=1;return;
  }
  else{
    const tl=topLeft(tool,mouseX,mouseY);
    const g={x:tl.x,y:tl.y,w:tl.w,h:tl.h,type:tool,recipe:null,inputs:{},timer:0,buffer:null,coal:0,fuel:0,burn:0,run:-999,stored:{},resource:'ironOre',packs:0,working:false,electric:tool==='electricMiner'};
    if(tool==='miner'||tool==='electricMiner'){const f=footprintInfo(tool,mouseX,mouseY);let best='ironOre';for(const k of oreTypes)if(f.ore[k]>f.ore[best])best=k;g.resource=best;drawMinerG(g,true);}
    if(tool==='furnace')drawFurnaceG(g,true);
    if(tool==='electricFurnace'){g.type='efurnace';drawEFurnaceG(g,true);}
    if(tool==='assembler')drawAssemblerG(g,true);
    if(tool==='boiler')drawBoilerG(g,true);
    if(tool==='turbine')drawTurbineG(g,true);
    if(tool==='pump')drawPumpG(g,true);
    if(tool==='storage')drawStorageG(g,true);
    if(tool==='lab')drawLabG(g,true);
    ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=3*zoom;
    ctx.strokeRect((tl.x*S-camX)*zoom+1.5*zoom,(tl.y*S-camY)*zoom+1.5*zoom,tl.w*sz-3*zoom,tl.h*sz-3*zoom);
    ctx.lineWidth=1;return;
  }
  const px=(mouseX*S-camX)*zoom,py=(mouseY*S-camY)*zoom;
  ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=3*zoom;ctx.strokeRect(px+2*zoom,py+2*zoom,sz-4*zoom,sz-4*zoom);ctx.lineWidth=1;
}
function terrainColor(x,y,type){
  if(type==='water')return '#164d6b';
  if(type==='ironOre')return '#586a7b';
  if(type==='copperOre')return '#7a5433';
  if(type==='coal')return '#20201f';
  const n=(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;
  const v=Math.abs(n),base=[38,54,41],variation=Math.floor(v*16)-8;
  return `rgb(${base[0]+variation},${base[1]+variation},${base[2]+variation})`;
}
function drawTerrain(x,y){
  const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,sz=S*zoom,c=grid[y][x],t=c.type;
  const v=hsh(x,y,0),v2=hsh(x>>2,y>>2,1);
  const sr=Math.round(198+v*10+v2*14),sg=Math.round(158+v*10+v2*12),sb=Math.round(94+v*8+v2*8);
  if(t==='water'){
    ctx.fillStyle=`rgb(${38+Math.round(v*8)},${118+Math.round(v*10)},${132+Math.round(v*10)})`;ctx.fillRect(px,py,sz,sz);
    ctx.strokeStyle='rgba(200,240,245,.28)';ctx.lineWidth=1.5*zoom;
    const wave=Math.sin(tick*0.05+x*0.7+y*0.4)*3*zoom;
    ctx.beginPath();ctx.moveTo(px+4*zoom,py+sz*0.4+wave);ctx.lineTo(px+sz-4*zoom,py+sz*0.4+wave);ctx.stroke();
    ctx.beginPath();ctx.moveTo(px+9*zoom,py+sz*0.7-wave);ctx.lineTo(px+sz-9*zoom,py+sz*0.7-wave);ctx.stroke();
    ctx.lineWidth=1;
    ctx.fillStyle='rgba(222,200,130,.85)';const e=4*zoom;
    if(y>0&&grid[y-1][x].type!=='water')ctx.fillRect(px,py,sz,e);
    if(y<H-1&&grid[y+1][x].type!=='water')ctx.fillRect(px,py+sz-e,sz,e);
    if(x>0&&grid[y][x-1].type!=='water')ctx.fillRect(px,py,e,sz);
    if(x<W-1&&grid[y][x+1].type!=='water')ctx.fillRect(px+sz-e,py,e,sz);
    return;
  }
  ctx.fillStyle=`rgb(${sr},${sg},${sb})`;ctx.fillRect(px,py,sz,sz);
  if(t==='ground'||t==='tree'){
    if(t==='tree'){ctx.fillStyle='rgba(70,100,40,.28)';ctx.fillRect(px,py,sz,sz);}
    ctx.fillStyle='rgba(120,80,30,.22)';
    for(let i=0;i<2;i++){ctx.fillRect(px+hsh(x,y,5+i)*sz*.9,py+hsh(x,y,8+i)*sz*.9,2*zoom,2*zoom);}
    return;
  }
  ctx.fillStyle=t==='coal'?'rgba(40,30,20,.28)':'rgba(90,60,25,.20)';ctx.fillRect(px,py,sz,sz);
  const cfg={ironOre:['#7d8a99','#cdd6e0'],copperOre:['#c8733f','#f2b88a'],coal:['#222426','#60666b']}[t];
  for(let i=0;i<4;i++){
    const rx=px+(0.15+0.7*hsh(x,y,10+i))*sz,ry=py+(0.15+0.7*hsh(x,y,20+i))*sz,rr_=(3.2+hsh(x,y,30+i)*3.2)*zoom;
    rock(rx,ry,rr_,cfg[0],cfg[1],hsh(x,y,40+i)*6);
  }
}

function drawPoles(){
  const sz=S*zoom,T=(wx,wy)=>({x:(wx-camX)*zoom,y:(wy-camY)*zoom});
  const poles=buildings.filter(b=>b.type==='pole');
  if(tool==='pole'){
    ctx.fillStyle='rgba(126,231,135,.08)';ctx.strokeStyle='rgba(126,231,135,.4)';ctx.lineWidth=1.5*zoom;
    poles.forEach(p=>{const q=T((p.x-COVER_R)*S,(p.y-COVER_R)*S),w=(2*COVER_R+1)*sz;ctx.fillRect(q.x,q.y,w,w);ctx.strokeRect(q.x,q.y,w,w);});
  }
  ctx.strokeStyle='rgba(60,36,16,.9)';ctx.lineWidth=1.6*zoom;
  powerLinks.forEach(([a,b])=>{
    const A=T((a.x+.5)*S,(a.y+.5)*S-20),B=T((b.x+.5)*S,(b.y+.5)*S-20);
    ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.quadraticCurveTo((A.x+B.x)/2,(A.y+B.y)/2+Math.hypot(A.x-B.x,A.y-B.y)*.07+5*zoom,B.x,B.y);ctx.stroke();
  });
  poles.forEach(p=>{const c=T((p.x+.5)*S,(p.y+.5)*S+10);drawPoleSprite(c.x,c.y,1);});
  buildings.forEach(b=>{
    const bad=(needsPower(b)&&b.w>1&&!b.powered)||(b.type==='turbine'&&!b.connected);
    if(!bad)return;
    const c=T((b.x+b.w/2)*S,(b.y+b.h/2)*S);
    ctx.globalAlpha=.65+.35*Math.sin(tick*.1);
    ctx.fillStyle='rgba(30,10,10,.8)';ctx.beginPath();ctx.arc(c.x,c.y,11*zoom,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ff5a4a';ctx.beginPath();ctx.moveTo(c.x+2*zoom,c.y-8*zoom);ctx.lineTo(c.x-5*zoom,c.y+1*zoom);ctx.lineTo(c.x-1*zoom,c.y+1*zoom);ctx.lineTo(c.x-3*zoom,c.y+8*zoom);ctx.lineTo(c.x+5*zoom,c.y-2*zoom);ctx.lineTo(c.x+1*zoom,c.y-2*zoom);ctx.closePath();ctx.fill();
    ctx.globalAlpha=1;
  });
  ctx.lineWidth=1;
}

let parts=[];
function drawTree(x,y){
  const sw=Math.sin(tick*.03+x*.9+y*.5)*1.4*zoom;
  const cx=(x*S-camX)*zoom+S*zoom/2+sw*.5,cy=(y*S-camY)*zoom+S*zoom/2-2*zoom;
  const r=S*zoom*(.52+hsh(x,y,60)*.14);
  const pal=[['#245c2a','#37803a','#5fae4e'],['#2a6330','#418f40','#72bf5a'],['#1f5226','#2f7835','#55a346']][Math.floor(hsh(x,y,61)*3)];
  ctx.fillStyle='rgba(55,35,6,.32)';ctx.beginPath();ctx.ellipse(cx+r*.35,cy+r*.55,r*.95,r*.6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#4a2f16';ctx.fillRect(cx-1.5*zoom,cy+r*.2,3*zoom,r*.55);
  ctx.fillStyle=pal[0];ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=pal[1];ctx.beginPath();ctx.arc(cx-r*.18+sw*.4,cy-r*.22,r*.78,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=pal[2];ctx.beginPath();ctx.arc(cx-r*.3+sw*.7,cy-r*.4,r*.45,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.14)';ctx.beginPath();ctx.arc(cx-r*.4+sw*.8,cy-r*.5,r*.18,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='rgba(10,40,12,.35)';ctx.lineWidth=1.2*zoom;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.stroke();
}
function drawTrees(x0,y0,x1,y1){
  for(let y=Math.max(0,y0-1);y<=Math.min(H-1,y1+1);y++)for(let x=Math.max(0,x0-1);x<=Math.min(W-1,x1+1);x++)
    if(grid[y][x].type==='tree')drawTree(x,y);
}
function chopTree(x,y){
  if(x<0||y<0||x>=W||y>=H||grid[y][x].type!=='tree')return false;
  grid[y][x]={type:'ground'};
  res.wood+=5;
  const cx=(x+.5)*S,cy=(y+.5)*S,cols=['#2f6b2a','#4b9a3d','#6cbf55','#8a5a2b'];
  for(let i=0;i<16;i++)parts.push({x:cx+(Math.random()-.5)*22,y:cy+(Math.random()-.5)*22,vx:(Math.random()-.5)*3.4,vy:-Math.random()*2.8-.4,life:40+Math.random()*28,c:cols[i%4],s:2+Math.random()*3,rot:Math.random()*6});
  parts.push({txt:'+5 дерева',x:cx,y:cy-14,vx:0,vy:-.55,life:55});
  return true;
}
function updateParts(){
  parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;if(!p.txt){p.vy+=.14;p.vx*=.985;p.rot+=.2;}});
  parts=parts.filter(p=>--p.life>0);
}
function drawParts(){
  parts.forEach(p=>{
    const sx=(p.x-camX)*zoom,sy=(p.y-camY)*zoom;
    if(p.txt){ctx.globalAlpha=Math.min(1,p.life/25);ctx.fillStyle='#fff6c8';ctx.strokeStyle='#3a2a08';ctx.lineWidth=3;ctx.font=`bold ${13*zoom}px Arial`;ctx.textAlign='center';ctx.strokeText(p.txt,sx,sy);ctx.fillText(p.txt,sx,sy);ctx.globalAlpha=1;ctx.lineWidth=1;return;}
    ctx.save();ctx.translate(sx,sy);ctx.rotate(p.rot);ctx.globalAlpha=Math.min(1,p.life/20);ctx.fillStyle=p.c;ctx.fillRect(-p.s*zoom/2,-p.s*zoom/2,p.s*zoom,p.s*zoom*.7);ctx.restore();
  });
  ctx.globalAlpha=1;
}
