// Мини-Factorio — input
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

document.querySelectorAll('.sbtn').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
function fmtRate(r){
  if(Math.abs(r)<0.05)return '';
  return (r>0?'+':'')+r.toFixed(1)+'/с';
}
function updateHUD(){
  for(const k in res){
    const el=document.getElementById(k);
    if(el)el.textContent=Math.floor(res[k]);
  }
}
function updateRates(){
  hist.push({...res});
  if(hist.length>11)hist.shift();
  if(hist.length<2)return;
  const span=hist.length-1;
  for(const k in res){
    const el=document.getElementById(k+'R');if(!el)continue;
    const r=(res[k]-hist[0][k])/span;
    el.textContent=fmtRate(r);el.className=r<0?'neg':'';
  }
}
const FREE_TOOLS=['deconstruct','copy','paste'];
const AREA_TOOLS=['deconstruct','copy'];
const isPlaceTool=()=>!!tool&&!AREA_TOOLS.includes(tool)&&tool!=='paste';
function setTool(t){
  if(t===null||t===undefined){
    tool=null;
    document.querySelectorAll('.sbtn').forEach(b=>b.classList.remove('active'));
    setDeconstructCursor();
    return;
  }
  if(!FREE_TOOLS.includes(t)&&!toolUnlocked(t))return;
  tool=t;
  document.querySelectorAll('.sbtn').forEach(b=>b.classList.toggle('active',b.dataset.tool===t));
  setDeconstructCursor();
}
setTool('miner');

// Режимы области: снос и копирование
let selActive=false;
let selStartClient=null;
let selStart=null;
let selEnd=null;
const selBox=document.getElementById('selBox');

// Строительство и снос зажатием
let paintActive=false;
let eraseActive=false;
let paintLast=null;
let strokeBelts=new Set();
let dragBuild=false;

function setDeconstructCursor(){
  canvas.classList.toggle('deconstruct',AREA_TOOLS.includes(tool));
}

function updateSelBox(clientX,clientY){
  if(!selActive||!selStartClient)return;
  const x=Math.min(selStartClient.x,clientX);
  const y=Math.min(selStartClient.y,clientY);
  const w=Math.abs(clientX-selStartClient.x);
  const h=Math.abs(clientY-selStartClient.y);
  selBox.style.left=x+'px';
  selBox.style.top=y+'px';
  selBox.style.width=w+'px';
  selBox.style.height=h+'px';
  selBox.style.display='block';
}

function beginAreaSelect(clientX,clientY){
  selActive=true;
  selBox.classList.toggle('copy',tool==='copy');
  selStartClient={x:clientX,y:clientY};
  selStart=screenToCell(clientX,clientY);
  selEnd={...selStart};
  updateSelBox(clientX,clientY);
}

function updateAreaSelect(clientX,clientY){
  if(!selActive)return;
  selEnd=screenToCell(clientX,clientY);
  updateSelBox(clientX,clientY);
}

function takeSelection(){
  if(!selActive)return null;
  selActive=false;
  selBox.style.display='none';
  return {
    x0:Math.max(0,Math.min(selStart.x,selEnd.x)),
    y0:Math.max(0,Math.min(selStart.y,selEnd.y)),
    x1:Math.min(W-1,Math.max(selStart.x,selEnd.x)),
    y1:Math.min(H-1,Math.max(selStart.y,selEnd.y))
  };
}

function deconstructArea(){
  const r=takeSelection();
  if(!r)return;
  for(let y=r.y0;y<=r.y1;y++)for(let x=r.x0;x<=r.x1;x++)removeAt(x,y);
  updateHUD();
}

function finishArea(){
  if(tool==='copy'&&typeof copyArea==='function')copyArea();
  else deconstructArea();
}

// Движение мыши/пальца с зажатой кнопкой: ставим или удаляем клетки по пути
function paintTo(x,y){
  if(!paintLast)return;
  let cx=paintLast.x,cy=paintLast.y,guard=0;
  while((cx!==x||cy!==y)&&guard++<400){
    const dx=x-cx,dy=y-cy;
    let sx=0,sy=0;
    if(Math.abs(dx)>=Math.abs(dy))sx=Math.sign(dx);else sy=Math.sign(dy);
    const nx=cx+sx,ny=cy+sy;
    if(eraseActive){
      removeAt(nx,ny);
    }else if(paintActive){
      if(tool==='belt'){
        const di=dirs.findIndex(d=>d[0]===sx&&d[1]===sy);
        if(di>=0){
          rot=di;updateRotInfo();
          const pb=buildingAt(cx,cy);
          if(pb&&strokeBelts.has(pb))pb.dir=di;
        }
      }
      const before=buildings.length;
      placeAt(nx,ny,true);
      if(tool==='belt'&&buildings.length>before){
        const nb=buildingAt(nx,ny);
        if(nb)strokeBelts.add(nb);
      }
    }
    cx=nx;cy=ny;
  }
  paintLast={x,y};
}

function startPaint(cell,clientObj){
  strokeBelts=new Set();
  const before=buildings.length;
  handleTap(clientObj);
  if(tool==='belt'&&buildings.length>before){
    const nb=buildingAt(cell.x,cell.y);
    if(nb)strokeBelts.add(nb);
  }
  paintActive=true;
  paintLast=cell;
}

function toolOfBuilding(b){
  switch(b.type){
    case 'miner':return b.electric?'electricMiner':'miner';
    case 'belt':return 'belt';
    case 'ubelt':return 'undergroundBelt';
    case 'splitter':return 'splitter';
    case 'inserter':return b.long?'longInserter':(b.electric?'electricInserter':'inserter');
    case 'pump':return 'pump';
    case 'pipe':return 'pipe';
    case 'boiler':return 'boiler';
    case 'turbine':return 'turbine';
    case 'furnace':return 'furnace';
    case 'efurnace':return 'electricFurnace';
    case 'assembler':return 'assembler';
    case 'storage':return 'storage';
    case 'pole':return 'pole';
    case 'lab':return 'lab';
  }
  return null;
}
function pressQ(){
  if(tool){setTool(null);return;}
  if(mouseX<0||mouseY<0||mouseX>=W||mouseY>=H)return;
  const b=buildingAt(mouseX,mouseY);
  let t=null;
  if(b){
    t=toolOfBuilding(b);
    if(t&&toolUnlocked(t)){
      if(b.type==='boiler')rot=b.w>=b.h?0:1;
      else if(b.dir!==undefined)rot=b.dir;
      updateRotInfo();
    }
  }else if(undergroundAt(mouseX,mouseY)){
    t='undergroundPipe';
  }
  if(t)setTool(t);
}
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase();keys[k]=true;
  if((k==='r'||k==='к')&&!e.repeat)rotate();
  if((k==='f'||k==='а')&&!e.repeat)toggleFullscreen();
  if((k==='q'||k==='й')&&!e.repeat)pressQ();
});
document.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});

function screenToCell(clientX,clientY){
  const r=canvas.getBoundingClientRect();
  const sx=(clientX-r.left)*(canvas.width/r.width);
  const sy=(clientY-r.top)*(canvas.height/r.height);
  return {x:Math.floor((sx/zoom+camX)/S),y:Math.floor((sy/zoom+camY)/S)};
}
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('mousedown',e=>{
  if(e.button===2){
    const c=screenToCell(e.clientX,e.clientY);
    removeAt(c.x,c.y);
    eraseActive=true;paintLast=c;
    return;
  }
  if(e.button!==0)return;
  if(AREA_TOOLS.includes(tool)){beginAreaSelect(e.clientX,e.clientY);return;}
  if(isPlaceTool()){startPaint(screenToCell(e.clientX,e.clientY),e);return;}
  handleTap(e);
});
window.addEventListener('mousemove',e=>{
  if(e.target===canvas){const cell=screenToCell(e.clientX,e.clientY);mouseX=cell.x;mouseY=cell.y;}
  else{mouseX=-1;mouseY=-1;}
  if(selActive)updateAreaSelect(e.clientX,e.clientY);
  if((paintActive||eraseActive)&&e.target===canvas){
    const c=screenToCell(e.clientX,e.clientY);
    paintTo(c.x,c.y);
  }
});
window.addEventListener('mouseup',e=>{
  paintActive=false;eraseActive=false;
  if(selActive){updateAreaSelect(e.clientX,e.clientY);finishArea();}
});
canvas.addEventListener('mouseleave',()=>{mouseX=-1;mouseY=-1;});
canvas.addEventListener('wheel',e=>{e.preventDefault();const factor=e.deltaY<0?1.12:1/1.12;zoom=Math.max(0.25,Math.min(2.5,zoom*factor));},{passive:false});
canvas.addEventListener('touchstart',e=>{
  if(e.touches.length===1){
    const t0=e.touches[0];
    if(AREA_TOOLS.includes(tool)){
      dragging=false;dragMoved=false;longPressed=false;
      clearTimeout(longPressTimer);
      beginAreaSelect(t0.clientX,t0.clientY);
      return;
    }
    if(dragBuild&&isPlaceTool()){
      dragging=false;dragMoved=false;longPressed=false;
      clearTimeout(longPressTimer);
      const c=screenToCell(t0.clientX,t0.clientY);
      mouseX=c.x;mouseY=c.y;
      startPaint(c,t0);
      return;
    }
    dragging=true;dragMoved=false;longPressed=false;
    lastX=t0.clientX;lastY=t0.clientY;
    clearTimeout(longPressTimer);
    longPressTimer=setTimeout(()=>{
      if(dragging&&!dragMoved){const c=screenToCell(t0.clientX,t0.clientY);removeAt(c.x,c.y);longPressed=true;}
    },550);
  }else if(e.touches.length===2){
    clearTimeout(longPressTimer);
    paintActive=false;
    dragging=false;pinchDist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
  }
},{passive:true});
canvas.addEventListener('touchmove',e=>{
  e.preventDefault();
  if(selActive){
    if(e.touches.length===1)updateAreaSelect(e.touches[0].clientX,e.touches[0].clientY);
    return;
  }
  if(paintActive){
    if(e.touches.length===1){
      const c=screenToCell(e.touches[0].clientX,e.touches[0].clientY);
      mouseX=c.x;mouseY=c.y;
      paintTo(c.x,c.y);
    }
    return;
  }
  if(e.touches.length===1&&dragging){
    const dx=e.touches[0].clientX-lastX,dy=e.touches[0].clientY-lastY;
    if(Math.abs(dx)>4||Math.abs(dy)>4){dragMoved=true;clearTimeout(longPressTimer);}
    camX-=dx/zoom;camY-=dy/zoom;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;
  }else if(e.touches.length===2){
    const dist=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);
    if(pinchDist>0){const factor=dist/pinchDist;zoom=Math.max(0.25,Math.min(2.5,zoom*factor));}
    pinchDist=dist;
  }
},{passive:false});
canvas.addEventListener('touchend',e=>{
  clearTimeout(longPressTimer);
  if(paintActive){paintActive=false;return;}
  if(selActive){
    if(e.changedTouches.length){const t=e.changedTouches[0];updateAreaSelect(t.clientX,t.clientY);}
    finishArea();
    return;
  }
  if(dragging&&!dragMoved&&!longPressed&&e.changedTouches.length){const t=e.changedTouches[0];const c=screenToCell(t.clientX,t.clientY);mouseX=c.x;mouseY=c.y;handleTap(t);}
  dragging=false;pinchDist=0;
});

// Кнопка «строить зажатием» для сенсорных экранов (палец по умолчанию двигает камеру)
(function(){
  const touch=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
  const box=document.getElementById('controls');
  if(!touch||!box)return;
  const b=document.createElement('button');
  b.id='dragBuildBtn';
  const upd=()=>{b.textContent=dragBuild?'🖌 Зажатие: вкл':'🖌 Зажатие: выкл';};
  b.onclick=()=>{dragBuild=!dragBuild;upd();};
  upd();
  box.appendChild(b);
})();

function handleTap(e){
  const cell=screenToCell(e.clientX,e.clientY),x=cell.x,y=cell.y;
  if(x<0||y<0||x>=W||y>=H)return;
  if(tool==='paste'){if(typeof pasteAt==='function')pasteAt(x,y);return;}
  placeAt(x,y,false);
}

function placeAt(x,y,fromDrag){
  if(x<0||y<0||x>=W||y>=H)return;
  const ex=buildingAt(x,y);
  if(!fromDrag){
    if(ex&&ex.type==='lab'){openResearch();return;}
    if(ex&&hasRecipeUI(ex)){openRecipes(ex);return;}
  }
  if(!tool)return;
  if(!canPlace(tool,x,y))return;
  const tl=topLeft(tool,x,y);
  if(tool==='undergroundPipe'){underground.push({x,y,fluid:null,amount:0});pipeDirty=true;return;}
  if(tool==='miner'||tool==='electricMiner'){
    const f=footprintInfo(tool,x,y);
    let best='ironOre';for(const k of oreTypes)if(f.ore[k]>f.ore[best])best=k;
    addBuilding({type:'miner',x:tl.x,y:tl.y,w:3,h:3,resource:best,timer:0,buffer:null,bufCount:0,electric:tool==='electricMiner',extra:0});
  }
  if(tool==='belt')addBuilding({type:'belt',x,y,dir:rot});
  if(tool==='undergroundBelt'){
    const p=findUPartner(x,y,rot);
    const nb={type:'ubelt',x,y,dir:rot,role:p?'out':'in',partner:p||null};
    if(p)p.partner=nb;
    addBuilding(nb);
  }
  if(tool==='splitter'){
    const c2=splitterSecondCell(x,y,rot);
    const a={type:'splitter',x,y,dir:rot,buffer:null,side:0,parts:[]};
    const b={type:'splitter',x:c2.x,y:c2.y,dir:rot,buffer:null,side:0,parts:[]};
    a.parts=[a,b];b.parts=a.parts;
    addBuilding(a);addBuilding(b);
  }
  if(tool==='inserter')addBuilding({type:'inserter',x,y,dir:rot,timer:0,held:null,electric:false});
  if(tool==='electricInserter')addBuilding({type:'inserter',x,y,dir:rot,timer:0,held:null,electric:true});
  if(tool==='pump')addBuilding({type:'pump',x,y,timer:0});
  if(tool==='pipe')addBuilding({type:'pipe',x,y,fluid:null,amount:0});
  if(tool==='boiler')addBuilding({type:'boiler',x:tl.x,y:tl.y,w:tl.w,h:tl.h,coal:0,fuel:0,timer:0,burn:0});
  if(tool==='turbine')addBuilding({type:'turbine',x:tl.x,y:tl.y,w:3,h:3,timer:0,run:-999});
  if(tool==='furnace')addBuilding({type:'furnace',x:tl.x,y:tl.y,w:2,h:2,recipe:null,inputs:{},buffer:null,bufCount:0,timer:0,coal:0,fuel:0});
  if(tool==='electricFurnace')addBuilding({type:'efurnace',x:tl.x,y:tl.y,w:3,h:3,recipe:null,inputs:{},buffer:null,bufCount:0,timer:0});
  if(tool==='assembler')addBuilding({type:'assembler',x:tl.x,y:tl.y,w:3,h:3,recipe:null,inputs:{},buffer:null,bufCount:0,timer:0});
  if(tool==='storage')addBuilding({type:'storage',x,y,stored:{}});
  if(tool==='pole'){addBuilding({type:'pole',x,y,w:1,h:1});res.wood-=1;updateHUD();}
  if(tool==='lab')addBuilding({type:'lab',x:tl.x,y:tl.y,w:3,h:3,timer:0,packs:0,working:false});
}
