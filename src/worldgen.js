// 6.16 — настройка генерации мира при создании (как в Factorio) + предпросмотр, на главном экране.
// Файл грузится с меткой времени (без кэша), поэтому правки генератора попадают в игру сразу.
// Два генератора (переключатель «Генератор» в панели):
//  • «Шум Перлина» (по умолчанию): вода и лес — по порогу градиентного шума (органичные озёра и рощи), залежи — пятна с неровным краем от шума;
//  • «Пятна»: прежний генератор на основе правил 1.3.05 (жилы по регионам 64×64, озёра 80×80, моря 256×256).
// 6.16: края залежей в режиме «Шум Перлина» сглажены — граница считается по гладкому шуму из 4 октав (без случайной «крапинки» на краю), плотность сдвигает границу.
// Настройки:
//  • Железо, медь, уголь, КАМЕНЬ: частота (сколько залежей), размер, плотность;
//  • Вода: частота и площадь; Лес: частота и размер; Нефть: частота и размер;
//  • Стартовая зона: размер и плотность стартовых залежей.
// Старые миры (без поля genSettings.v=2) генерируются как раньше и не меняются.
// Важно: мир хранит только зерно и настройки, поэтому мир созданный в 6.15 после этой версии в непосещённых местах будет со сглаженными залежами; уже созданные участки остаются как есть только если вы их изменили.
// Ограничение: в сетевой игре гости не получают настройки хоста (у них мир строится по стандартным).
(function(){
'use strict';
if(typeof genChunk!=='function'||typeof initWorld!=='function'||typeof START_DEPS==='undefined'||typeof snapshot!=='function'||typeof restoreSave!=='function'||typeof generateMap!=='function'||typeof TYPE_CODE==='undefined'){
  console.warn('6.16: нет функций генерации — настройки мира выключены');return;
}
const clone=o=>JSON.parse(JSON.stringify(o));
const DEFAULT={v:2,alg:'noise',iron:{f:1,s:1,d:1},copper:{f:1,s:1,d:1},coal:{f:1,s:1,d:1},stone:{f:1,s:1,d:1},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:1,s:1},start:{s:1,d:1}};
const LEGACY=Object.assign(clone(DEFAULT),{v:0});
let GEN=clone(LEGACY),cur=clone(LEGACY);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function norm(s){
  const o=clone(DEFAULT);
  if(!s||typeof s!=='object'){o.v=0;return o;}
  o.v=s.v===2?2:0;
  o.alg=s.alg==='blob'?'blob':'noise';
  for(const k in o){
    if(k==='v'||k==='alg')continue;
    for(const p in o[k]){
      const v=s[k]&&Number(s[k][p]);
      if(Number.isFinite(v))o[k][p]=clamp(v,0,4);
    }
  }
  return o;
}
const BASE_START=START_DEPS.map(d=>({r:d.r,d:d.d}));
const cache2=new Map();
function apply(s){
  GEN=norm(s);
  cache2.clear();
  if(typeof regCache!=='undefined')regCache.clear();
  START_DEPS.forEach((d,i)=>{
    const b=BASE_START[i];
    d.r=b.r;d.d=b.d;
    if(GEN.v!==2||d.forest||d.t==='tree')return;
    d.r=clamp(Math.round(b.r*GEN.start.s),3,14);
    if(d.t!=='water')d.d=clamp(b.d*GEN.start.d,0.2,1);
  });
}
const spawnX=()=>Math.floor(W/2),spawnY=()=>Math.floor(H/2);
const nearSpawn=(cx,cy,lim)=>Math.hypot(cx-spawnX(),cy-spawnY())<lim;
const OIL=()=>{const i=TYPE_NAMES.indexOf('oil');return i>=0?i:6;};

// ——— генератор «пятна» ———
const ORE_REG=64,LAKE_REG=80,SEA_REG=256,MIN_SEP=28;
const ORE_KINDS=[
  {g:'iron',t:'ironOre',ord:0,salt:31,P:.75,r0:7,r1:11},
  {g:'copper',t:'copperOre',ord:1,salt:32,P:.75,r0:7,r1:11},
  {g:'coal',t:'coal',ord:2,salt:33,P:.75,r0:7,r1:11},
  {g:'stone',t:'stone',ord:-1,salt:38,P:.6,r0:5,r1:8}
];
function cnt(exp,rx,ry,salt,j){
  const n=Math.floor(exp+1e-9),fr=exp-n;
  return j<n||(j===n&&hrand(rx,ry,salt+1000*j)<fr);
}
function oreRegion(rx,ry){
  const key='o'+WORLD.seed+','+rx+','+ry;
  let l=cache2.get(key);if(l)return l;
  l=[];
  const placed=[];
  ORE_KINDS.forEach((k,i)=>{
    if(TYPE_CODE[k.t]===undefined)return;
    const g=GEN[k.g],exp=k.P*g.f,nmax=Math.floor(exp+1e-9)+1;
    for(let j=0;j<nmax;j++){
      if(!cnt(exp,rx,ry,310+i,j))continue;
      const sj=100*j;
      const r0=k.r0+Math.floor(hrand(rx,ry,320+i+sj)*(k.r1-k.r0+1));
      const r=clamp(Math.round(r0*g.s),2,18),m=r+3,span=ORE_REG-2*m;
      let best=null,bestD=-1;
      for(let a=0;a<8;a++){
        const cx=rx*ORE_REG+m+Math.floor(hrand(rx,ry,330+i*10+a+sj)*span);
        const cy=ry*ORE_REG+m+Math.floor(hrand(rx,ry,380+i*10+a+sj)*span);
        let md=1e9;
        placed.forEach(p=>{md=Math.min(md,Math.hypot(cx-p.cx,cy-p.cy));});
        if(md>bestD){bestD=md;best={cx,cy};}
        if(md>=MIN_SEP)break;
      }
      if(nearSpawn(best.cx,best.cy,r+36))continue;
      const dn=(0.85+hrand(rx,ry,430+i+sj)*0.15)*g.d;
      const d={t:k.t,ord:k.ord,salt:k.salt,forest:false,r,d:clamp(dn,0.15,1),cx:best.cx,cy:best.cy};
      placed.push(d);l.push(d);
    }
  });
  cache2.set(key,l);
  return l;
}
function blobRegion(tag,rx,ry,REG,P,r0,r1,salt,hs,clear,rmax){
  const key=tag+WORLD.seed+','+rx+','+ry;
  let l=cache2.get(key);if(l)return l;
  l=[];
  const g=GEN.water,exp=P*g.f,nmax=Math.floor(exp+1e-9)+1;
  for(let j=0;j<nmax;j++){
    if(!cnt(exp,rx,ry,hs+7,j))continue;
    const h=hs+10*j;
    const rr=r0+Math.floor(hrand(rx,ry,h+1)*(r1-r0+1));
    const r=clamp(Math.round(rr*g.s),3,rmax),m=r+3,span=Math.max(1,REG-2*m);
    const cx=rx*REG+m+Math.floor(hrand(rx,ry,h+2)*span);
    const cy=ry*REG+m+Math.floor(hrand(rx,ry,h+3)*span);
    if(!nearSpawn(cx,cy,r*1.3+clear))l.push({t:'water',ord:3,salt,forest:false,r,d:1,cx,cy});
  }
  cache2.set(key,l);
  return l;
}
const lakeRegion=(rx,ry)=>blobRegion('l',rx,ry,LAKE_REG,0.6,5,9,34,500,30,22);
const seaRegion=(rx,ry)=>blobRegion('s',rx,ry,SEA_REG,0.35,26,40,37,600,60,70);
function forestRegion(rx,ry){
  const key='f'+WORLD.seed+','+rx+','+ry;
  let l=cache2.get(key);if(l)return l;
  l=[];
  const g=GEN.forest,fe=1.3*g.f,nfBase=Math.floor(fe+1e-9),frF=fe-nfBase;
  for(let j=0;j<=nfBase;j++){
    const exists=j<nfBase||hrand(rx,ry,70+100*(nfBase>0?nfBase-1:0))<frF;
    if(!exists)continue;
    const sj=j<2?0:100*j;
    const r0=5+Math.floor(hrand(rx,ry,71+j+sj)*6);
    const r=clamp(Math.round(r0*g.s),2,18),m=r+3,span=WREG-2*m;
    l.push({t:'tree',ord:10,salt:35+j,forest:true,r,d:1,
      cx:rx*WREG+m+Math.floor(hrand(rx,ry,80+j+sj)*span),cy:ry*WREG+m+Math.floor(hrand(rx,ry,85+j+sj)*span)});
  }
  cache2.set(key,l);
  return l;
}
function addOil(out,cx,cy,x0,y0,sx,sy){
  const o=GEN.oil;
  if(o.f>0&&hrand(cx,cy,901)<Math.min(1,0.16*o.f)){
    const code=OIL();
    const r=clamp(Math.round((4+Math.floor(hrand(cx,cy,902)*4))*o.s),2,12);
    const m=r+1,span=Math.max(1,WCH-2*m);
    const ox=x0+m+Math.floor(hrand(cx,cy,903)*span),oy=y0+m+Math.floor(hrand(cx,cy,904)*span);
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
      const x=ox+dx,y=oy+dy;
      if(x<x0||y<y0||x>=x0+WCH||y>=y0+WCH)continue;
      if(Math.abs(x-sx)<70&&Math.abs(y-sy)<70)continue;
      const d=Math.sqrt(dx*dx+dy*dy);
      if(d>r)continue;
      const i=(y-y0)*WCH+(x-x0);
      if(out[i]===0&&hrand(x,y,905)<(d<r*0.6?0.95:0.5))out[i]=code;
    }
  }
}
function genNew(cx,cy){
  const x0=cx*WCH,y0=cy*WCH,out=new Uint8Array(WCH*WCH);
  const deps=START_DEPS.slice();
  const scan=(REG,mar,fn)=>{
    const a0=Math.floor((x0-mar)/REG),a1=Math.floor((x0+WCH+mar)/REG);
    const b0=Math.floor((y0-mar)/REG),b1=Math.floor((y0+WCH+mar)/REG);
    for(let ry=b0;ry<=b1;ry++)for(let rx=a0;rx<=a1;rx++){
      if(rx<0||ry<0)continue;
      fn(rx,ry).forEach(d=>deps.push(d));
    }
  };
  scan(WREG,16,forestRegion);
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
        if(ch>0&&hrand(x,y,d.salt)<ch)t=TYPE_CODE.tree;
      }else{
        let ch=0;
        if(dist<0.6)ch=1;else if(dist<0.85)ch=0.95;else if(dist<1.05)ch=0.65;else if(dist<1.2)ch=0.25;
        if(ch>0&&hrand(x,y,d.salt)<ch*d.d)t=TYPE_CODE[d.t];
      }
    }
    if(t===0&&hrand(x,y,90)<0.01)t=TYPE_CODE.tree;
    const ddx=x-sx,ddy=y-sy;
    if(ddx*ddx+ddy*ddy<49)t=0;
    out[ly*WCH+lx]=t;
  }
  addOil(out,cx,cy,x0,y0,sx,sy);
  return out;
}

// ——— генератор на шуме Перлина (как в Factorio): вода и лес — по порогу шума, залежи — «пятна» с неровным краем от шума ———
const GX=[1,-1,1,-1,.7071,-.7071,.7071,-.7071],GY=[1,1,-1,-1,.7071,.7071,-.7071,-.7071];
function perlin(x,y,salt){
  const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0;
  const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  let k=(hrand(x0,y0,salt)*8)|0;const n00=GX[k]*fx+GY[k]*fy;
  k=(hrand(x0+1,y0,salt)*8)|0;const n10=GX[k]*(fx-1)+GY[k]*fy;
  k=(hrand(x0,y0+1,salt)*8)|0;const n01=GX[k]*fx+GY[k]*(fy-1);
  k=(hrand(x0+1,y0+1,salt)*8)|0;const n11=GX[k]*(fx-1)+GY[k]*(fy-1);
  const a=n00+u*(n10-n00),b=n01+u*(n11-n01);
  return a+v*(b-a);
}
function fbm(x,y,salt,oct){
  let a=1,f=1,sum=0,nn=0;
  for(let o=0;o<oct;o++){sum+=a*perlin(x*f,y*f,salt+o*17);nn+=a;a*=0.5;f*=2;}
  return sum/nn;
}
const ORE_OCT=4;
const QT={};
function qthr(oct,p){
  let tab=QT[oct];
  if(!tab){
    const arr=[];
    for(let j=0;j<150;j++)for(let i=0;i<150;i++)arr.push(fbm(i*0.53+0.17,j*0.53+0.31,9999,oct));
    arr.sort((a,b)=>a-b);
    tab=[];
    for(let q=0;q<=1000;q++)tab.push(arr[Math.min(arr.length-1,Math.floor(q/1000*(arr.length-1)))]);
    QT[oct]=tab;
  }
  return tab[clamp(Math.round((1-p)*1000),0,1000)];
}
function genNoise(cx,cy){
  const x0=cx*WCH,y0=cy*WCH,out=new Uint8Array(WCH*WCH);
  const sx=spawnX(),sy=spawnY();
  const deps=START_DEPS.slice();
  const a0=Math.floor((x0-16)/ORE_REG),a1=Math.floor((x0+WCH+16)/ORE_REG);
  const b0=Math.floor((y0-16)/ORE_REG),b1=Math.floor((y0+WCH+16)/ORE_REG);
  for(let ry=b0;ry<=b1;ry++)for(let rx=a0;rx<=a1;rx++){
    if(rx<0||ry<0)continue;
    oreRegion(rx,ry).forEach(d=>deps.push(d));
  }
  const near=deps.filter(d=>d.cx+d.r*1.7>=x0&&d.cx-d.r*1.7<x0+WCH&&d.cy+d.r*1.7>=y0&&d.cy-d.r*1.7<y0+WCH);
  near.sort((a,b)=>a.ord-b.ord);
  const gw=GEN.water,gf=GEN.forest;
  const pW=clamp(0.055*gw.f,0,0.75),pF=clamp(0.14*gf.f,0,0.8);
  const lw=Math.max(20,72*Math.pow(Math.max(gw.s,0.05),0.6)),lf=Math.max(14,40*Math.pow(Math.max(gf.s,0.05),0.6));
  const tW=pW>0?qthr(4,pW):9,tF=pF>0?qthr(3,pF):9;
  const tFhi=pF>0?qthr(3,pF*0.25):9;
  const WATER=TYPE_CODE.water,TREE=TYPE_CODE.tree;
  for(let ly=0;ly<WCH;ly++)for(let lx=0;lx<WCH;lx++){
    const x=x0+lx,y=y0+ly;
    const ddx=x-sx,ddy=y-sy,dsp=Math.sqrt(ddx*ddx+ddy*ddy);
    let t=0;
    for(const d of near){
      const dxr=x-d.cx;
      if(dxr>d.r*1.6||dxr<-d.r*1.6)continue;
      const dyr=y-d.cy;
      if(dyr>d.r*1.6||dyr<-d.r*1.6)continue;
      let dist=Math.sqrt(dxr*dxr+dyr*dyr)/d.r;
      if(d.forest){
        if(t!==0)continue;
        dist=dist/0.9;
        const ch=dist<0.7?0.92:(dist<1?0.6:(dist<1.2?0.2:0));
        if(ch>0&&hrand(x,y,d.salt)<ch)t=TREE;
      }else{
        if(d.t==='water'){
          let ch=0;
          if(dist<0.85)ch=1;else if(dist<1.05)ch=(1.05-dist)/0.2;
          if(ch>0&&hrand(x,y,d.salt)<ch*d.d)t=TYPE_CODE[d.t];
        }else{
          const pn=fbm(x*0.06,y*0.06,7000+d.salt,ORE_OCT)*1.7;
          const score=(1.04-dist)+0.5*pn-(1-d.d)*0.8;
          if(score>0)t=TYPE_CODE[d.t];
        }
      }
    }
    if(t===0&&dsp>26&&pF>0){
      const n=fbm(x/lf,y/lf,3001,3);
      if(n>tF){
        const r=clamp((n-tF)/Math.max(1e-6,tFhi-tF),0,1);
        if(hrand(x,y,35)<0.35+0.6*r)t=TREE;
      }
    }
    if(dsp>34&&pW>0){
      if(fbm(x/lw,y/lw,2001,4)>tW)t=WATER;
    }
    if(t===0&&hrand(x,y,90)<0.01)t=TREE;
    if(dsp*dsp<49)t=0;
    out[ly*WCH+lx]=t;
  }
  addOil(out,cx,cy,x0,y0,sx,sy);
  return out;
}
const _gen=genChunk;
genChunk=function(cx,cy){
  if(GEN.v===2)return GEN.alg==='blob'?genNew(cx,cy):genNoise(cx,cy);
  return _gen.apply(this,arguments);
};

// ——— настройки живут вместе с миром ———
const _snap=snapshot;
snapshot=function(){const s=_snap.apply(this,arguments);s.genSettings=clone(cur);return s;};
const _rs=restoreSave;
restoreSave=function(d){
  const prev=clone(cur),g=norm(d&&d.genSettings);
  cur=clone(g);apply(g);
  try{return _rs.apply(this,arguments);}
  catch(e){cur=prev;apply(prev);throw e;}
};
const _gm=generateMap;
generateMap=function(){
  const n=window.__mfGenNext;
  window.__mfGenNext=null;
  if(n){
    cur=clone(norm(Object.assign({},n.settings,{v:2})));apply(cur);
    underground=[];
    initWorld(((n.seed|0)|0x80000000)|0,[]);
    const cx=Math.floor(W/2),cy=Math.floor(H/2);
    ensureArea(cx-48,cy-48,cx+48,cy+48);
    return;
  }
  cur=clone(LEGACY);apply(cur);
  return _gm.apply(this,arguments);
};

// мир, загруженный при открытии страницы до этого патча, строился стандартно — пересоздаём с его настройками
try{
  const raw=localStorage.getItem('mini-factorio-save-v1');
  if(raw&&raw.indexOf('"genSettings"')>=0){
    const d=JSON.parse(raw),g=norm(d.genSettings);
    if(g.v===2){
      cur=clone(g);apply(g);
      initWorld(WORLD.seed,worldDeltas());
      ensureView();
    }
  }
}catch(e){console.warn('6.16: применение настроек загруженного мира',e);}

// ——— предпросмотр ———
const PV={chunks:12};
const COLN={ground:[74,72,56],water:[45,111,168],ironOre:[110,140,200],copperOre:[214,122,58],coal:[32,34,37],tree:[46,107,52],oil:[150,60,150],stone:[205,205,195]};
function preview(canvas,seed,settings){
  const size=PV.chunks*WCH,ctx2=canvas.getContext('2d');
  const img=ctx2.createImageData(size,size),data=img.data;
  const oldSeed=WORLD.seed,prev=clone(cur);
  const sx=spawnX(),sy=spawnY(),bx=sx-size/2,by=sy-size/2;
  const stats={iron:0,copper:0,coal:0,stone:0,water:0,tree:0,oil:0};
  const nameStat={ironOre:'iron',copperOre:'copper',coal:'coal',stone:'stone',water:'water',tree:'tree',oil:'oil'};
  try{
    WORLD.seed=(((seed|0)|0x80000000)|0);
    apply(Object.assign({},settings,{v:2}));
    for(let cy=0;cy<PV.chunks;cy++)for(let cx=0;cx<PV.chunks;cx++){
      const gx=Math.floor(bx/WCH)+cx,gy=Math.floor(by/WCH)+cy;
      const codes=genChunk(gx,gy);
      for(let ly=0;ly<WCH;ly++)for(let lx=0;lx<WCH;lx++){
        const nm=TYPE_NAMES[codes[ly*WCH+lx]]||'ground',col=COLN[nm]||COLN.ground;
        const px=(cx*WCH+lx),py=(cy*WCH+ly),o=(py*size+px)*4;
        data[o]=col[0];data[o+1]=col[1];data[o+2]=col[2];data[o+3]=255;
        const sk=nameStat[nm];if(sk)stats[sk]++;
      }
    }
  }finally{
    WORLD.seed=oldSeed;
    cur=prev;apply(prev);
  }
  canvas.width=size;canvas.height=size;
  ctx2.putImageData(img,0,0);
  ctx2.strokeStyle='#ffffff';ctx2.lineWidth=2;
  ctx2.beginPath();ctx2.moveTo(size/2-8,size/2);ctx2.lineTo(size/2+8,size/2);ctx2.moveTo(size/2,size/2-8);ctx2.lineTo(size/2,size/2+8);ctx2.stroke();
  ctx2.strokeRect(size/2-0.5-6,size/2-0.5-6,13,13);
  return stats;
}

const el=(t,css,txt)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
const SL={
  iron:['Железо',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  copper:['Медь',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  coal:['Уголь',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  stone:['Камень',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  water:['Вода',[['f','Частота',0,300],['s','Площадь',30,300]]],
  forest:['Лес',[['f','Частота',0,300],['s','Размер',30,300]]],
  oil:['Нефть',[['f','Частота',0,300],['s','Размер',30,300]]],
  start:['Стартовая зона',[['s','Размер залежей',50,200],['d','Плотность',30,120]]]
};
const mk=(o,w,f,oil,st,x)=>({v:2,iron:{f:o[0],s:o[1],d:o[2]},copper:{f:o[0],s:o[1],d:o[2]},coal:{f:o[0],s:o[1],d:o[2]},stone:{f:o[0],s:o[1],d:o[2]},water:{f:w[0],s:w[1]},forest:{f:f[0],s:f[1]},oil:{f:oil[0],s:oil[1]},start:{s:st[0],d:st[1]}});
const PRESETS={
  'Стандарт':DEFAULT,
  'Богатый мир':mk([1.5,1.5,1.2],[1,1],[1,1],[1.5,1.3],[1.5,1.2]),
  'Бедный мир':mk([.6,.6,.6],[1,1],[1,1],[.6,.7],[.7,.7]),
  'Много воды':mk([1,1,1],[2.2,1.8],[1,1],[1,1],[1,1]),
  'Пустыня':mk([1,1,1],[.2,.7],[.3,.6],[1.2,1],[1,1]),
  'Редкие гиганты':mk([.4,2.2,1],[1,1],[1,1],[1,1],[1.2,1]),
  'Без нефти':mk([1,1,1],[1,1],[1,1],[0,1],[1,1])
};
let overlay=null;
function build(box,inline,defaultName,onClose){
  box.textContent='';
  box.appendChild(el('h3','color:#7fd4ff;margin:0 0 10px','🌍 Создание мира'+(inline?' — настройка генерации':'')));
  const body=el('div','display:flex;gap:14px;flex-wrap:wrap');
  const left=el('div','flex:1 1 360px;min-width:300px'),right=el('div','flex:0 1 400px;min-width:280px');
  const row1=el('div','display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap');
  const name=document.createElement('input');name.value=defaultName||'Новый мир';name.maxLength=40;name.style.cssText='flex:1;min-width:140px;padding:6px;border-radius:6px;border:1px solid #33566e;background:#0b141c;color:#fff';
  row1.append(el('span','font-size:13px','Название'),name);
  const row2=el('div','display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap');
  const seedIn=document.createElement('input');seedIn.type='number';seedIn.value=String((Math.random()*2147483647)|0);seedIn.style.cssText='flex:1;min-width:140px;padding:6px;border-radius:6px;border:1px solid #33566e;background:#0b141c;color:#fff';
  const dice=el('button','padding:6px 10px;border:none;border-radius:6px;background:#126ea5;color:#fff;cursor:pointer','🎲');
  row2.append(el('span','font-size:13px','Зерно'),seedIn,dice);
  const row3=el('div','display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap');
  const sel=document.createElement('select');sel.style.cssText='flex:1;padding:6px;border-radius:6px;border:1px solid #33566e;background:#0b141c;color:#fff';
  Object.keys(PRESETS).forEach(k=>{const op=document.createElement('option');op.value=k;op.textContent=k;sel.appendChild(op);});
  row3.append(el('span','font-size:13px','Пресет'),sel);
  const row4=el('div','display:flex;gap:6px;align-items:center;margin-bottom:8px;flex-wrap:wrap');
  const algSel=document.createElement('select');algSel.style.cssText='flex:1;padding:6px;border-radius:6px;border:1px solid #33566e;background:#0b141c;color:#fff';
  [['noise','Шум Перлина (органичная карта)'],['blob','Пятна (как раньше)']].forEach(([v,t])=>{const op=document.createElement('option');op.value=v;op.textContent=t;algSel.appendChild(op);});
  algSel.onchange=()=>draw();
  row4.append(el('span','font-size:13px','Генератор'),algSel);
  left.append(row1,row2,row3,row4);
  const inputs={},valEls={};
  let timer=null;
  const redraw=()=>{clearTimeout(timer);timer=setTimeout(draw,120);};
  Object.keys(SL).forEach(k=>{
    const sec=el('div','margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
    sec.appendChild(el('div','font-weight:bold;color:#ffd166;font-size:13px;margin-bottom:3px',SL[k][0]));
    SL[k][1].forEach(([p,label,mn,mx])=>{
      const r=el('div','display:flex;align-items:center;gap:6px;font-size:12px;margin:2px 0');
      const lab=el('span','width:110px;color:#9fb8c9',label);
      const inp=document.createElement('input');inp.type='range';inp.min=mn;inp.max=mx;inp.step=10;inp.value=100;inp.style.cssText='flex:1;min-width:0';
      const vv=el('span','width:46px;text-align:right;color:#8fe3ff','100%');
      inp.oninput=()=>{vv.textContent=inp.value+'%';redraw();};
      inputs[k+'.'+p]=inp;valEls[k+'.'+p]=vv;
      r.append(lab,inp,vv);sec.appendChild(r);
    });
    left.appendChild(sec);
  });
  function read(){
    const s=clone(DEFAULT);s.v=2;s.alg=algSel.value;
    Object.keys(SL).forEach(k=>SL[k][1].forEach(([p])=>{s[k][p]=Number(inputs[k+'.'+p].value)/100;}));
    return s;
  }
  function write(s){
    s=norm(Object.assign({},s,{v:2,alg:algSel.value}));
    Object.keys(SL).forEach(k=>SL[k][1].forEach(([p])=>{
      const i=inputs[k+'.'+p];i.value=Math.round(s[k][p]*100/10)*10;valEls[k+'.'+p].textContent=i.value+'%';
    }));
  }
  sel.onchange=()=>{write(PRESETS[sel.value]);draw();};
  dice.onclick=()=>{seedIn.value=String((Math.random()*2147483647)|0);draw();};
  seedIn.oninput=redraw;
  const cv=document.createElement('canvas');cv.width=cv.height=PV.chunks*WCH;cv.style.cssText='width:100%;max-width:400px;aspect-ratio:1;image-rendering:pixelated;border:1px solid #33566e;border-radius:8px;background:#000';
  const info=el('div','font-size:12px;color:#9fb8c9;margin:6px 0;line-height:1.5');
  const leg=el('div','display:flex;flex-wrap:wrap;gap:8px;font-size:11px;margin-bottom:8px');
  [['Железо','#6e8cc8'],['Медь','#d67a3a'],['Уголь','#202225'],['Камень','#cdcdc3'],['Вода','#2d6fa8'],['Лес','#2e6b34'],['Нефть','#963c96']].forEach(([n,c])=>{
    const s=el('span','display:inline-flex;align-items:center;gap:4px');
    s.append(el('i','display:inline-block;width:10px;height:10px;background:'+c+';border:1px solid #fff4'),document.createTextNode(n));leg.appendChild(s);
  });
  function draw(){
    const seed=parseInt(seedIn.value,10)||0;
    let st;
    try{st=preview(cv,seed,read());}catch(e){info.textContent='Ошибка предпросмотра: '+e.message;return;}
    const tot=PV.chunks*WCH*PV.chunks*WCH,pc=v=>(v/tot*100).toFixed(1)+'%';
    info.textContent='Предпросмотр '+PV.chunks*WCH+'×'+PV.chunks*WCH+' клеток вокруг старта (белый крест). Железо '+pc(st.iron)+' · медь '+pc(st.copper)+' · уголь '+pc(st.coal)+' · камень '+pc(st.stone)+' · вода '+pc(st.water)+' · лес '+pc(st.tree)+' · нефть '+pc(st.oil);
  }
  right.append(cv,info,leg);
  const btns=el('div','display:flex;gap:8px;margin-top:8px;flex-wrap:wrap');
  const ok=el('button','flex:1;padding:12px 14px;border:none;border-radius:8px;background:#2f8a35;color:#fff;font-size:15px;cursor:pointer;font-weight:bold','✔ Создать мир');
  btns.appendChild(ok);
  if(!inline){
    const cancel=el('button','padding:10px 14px;border:none;border-radius:8px;background:#7a3410;color:#fff;font-size:14px;cursor:pointer','Отмена');
    cancel.onclick=()=>{if(onClose)onClose();};
    btns.appendChild(cancel);
  }
  right.appendChild(btns);
  body.append(left,right);box.appendChild(body);
  ok.onclick=async()=>{
    const nm=(name.value||'').trim()||'Новый мир';
    const seed=parseInt(seedIn.value,10)||((Math.random()*2147483647)|0);
    window.__mfGenNext={seed,settings:norm(read())};
    if(onClose)onClose();
    let done=false;
    try{done=window.__mfWorlds&&window.__mfWorlds.createWorld(nm);}catch(e){alert('Не удалось создать мир: '+e.message);}
    window.__mfGenNext=null;
    if(done){
      try{if(window.__mfIDB)await window.__mfIDB.flush();}catch(e){}
      setTimeout(()=>location.reload(),700);
    }
  };
  write(DEFAULT);
  draw();
  return {focus:()=>{try{name.focus();name.select();}catch(e){}}};
}
function openDialog(defaultName){
  if(overlay){overlay.remove();overlay=null;}
  const o=el('div','position:fixed;inset:0;z-index:300;background:rgba(3,10,16,.86);display:flex;align-items:center;justify-content:center;padding:8px');
  const box=el('div','background:#12202b;border:2px solid #7fd4ff;border-radius:14px;max-width:980px;width:100%;max-height:96vh;overflow:auto;padding:14px;color:#e8f1ff;font-family:Arial,sans-serif');
  o.appendChild(box);document.body.appendChild(o);overlay=o;
  ['mousedown','touchstart','pointerdown','keydown'].forEach(ev=>o.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  build(box,false,defaultName,()=>{o.remove();overlay=null;});
}
// то же самое прямо на главном экране
let inlineApi=null;
function mountInline(){
  const start=document.getElementById('startScreen');
  if(!start)return null;
  let box=document.getElementById('mfGenInline');
  if(!box){
    box=el('div','flex:none;width:min(980px,96vw);box-sizing:border-box;background:rgba(10,20,30,.82);border:1px solid #33566e;border-radius:12px;padding:12px;text-align:left;color:#e8f1ff');
    box.id='mfGenInline';
    const wb=document.getElementById('worldBox');
    if(wb&&wb.parentNode===start)start.insertBefore(box,wb.nextSibling);else start.appendChild(box);
    inlineApi=build(box,true,'Мир '+(Math.floor(Math.random()*900)+100),null);
  }
  return box;
}
function goToGenerator(){
  const start=document.getElementById('startScreen');
  if(start)start.style.display='flex';
  const m=document.getElementById('menuPanel');if(m)m.classList.remove('open');
  const box=mountInline();
  if(!box){openDialog('Мир '+(Math.floor(Math.random()*900)+100));return;}
  try{box.scrollIntoView({behavior:'smooth',block:'start'});if(inlineApi)inlineApi.focus();}catch(e){}
}

// ——— подмена кнопок «Новый мир» ———
function hook(){
  const targets=[];
  const sb=document.getElementById('startBtn');if(sb)targets.push(sb);
  document.querySelectorAll('#worldBox button').forEach(b=>{if(/Новый мир/.test(b.textContent))targets.push(b);});
  targets.forEach(b=>{
    if(b.dataset.mfGen)return;
    const c=b.cloneNode(true);c.dataset.mfGen='1';
    c.onclick=e=>{if(e){e.preventDefault();e.stopPropagation();}goToGenerator();};
    b.replaceWith(c);
  });
  mountInline();
  return targets.length;
}
hook();
window.__mfWorldGen={DEFAULT,apply,norm,preview,openDialog,goToGenerator,get current(){return clone(cur);},presets:PRESETS};
})();
