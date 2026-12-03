// Мини-Factorio — оптимизация рендера: кэш спрайтов деревьев и столбов.
// Переопределяет drawTrees и drawPoles из render.js. Должен загружаться после render.js.
// Логика деревьев, столбов, энергии и строительства не меняется.
(function(){
  const TREE_VARIANTS=4;
  const treeSprites=[];
  let poleSprite=null;

  function makeTree(variant){
    const c=document.createElement('canvas');
    c.width=48;c.height=56;
    const g=c.getContext('2d');
    const seed=variant*1.7+1;
    const r1=14+hsh(seed,1,2)*4;
    const r2=10+hsh(seed,2,3)*3;
    g.fillStyle='#5a3a1a';
    g.fillRect(21,34,6,18);
    g.fillStyle='#2f6b2a';
    g.beginPath();g.arc(24,22,r1,0,Math.PI*2);g.fill();
    g.fillStyle='#3f8a33';
    g.beginPath();g.arc(24-hsh(seed,3,4)*6,20-hsh(seed,4,5)*5,r2,0,Math.PI*2);g.fill();
    g.beginPath();g.arc(24+hsh(seed,5,6)*6,24+hsh(seed,6,7)*4,r2*.8,0,Math.PI*2);g.fill();
    g.fillStyle='rgba(255,255,255,.12)';
    g.beginPath();g.arc(19,16,5,0,Math.PI*2);g.fill();
    return c;
  }

  function makePole(){
    const c=document.createElement('canvas');
    c.width=40;c.height=64;
    const g=c.getContext('2d');
    g.strokeStyle='rgba(70,42,8,.35)';g.lineWidth=3;
    g.beginPath();g.moveTo(20,58);g.lineTo(33,63);g.stroke();
    g.strokeStyle='#6b4a2b';g.lineWidth=5;
    g.beginPath();g.moveTo(20,58);g.lineTo(20,10);g.stroke();
    g.strokeStyle='#8a6038';g.lineWidth=3;
    g.beginPath();g.moveTo(10,16);g.lineTo(30,16);g.stroke();
    g.fillStyle='#e0e0d6';
    g.beginPath();g.arc(12,14,2.5,0,Math.PI*2);g.fill();
    g.beginPath();g.arc(28,14,2.5,0,Math.PI*2);g.fill();
    return c;
  }

  for(let i=0;i<TREE_VARIANTS;i++)treeSprites.push(makeTree(i));
  poleSprite=makePole();

  drawTrees=function(x0,y0,x1,y1){
    const sz=S*zoom;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      if(grid[y][x].type!=='tree')continue;
      const px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
      if(px<-sz||py<-sz||px>canvas.width+sz||py>canvas.height+sz)continue;
      const v=Math.floor(hsh(x,y,7)*TREE_VARIANTS)%TREE_VARIANTS;
      ctx.drawImage(treeSprites[v],px+sz/2-24*zoom,py+sz/2-30*zoom,48*zoom,56*zoom);
    }
  };

  drawPoles=function(){
    const poles=buildings.filter(b=>b.type==='pole');
    if(!poles.length)return;
    ctx.strokeStyle='#3a2a14';ctx.lineWidth=1.5*zoom;
    for(const [a,b] of powerLinks){
      const ax=(a.x+.5)*S-camX,ay=(a.y+.5)*S-camY,bx=(b.x+.5)*S-camX,by=(b.y+.5)*S-camY;
      ctx.beginPath();ctx.moveTo(ax*zoom,ay*zoom);ctx.lineTo(bx*zoom,by*zoom);ctx.stroke();
    }
    const sz=S*zoom;
    for(const p of poles){
      const px=(p.x*S-camX)*zoom,py=(p.y*S-camY)*zoom;
      if(px<-sz||py<-sz||px>canvas.width+sz||py>canvas.height+sz)continue;
      ctx.drawImage(poleSprite,px+sz/2-20*zoom,py+sz/2-46*zoom,40*zoom,64*zoom);
    }
  };
})();
