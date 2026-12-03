// Мини-Factorio — main
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function draw(){
  ensureView();
  ctx.setTransform(1,0,0,1,0,0);
  ctx.fillStyle='#8a6a38';ctx.fillRect(0,0,canvas.width,canvas.height);
  const x0=Math.max(0,Math.floor(camX/S)),y0=Math.max(0,Math.floor(camY/S));
  const x1=Math.min(W-1,Math.ceil((camX+canvas.width/zoom)/S)),y1=Math.min(H-1,Math.ceil((camY+canvas.height/zoom)/S));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)drawTerrain(x,y);
  underground.forEach(u=>drawPipe(u,false,true));
  const sz0=S*zoom;
  buildings.forEach(b=>{
    if(b.type==='ubelt'&&b.role==='in'&&b.partner){
      ctx.strokeStyle='rgba(0,0,0,.35)';ctx.lineWidth=12*zoom;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo((b.x*S-camX)*zoom+sz0/2,(b.y*S-camY)*zoom+sz0/2);ctx.lineTo((b.partner.x*S-camX)*zoom+sz0/2,(b.partner.y*S-camY)*zoom+sz0/2);ctx.stroke();
      ctx.lineCap='butt';ctx.lineWidth=1;
    }
  });
  buildings.forEach(b=>{
    if(b.x+b.w<x0||b.x>x1||b.y+b.h<y0||b.y>y1)return;
    if(b.type==='belt')drawBelt(b);
    else if(b.type==='ubelt')drawUBelt(b);
    else if(b.type==='pipe')drawPipe(b);
    else if(b.type==='miner')drawMinerG(b,false);
    else if(b.type==='furnace')drawFurnaceG(b,false);
    else if(b.type==='efurnace')drawEFurnaceG(b,false);
    else if(b.type==='assembler')drawAssemblerG(b,false);
    else if(b.type==='boiler')drawBoilerG(b,false);
    else if(b.type==='turbine')drawTurbineG(b,false);
    else if(b.type==='pump')drawPumpG(b,false);
    else if(b.type==='storage')drawStorageG(b,false);
    else if(b.type==='splitter')drawSplitterCell(b);
    else if(b.type==='inserter')drawInserter(b);
    else if(b.type==='lab')drawLabG(b,false);
  });
  items.forEach(i=>{
    const belt=beltAt(i.x,i.y);
    if(belt&&belt.type==='ubelt'){
      if(belt.role==='in'&&i.progress>0.5)return;
      if(belt.role==='out'&&i.progress<0.5)return;
    }
    let px=(i.x*S-camX)*zoom+S*zoom/2,py=(i.y*S-camY)*zoom+S*zoom/2;
    if(belt){const q=beltItemPos(i,belt);px=q[0];py=q[1];}
    if(px<-20||py<-20||px>canvas.width+20||py>canvas.height+20)return;
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(px+1.5*zoom,py+3.5*zoom,5*zoom,3*zoom,0,0,Math.PI*2);ctx.fill();
    drawItemIcon(i.item,px,py,5.2*zoom);
  });
  drawTrees(x0,y0,x1,y1);
  drawPoles();
  drawParts();
  if(tool)drawGhost();
  updateInfoPanel();
}
function updateCamera(){
  const speed=14/zoom;
  if(keys['w']||keys['ц'])camY-=speed;
  if(keys['s']||keys['ы'])camY+=speed;
  if(keys['a']||keys['ф'])camX-=speed;
  if(keys['d']||keys['в'])camX+=speed;
  camX=Math.max(0,Math.min(Math.max(0,W*S-canvas.width/zoom),camX));
  camY=Math.max(0,Math.min(Math.max(0,H*S-canvas.height/zoom),camY));
}
function step(){
  tick++;updateCamera();updateParts();
  if(powerDirty){rebuildPower();powerDirty=false;}moveItems();updateSplitters();updateInserters();updateFluid();
  if(tick%TPS===0)updateRates();
  if(tick%15===0&&document.getElementById('researchPanel').style.display==='flex')refreshResearch();
}
let lastT=performance.now(),acc=0;
function frame(now){
  acc+=Math.min(250,now-lastT);lastT=now;
  const dt=1000/TPS;
  let n=0;
  while(acc>=dt&&n<10){step();acc-=dt;n++;}
  updateHUD();draw();
  if(typeof fpsFrame==='function')fpsFrame(now);
  requestAnimationFrame(frame);
}
