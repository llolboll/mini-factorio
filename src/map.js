// Мини-Factorio — map
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function randRange(a,b){return Math.floor(a+Math.random()*(b-a+1));}
function generateMap(){
  grid=[];underground=[];
  for(let y=0;y<H;y++){let row=[];for(let x=0;x<W;x++)row.push({type:'ground'});grid.push(row);}
  const centers=[];
  function tooClose(cx,cy,r){return centers.some(c=>{const dx=cx-c.x,dy=cy-c.y;return Math.sqrt(dx*dx+dy*dy)<c.r+r+22;});}
  function findSpot(r){for(let t=0;t<800;t++){const cx=randRange(r+4,W-r-5),cy=randRange(r+4,H-r-5);if(!tooClose(cx,cy,r))return{x:cx,y:cy};}return{x:randRange(r+4,W-r-5),y:randRange(r+4,H-r-5)};}
  function deposit(type,cx,cy,r,density){
    for(let y=Math.max(1,cy-r);y<=Math.min(H-2,cy+r);y++)for(let x=Math.max(1,cx-r);x<=Math.min(W-2,cx+r);x++){
      const dx=(x-cx)/r,dy=(y-cy)/(r*0.8),dist=Math.sqrt(dx*dx+dy*dy);
      let chance=0;if(dist<0.6)chance=1;else if(dist<0.85)chance=.95;else if(dist<1.05)chance=.65;else if(dist<1.2)chance=.25;
      if(Math.random()<chance*density)grid[y][x]={type};
    }
    centers.push({x:cx,y:cy,r});
  }
  function place(type,count,minR,maxR,minD,maxD){for(let n=0;n<count;n++){const r=randRange(minR,maxR),s=findSpot(r);deposit(type,s.x,s.y,r,randRange(minD,maxD)/100);}}
  place('ironOre',3,7,11,85,100);
  place('copperOre',3,7,11,85,100);
  place('coal',3,7,11,85,100);
  place('water',4,5,9,100,100);
  function forestAt(cx,cy,r){
    for(let y=Math.max(1,cy-r);y<=Math.min(H-2,cy+r);y++)for(let x=Math.max(1,cx-r);x<=Math.min(W-2,cx+r);x++){
      if(grid[y][x].type!=='ground')continue;
      const dx=(x-cx)/r,dy=(y-cy)/(r*0.8),dist=Math.sqrt(dx*dx+dy*dy);
      const chance=dist<0.7?0.92:(dist<1?0.6:(dist<1.2?0.2:0));
      if(Math.random()<chance)grid[y][x]={type:'tree'};
    }
  }
  for(let n=0;n<6;n++){const r=randRange(5,10);forestAt(randRange(r+3,W-r-4),randRange(r+3,H-r-4),r);}
  for(let n=0;n<160;n++){const x=randRange(1,W-2),y=randRange(1,H-2);if(grid[y][x].type==='ground'&&Math.random()<.7)grid[y][x]={type:'tree'};}
}
function startGame(){
  pipeDirty=true;powerDirty=true;buildings=[];items=[];parts=[];occ.clear();won=false;tick=0;rot=0;tool='miner';selected=null;hist=[];
  for(const k in res)res[k]=0;
  res.wood=10;
  lv={};techProg={};currentTech=null;applyTechs();
  generateMap();updateHUD();setTool('miner');centerCamera();updateRotInfo();
  document.getElementById('goal').textContent='Цель: изучить все новые технологии';
}
document.getElementById('startBtn').onclick=()=>{if(confirm('Начать новую карту? Текущий прогресс будет заменён. Для резервной копии сначала нажми «Экспорт».')){startGame();saveLocal();}};
document.getElementById('zoomIn').onclick=()=>{zoom=Math.min(2.5,zoom*1.2);};
document.getElementById('zoomOut').onclick=()=>{zoom=Math.max(0.25,zoom/1.2);};
document.getElementById('centerCam').onclick=centerCamera;
document.getElementById('rotBtn').onclick=()=>rotate();
function centerCamera(){camX=(W*S-canvas.width/zoom)/2;camY=(H*S-canvas.height/zoom)/2;}
function rotate(){rot=(rot+1)%4;updateRotInfo();}
function updateRotInfo(){document.getElementById('rotInfo').textContent='Поворот: '+arrows[rot];}
