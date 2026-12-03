// Мини-Factorio — power
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

const needsPower=b=>b.type==='assembler'||b.type==='efurnace'||b.type==='lab'||(b.type==='miner'&&b.electric)||(b.type==='inserter'&&b.electric);
function rebuildPower(){
  const poles=buildings.filter(b=>b.type==='pole');
  const par=poles.map((_,i)=>i);
  const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
  powerLinks=[];
  const degree=poles.map(()=>0);
  const pairs=[];
  for(let i=0;i<poles.length;i++)for(let j=i+1;j<poles.length;j++){
    const d=Math.hypot(poles[i].x-poles[j].x,poles[i].y-poles[j].y);
    if(d<=WIRE_RANGE)pairs.push([i,j,d]);
  }
  pairs.sort((a,b)=>a[2]-b[2]);
  for(const[i,j]of pairs){
    if(degree[i]>=4||degree[j]>=4)continue;
    powerLinks.push([poles[i],poles[j]]);
    degree[i]++;degree[j]++;
    par[find(i)]=find(j);
  }
  poles.forEach((p,i)=>{p.net=find(i);});
  const cover=b=>{
    const set=new Set();
    poles.forEach(p=>{if(p.x+COVER_R>=b.x&&p.x-COVER_R<=b.x+b.w-1&&p.y+COVER_R>=b.y&&p.y-COVER_R<=b.y+b.h-1)set.add(p.net);});
    return [...set];
  };
  const gens=new Set();
  buildings.forEach(b=>{
    if(b.type==='turbine'){b.pnets=cover(b);b.connected=b.pnets.length>0;b.pnets.forEach(n=>gens.add(n));}
    else if(needsPower(b))b.pnets=cover(b);
  });
  buildings.forEach(b=>{if(needsPower(b))b.powered=b.pnets.some(n=>gens.has(n));});
}
function drawPoleSprite(cx,cy,alpha){
  const h=30*zoom;
  ctx.save();ctx.globalAlpha=alpha;ctx.lineCap='round';
  ctx.strokeStyle='rgba(70,42,8,.35)';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+13*zoom,cy+7*zoom);ctx.stroke();
  ctx.strokeStyle='#6b4a2b';ctx.lineWidth=4.5*zoom;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx,cy-h);ctx.stroke();
  ctx.strokeStyle='#8a6038';ctx.lineWidth=3*zoom;ctx.beginPath();ctx.moveTo(cx-7*zoom,cy-h+4*zoom);ctx.lineTo(cx+7*zoom,cy-h+4*zoom);ctx.stroke();
  ctx.fillStyle='#e0e0d6';ctx.beginPath();ctx.arc(cx-7*zoom,cy-h+3*zoom,2.2*zoom,0,Math.PI*2);ctx.arc(cx+7*zoom,cy-h+3*zoom,2.2*zoom,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function drawPoleGhost(x,y){
  const r=COVER_R,sz=S*zoom;
  const ok=canPlace('pole',x,y);
  ctx.fillStyle=ok?'rgba(126,231,135,.14)':'rgba(255,90,90,.14)';
  ctx.fillRect(((x-r)*S-camX)*zoom,((y-r)*S-camY)*zoom,(2*r+1)*sz,(2*r+1)*sz);
  ctx.strokeStyle=ok?'rgba(126,231,135,.7)':'rgba(255,90,90,.7)';ctx.lineWidth=2*zoom;
  ctx.strokeRect(((x-r)*S-camX)*zoom,((y-r)*S-camY)*zoom,(2*r+1)*sz,(2*r+1)*sz);
  ctx.strokeStyle='rgba(60,36,16,.7)';ctx.lineWidth=1.4*zoom;
  buildings.forEach(p=>{
    if(p.type!=='pole'||Math.hypot(p.x-x,p.y-y)>WIRE_RANGE)return;
    ctx.beginPath();ctx.moveTo(((x+.5)*S-camX)*zoom,((y+.5)*S-26-camY)*zoom);ctx.lineTo(((p.x+.5)*S-camX)*zoom,((p.y+.5)*S-26-camY)*zoom);ctx.stroke();
  });
  drawPoleSprite(((x+.5)*S-camX)*zoom,((y+.5)*S+10-camY)*zoom,.6);
  ctx.lineWidth=1;
}
