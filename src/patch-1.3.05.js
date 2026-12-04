// 1.3.05 — новая генерация мира для НОВЫХ карт (seed < 0): озёра реже, очень редкое море, жилы чуть реже и дальше друг от друга. Старые сохранения (seed >= 0) грузятся по прежним правилам.
(function(){
'use strict';
const ORE_REG=64,ORE_P=0.75,MIN_SEP=28;
const LAKE_REG=80,LAKE_P=0.6;
const SEA_REG=256,SEA_P=0.35;
const cache=new Map();
const spawnX=()=>Math.floor(W/2),spawnY=()=>Math.floor(H/2);
const nearSpawn=(cx,cy,lim)=>Math.hypot(cx-spawnX(),cy-spawnY())<lim;

function oreRegion(rx,ry){
  const key='o'+WORLD.seed+','+rx+','+ry;
  let l=cache.get(key);if(l)return l;
  l=[];
  const kinds=[{t:'ironOre',ord:0,salt:31},{t:'copperOre',ord:1,salt:32},{t:'coal',ord:2,salt:33}];
  const placed=[];
  kinds.forEach((k,i)=>{
    if(hrand(rx,ry,310+i)>=ORE_P)return;
    const r=7+Math.floor(hrand(rx,ry,320+i)*5),m=r+3,span=ORE_REG-2*m;
    let best=null,bestD=-1;
    for(let a=0;a<8;a++){
      const cx=rx*ORE_REG+m+Math.floor(hrand(rx,ry,330+i*10+a)*span);
      const cy=ry*ORE_REG+m+Math.floor(hrand(rx,ry,380+i*10+a)*span);
      let md=1e9;
      placed.forEach(p=>{md=Math.min(md,Math.hypot(cx-p.cx,cy-p.cy));});
      if(md>bestD){bestD=md;best={cx,cy};}
      if(md>=MIN_SEP)break;
    }
    if(nearSpawn(best.cx,best.cy,r+36))return;
    const d={t:k.t,ord:k.ord,salt:k.salt,forest:false,r,d:0.85+hrand(rx,ry,430+i)*0.15,cx:best.cx,cy:best.cy};
    placed.push(d);l.push(d);
  });
  cache.set(key,l);
  return l;
}

function blobRegion(tag,rx,ry,REG,P,r0,r1,salt,hs,clear){
  const key=tag+WORLD.seed+','+rx+','+ry;
  let l=cache.get(key);if(l)return l;
  l=[];
  if(hrand(rx,ry,hs)<P){
    const r=r0+Math.floor(hrand(rx,ry,hs+1)*(r1-r0+1)),m=r+3,span=REG-2*m;
    const cx=rx*REG+m+Math.floor(hrand(rx,ry,hs+2)*span);
    const cy=ry*REG+m+Math.floor(hrand(rx,ry,hs+3)*span);
    if(!nearSpawn(cx,cy,r*1.3+clear))l.push({t:'water',ord:3,salt,forest:false,r,d:1,cx,cy});
  }
  cache.set(key,l);
  return l;
}
const lakeRegion=(rx,ry)=>blobRegion('l',rx,ry,LAKE_REG,LAKE_P,5,9,34,500,30);
const seaRegion=(rx,ry)=>blobRegion('s',rx,ry,SEA_REG,SEA_P,26,40,37,600,60);

function genChunkV5(cx,cy){
  const x0=cx*WCH,y0=cy*WCH,out=new Uint8Array(WCH*WCH);
  const deps=START_DEPS.slice();
  const fx0=Math.floor((x0-16)/WREG),fx1=Math.floor((x0+WCH+16)/WREG);
  const fy0=Math.floor((y0-16)/WREG),fy1=Math.floor((y0+WCH+16)/WREG);
  for(let ry=fy0;ry<=fy1;ry++)for(let rx=fx0;rx<=fx1;rx++){
    if(rx<0||ry<0)continue;
    regionDeps(rx,ry).forEach(d=>{if(d.forest)deps.push(d);});
  }
  const scan=(REG,mar,fn)=>{
    const a0=Math.floor((x0-mar)/REG),a1=Math.floor((x0+WCH+mar)/REG);
    const b0=Math.floor((y0-mar)/REG),b1=Math.floor((y0+WCH+mar)/REG);
    for(let ry=b0;ry<=b1;ry++)for(let rx=a0;rx<=a1;rx++){
      if(rx<0||ry<0)continue;
      fn(rx,ry).forEach(d=>deps.push(d));
    }
  };
  scan(ORE_REG,16,oreRegion);
  scan(LAKE_REG,16,lakeRegion);
  scan(SEA_REG,64,seaRegion);
  const near=deps.filter(d=>d.cx+d.r*1.3>=x0&&d.cx-d.r*1.3<x0+WCH&&d.cy+d.r*1.3>=y0&&d.cy-d.r*1.3<y0+WCH);
  near.sort((a,b)=>a.ord-b.ord);
  const sx=spawnX(),sy=spawnY();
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
        if(dist<0.6)ch=1;else if(dist<0.85)ch=0.95;else if(dist<1.05)ch=0.65;else if(dist<1.2)ch=0.25;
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

const _genChunk=genChunk;
genChunk=function(cx,cy){
  return WORLD.seed<0?genChunkV5(cx,cy):_genChunk(cx,cy);
};

generateMap=function(){
  underground=[];
  initWorld(((Math.random()*2147483647)|0)|0x80000000,[]);
  const cx=Math.floor(W/2),cy=Math.floor(H/2);
  ensureArea(cx-48,cy-48,cx+48,cy+48);
};

try{
  if(!localStorage.getItem(SAVE_KEY))startGame();
}catch(e){}
})();
