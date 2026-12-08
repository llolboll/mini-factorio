// 1.4.12 — быстрые жидкости и электричество (без изменения правил игры).
// Что было медленно:
//   • updateFluid (и обёртки нефти/чёрной науки поверх неё) 3–4 раза за тик обходили ВСЕ здания, включая тысячи конвейеров, ради нескольких машин;
//   • rebuildPipes и rebuildPower пересобирались при ЛЮБОЙ постановке/сносе здания (даже конвейера), а rebuildPower к тому же сравнивал все пары столбов (O(n²)) и искал покрытие перебором всех столбов для каждой машины.
// Что теперь:
//   • во время updateFluid обход зданий идёт только по машинам (конвейеры, подземные конвейеры, манипуляторы, разделители и столбы пропускаются); массив зданий не подменяется, снос/постановка работают как раньше;
//   • rebuildPipes и rebuildPower пропускаются, если не изменились сами трубы/машины (для электричества — столбы, турбины и потребители, дальность провода и зона столба);
//   • rebuildPower (если он исходный) считает связи столбов и покрытие через сетку — результат тот же, что у исходной версии (в том числе порядок связей при равных расстояниях).
// Выключить для сравнения: в консоли window.__mfFastPF=false (включить обратно: true). Что включилось: window.__mfPFOpt.
(function(){
'use strict';
const need=['updateFluid','rebuildPipes','rebuildPower','addBuilding','removeBuilding'];
for(const n of need){if(typeof window[n]!=='function'){console.warn('1.4.12: не найдена функция '+n+' — оптимизация жидкостей и электричества выключена');return;}}
const info=window.__mfPFOpt={fluidList:false,pipesSkip:false,powerSkip:false,powerGrid:false};
window.__mfFastPF=true;
const on=()=>window.__mfFastPF!==false;
const has=(f,s)=>f.toString().indexOf(s)>=0;

const ids=new WeakMap();let nextId=1;
const idOf=o=>{let i=ids.get(o);if(i===undefined){i=nextId++;ids.set(o,i);}return i;};
const mix=(h,v)=>(Math.imul(h,31)+v)|0;

// ——— список машин (всё, кроме конвейеров, манипуляторов, разделителей, труб и столбов) ———
const SKIP_FLUID={belt:1,ubelt:1,inserter:1,splitter:1,pipe:1,pole:1};
let ver=0;
const _add=addBuilding,_rem=removeBuilding;
addBuilding=function(){const r=_add.apply(this,arguments);ver++;return r;};
removeBuilding=function(){const r=_rem.apply(this,arguments);ver++;return r;};
let mB=null,mLen=-1,mVer=-1,mTick=-1,machines=[];
function machineList(){
  if(mB===buildings&&mLen===buildings.length&&mVer===ver&&tick>=mTick&&tick-mTick<30)return machines;
  const out=[];
  for(let i=0;i<buildings.length;i++){const b=buildings[i];if(SKIP_FLUID[b.type]!==1)out.push(b);}
  machines=out;mB=buildings;mLen=buildings.length;mVer=ver;mTick=tick;
  return machines;
}
const _uf=updateFluid;
updateFluid=function(){
  if(!on()||pipeDirty)return _uf.apply(this,arguments);
  const arr=buildings,list=machineList();
  arr.forEach=function(cb,thisArg){for(let i=0;i<list.length;i++)cb.call(thisArg,list[i],i,list);};
  try{return _uf.apply(this,arguments);}
  finally{delete arr.forEach;}
};
info.fluidList=true;

// ——— трубы: пропуск пересборки, если трубы/машины не менялись ———
let pipeSigLast=null;
function pipeSig(){
  let a=0,b=0,n=0;
  for(let i=0;i<buildings.length;i++){
    const o=buildings[i];
    if(SKIP_FLUID[o.type]===1&&o.type!=='pipe')continue;
    n++;a=mix(a,idOf(o));b=mix(b,o.x*7919+o.y*104729+(o.w||1)*17+(o.h||1));
  }
  for(let i=0;i<underground.length;i++){const o=underground[i];n++;a=mix(a,idOf(o));b=mix(b,o.x*7919+o.y*104729);}
  return n+':'+a+':'+b;
}
const _rp=rebuildPipes;
rebuildPipes=function(){
  if(!on()){pipeSigLast=null;return _rp.apply(this,arguments);}
  const s=pipeSig();
  if(s===pipeSigLast)return;
  const r=_rp.apply(this,arguments);
  pipeSigLast=s;
  return r;
};
info.pipesSkip=true;

// ——— электричество ———
const baseRb=has(rebuildPower,"const poles=buildings.filter(b=>b.type==='pole')")&&has(rebuildPower,'needsPower(b)')&&has(rebuildPower,'degree[i]>=4')&&has(rebuildPower,'pairs.sort((a,b)=>a[2]-b[2])');
if(baseRb&&typeof needsPower==='function'){
  const _rb=rebuildPower;
  let powerSigLast=null;
  const powerSig=()=>{
    let a=0,b=0,n=0;
    for(let i=0;i<buildings.length;i++){
      const o=buildings[i];
      if(o.type==='pole'||o.type==='turbine'||needsPower(o)){n++;a=mix(a,idOf(o));b=mix(b,o.x*7919+o.y*104729+(o.w||1)*17+(o.h||1));}
    }
    return n+':'+a+':'+b+':'+WIRE_RANGE+':'+COVER_R;
  };
  function rebuildPowerFast(){
    const poles=[];
    for(let i=0;i<buildings.length;i++)if(buildings[i].type==='pole')poles.push(buildings[i]);
    const n=poles.length,par=new Array(n),degree=new Array(n);
    for(let i=0;i<n;i++){par[i]=i;degree[i]=0;}
    const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
    powerLinks=[];
    const G=Math.max(1,WIRE_RANGE),grid=new Map();
    const ck=(cx,cy)=>cx*131072+cy;
    for(let i=0;i<n;i++){
      const p=poles[i],k=ck(Math.floor(p.x/G),Math.floor(p.y/G));
      let a=grid.get(k);if(!a){a=[];grid.set(k,a);}a.push(i);
    }
    const pairs=[];
    for(let i=0;i<n;i++){
      const p=poles[i],cx=Math.floor(p.x/G),cy=Math.floor(p.y/G);
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
        const a=grid.get(ck(cx+dx,cy+dy));if(!a)continue;
        for(let t=0;t<a.length;t++){
          const j=a[t];if(j<=i)continue;
          const q=poles[j],d=Math.hypot(p.x-q.x,p.y-q.y);
          if(d<=WIRE_RANGE)pairs.push([i,j,d]);
        }
      }
    }
    pairs.sort((a,b)=>(a[2]-b[2])||(a[0]-b[0])||(a[1]-b[1]));
    for(const[i,j]of pairs){
      if(degree[i]>=4||degree[j]>=4)continue;
      powerLinks.push([poles[i],poles[j]]);
      degree[i]++;degree[j]++;
      par[find(i)]=find(j);
    }
    for(let i=0;i<n;i++)poles[i].net=find(i);
    const cover=b=>{
      const x0=b.x-COVER_R,x1=b.x+b.w-1+COVER_R,y0=b.y-COVER_R,y1=b.y+b.h-1+COVER_R;
      const idxs=[];
      for(let cx=Math.floor(x0/G);cx<=Math.floor(x1/G);cx++)for(let cy=Math.floor(y0/G);cy<=Math.floor(y1/G);cy++){
        const a=grid.get(ck(cx,cy));if(!a)continue;
        for(let t=0;t<a.length;t++){const p=poles[a[t]];if(p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1)idxs.push(a[t]);}
      }
      idxs.sort((u,v)=>u-v);
      const set=new Set();
      for(let t=0;t<idxs.length;t++)set.add(poles[idxs[t]].net);
      return [...set];
    };
    const gens=new Set();
    for(let i=0;i<buildings.length;i++){
      const b=buildings[i];
      if(b.type==='turbine'){b.pnets=cover(b);b.connected=b.pnets.length>0;b.pnets.forEach(m=>gens.add(m));}
      else if(needsPower(b))b.pnets=cover(b);
    }
    for(let i=0;i<buildings.length;i++){const b=buildings[i];if(needsPower(b))b.powered=b.pnets.some(m=>gens.has(m));}
  }
  rebuildPower=function(){
    if(!on()){powerSigLast=null;return _rb.apply(this,arguments);}
    const s=powerSig();
    if(s===powerSigLast)return;
    rebuildPowerFast();
    powerSigLast=s;
  };
  info.powerSkip=true;info.powerGrid=true;
}else console.warn('1.4.12: rebuildPower изменён другим патчем — электричество оставлено как есть');
})();
