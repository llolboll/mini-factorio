// Мини-Factorio — map
// Мир практически бесконечный (до W×H клеток): карта создаётся кусками 32×32 по мере движения камеры из зерна (seed).
// Один и тот же seed всегда даёт один и тот же мир; в сохранении хранятся только seed и отличия (срубленный лес и т.п.).
// Часть исходного кода mini-factorio-1.1.html, порядок загрузки важен.

function randRange(a,b){return Math.floor(a+Math.random()*(b-a+1));}

const WCH=32,WCK=4096,WREG=48;
const TYPE_NAMES=['ground','water','ironOre','copperOre','coal','tree'];
const TYPE_CODE={ground:0,water:1,ironOre:2,copperOre:3,coal:4,tree:5};
let WORLD={seed:1,gen:new Set(),orig:new Map(),pending:new Map()};
const regCache=new Map();

function hrand(x,y,s){
  let h=(WORLD.seed^Math.imul(x,0x27d4eb2d)^Math.imul(y,0x165667b1)^Math.imul(s,0x9e3779b1))|0;
  h=Math.imul(h^(h>>>15),0x85ebca6b);
  h=Math.imul(h^(h>>>13),0xc2b2ae35);
  h^=h>>>16;
  h=Math.imul(h^(h>>>15),0x2c1b3c6d);
  h^=h>>>12;
  return (h>>>0)/4294967296;
}

const WKINDS=[
  {t:'ironOre',p:.55,r0:7,r1:11,d0:.85,d1:1,ord:0,salt:31},
  {t:'copperOre',p:.55,r0:7,r1:11,d0:.85,d1:1,ord:1,salt:32},
  {t:'coal',p:.55,r0:7,r1:11,d0:.85,d1:1,ord:2,salt:33},
  {t:'water',p:.7,r0:5,r1:9,d0:1,d1:1,ord:3,salt:34}
];
function regionDeps(rx,ry){
  const key=ry*100000+rx;
  let l=regCache.get(key);
  if(l)return l;
  l=[];
  WKINDS.forEach((k,i)=>{
    if(hrand(rx,ry,10+i)>=k.p)return;
    const r=k.r0+Math.floor(hrand(rx,ry,20+i)*(k.r1-k.r0+1));
    const m=r+3,span=WREG-2*m;
    l.push({t:k.t,ord:k.ord,salt:k.salt,forest:false,r,d:k.d0+hrand(rx,ry,40+i)*(k.d1-k.d0),
      cx:rx*WREG+m+Math.floor(hrand(rx,ry,50+i)*span),cy:ry*WREG+m+Math.floor(hrand(rx,ry,60+i)*span)});
  });
  const nf=1+(hrand(rx,ry,70)<.3?1:0);
  for(let j=0;j<nf;j++){
    const r=5+Math.floor(hrand(rx,ry,71+j)*6),m=r+3,span=WREG-2*m;
    l.push({t:'tree',ord:10,salt:35+j,forest:true,r,d:1,
      cx:rx*WREG+m+Math.floor(hrand(rx,ry,80+j)*span),cy:ry*WREG+m+Math.floor(hrand(rx,ry,85+j)*span)});
  }
  regCache.set(key,l);
  return l;
}
const START_DEPS=(function(){
  const sx=Math.floor(W/2),sy=Math.floor(H/2);
  return [
    {t:'ironOre',ord:0,salt:31,forest:false,r:8,d:1,cx:sx+13,cy:sy-9},
    {t:'copperOre',ord:1,salt:32,forest:false,r:8,d:1,cx:sx-15,cy:sy-8},
    {t:'coal',ord:2,salt:33,forest:false,r:8,d:1,cx:sx+9,cy:sy+15},
    {t:'water',ord:3,salt:34,forest:false,r:6,d:1,cx:sx-12,cy:sy+15},
    {t:'tree',ord:10,salt:35,forest:true,r:8,d:1,cx:sx+22,cy:sy+3},
    {t:'tree',ord:10,salt:36,forest:true,r:7,d:1,cx:sx-25,cy:sy+1}
  ];
})();

function genChunk(cx,cy){
  const x0=cx*WCH,y0=cy*WCH,out=new Uint8Array(WCH*WCH);
  const deps=START_DEPS.slice();
  const rx0=Math.floor((x0-16)/WREG),rx1=Math.floor((x0+WCH+16)/WREG);
  const ry0=Math.floor((y0-16)/WREG),ry1=Math.floor((y0+WCH+16)/WREG);
  for(let ry=ry0;ry<=ry1;ry++)for(let rx=rx0;rx<=rx1;rx++){
    if(rx<0||ry<0)continue;
    regionDeps(rx,ry).forEach(d=>deps.push(d));
  }
  const near=deps.filter(d=>d.cx+d.r*1.3>=x0&&d.cx-d.r*1.3<x0+WCH&&d.cy+d.r*1.3>=y0&&d.cy-d.r*1.3<y0+WCH);
  near.sort((a,b)=>a.ord-b.ord);
  const sx=Math.floor(W/2),sy=Math.floor(H/2);
  for(let ly=0;ly<WCH;ly++)for(let lx=0;lx<WCH;lx++){
    const x=x0+lx,y=y0+ly;
    let t=0;
    for(const d of near){
      const dxr=x-d.cx;
      if(dxr>d.r*1.25||dxr<-d.r*1.25)continue;
      const dyr=y-d.cy;
      if(dyr>d.r||dyr<-d.r)continue;
      const dx=dxr/d.r,dy=dyr/(d.r*0.8),dist=Math.sqrt(dx*dx+dy*dy);
      if(d.forest){
        if(t!==0)continue;
        const ch=dist<0.7?0.92:(dist<1?0.6:(dist<1.2?0.2:0));
        if(ch>0&&hrand(x,y,d.salt)<ch)t=5;
      }else{
        let ch=0;
        if(dist<0.6)ch=1;else if(dist<0.85)ch=.95;else if(dist<1.05)ch=.65;else if(dist<1.2)ch=.25;
        if(ch>0&&hrand(x,y,d.salt)<ch*d.d)t=TYPE_CODE[d.t];
      }
    }
    if(t===0&&hrand(x,y,90)<0.01)t=5;
    const ddx=x-sx,ddy=y-sy;
    if(ddx*ddx+ddy*ddy<49)t=0;
    out[ly*WCH+lx]=t;
  }
  return out;
}

function initWorld(seed,deltas){
  WORLD={seed:seed|0,gen:new Set(),orig:new Map(),pending:new Map()};
  regCache.clear();
  grid={};
  if(deltas)for(let i=0;i<deltas.length;i+=3){
    const x=deltas[i],y=deltas[i+1],key=Math.floor(y/WCH)*WCK+Math.floor(x/WCH);
    let a=WORLD.pending.get(key);
    if(!a){a=[];WORLD.pending.set(key,a);}
    a.push(x%WCH,y%WCH,deltas[i+2]);
  }
}
function ensureChunk(cx,cy){
  if(cx<0||cy<0||cx>=W/WCH||cy>=H/WCH)return;
  const key=cy*WCK+cx;
  if(WORLD.gen.has(key))return;
  WORLD.gen.add(key);
  const codes=genChunk(cx,cy);
  WORLD.orig.set(key,codes);
  const x0=cx*WCH,y0=cy*WCH;
  for(let ly=0;ly<WCH;ly++){
    const y=y0+ly;
    let row=grid[y];
    if(!row){row={};grid[y]=row;}
    for(let lx=0;lx<WCH;lx++)row[x0+lx]={type:TYPE_NAMES[codes[ly*WCH+lx]]};
  }
  const pend=WORLD.pending.get(key);
  if(pend){
    for(let i=0;i<pend.length;i+=3)grid[y0+pend[i+1]][x0+pend[i]]={type:TYPE_NAMES[pend[i+2]]};
    WORLD.pending.delete(key);
  }
}
function ensureArea(x0,y0,x1,y1){
  const c0=Math.max(0,Math.floor(x0/WCH)),c1=Math.min(W/WCH-1,Math.floor(x1/WCH));
  const r0=Math.max(0,Math.floor(y0/WCH)),r1=Math.min(H/WCH-1,Math.floor(y1/WCH));
  for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++)ensureChunk(cx,cy);
}
function ensureView(){
  const m=20;
  ensureArea(Math.floor(camX/S)-m,Math.floor(camY/S)-m,Math.ceil((camX+canvas.width/zoom)/S)+m,Math.ceil((camY+canvas.height/zoom)/S)+m);
}

function generateMap(){
  underground=[];
  initWorld((Math.random()*2147483647)|0,[]);
  const cx=Math.floor(W/2),cy=Math.floor(H/2);
  ensureArea(cx-48,cy-48,cx+48,cy+48);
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
