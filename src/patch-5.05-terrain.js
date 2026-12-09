// 5.05 (местность) — синхронизация местности в сетевой игре: срубленные деревья, добытые и изменённые клетки руды/земли.
// Работает поверх API window.__mfNet (patch-5.04.js). Раньше срубленный другим игроком лес оставался у тебя на месте,
// а если клетка была за кадром (чанк не создан), её изменение терялось насовсем.
// 1) Перед рубкой и проверкой постройки нужный чанк создаётся принудительно, поэтому чужие действия в далёких местах не теряются.
// 2) Хост раз в секунду (только если что-то изменилось и при входе нового игрока) шлёт список отличий мира от seed — тот же формат, что в сохранении.
// 3) Гость применяет список: клетки с отличиями меняются, лишние локальные отличия откатываются к seed. Клетки, которые гость сам менял
//    менее 2.5 с назад, пропускаются, чтобы не мигали. Каменный пол отдельно не сверяется (он идёт через обычные действия постройки).
(function(){
'use strict';
const N=window.__mfNet;
if(!N||typeof ensureArea!=='function'||typeof worldDeltas!=='function'||typeof WORLD==='undefined'||typeof TYPE_NAMES==='undefined'){console.warn('5.05: нет сетевого API или функций мира, синхронизации местности не будет');return;}
const isInt=Number.isInteger;
const inW=(x,y)=>isInt(x)&&isInt(y)&&x>=0&&y>=0&&x<W&&y<H;
const recent=new Map();
const mark=(x,y)=>{recent.set(y*W+x,performance.now());if(recent.size>5000){const lim=performance.now()-5000;recent.forEach((t,k)=>{if(t<lim)recent.delete(k);});}};
const fresh=(key,now)=>(recent.get(key)||0)>now-2500;

if(typeof chopTree==='function'){
  const _ct=chopTree;
  chopTree=function(x,y){
    if(inW(x,y)){ensureArea(x,y,x,y);mark(x,y);}
    return _ct.apply(this,arguments);
  };
}
if(typeof canPlace==='function'){
  const _cp=canPlace;
  canPlace=function(t,x,y){
    if(inW(x,y))ensureArea(x-3,y-3,x+3,y+3);
    return _cp.apply(this,arguments);
  };
}
if(typeof setTile==='function'){
  const _st=setTile;
  setTile=function(x,y){
    if(inW(x,y))mark(x,y);
    return _st.apply(this,arguments);
  };
}

function setCode(x,y,c){
  const cx=Math.floor(x/WCH),cy=Math.floor(y/WCH),key=cy*WCK+cx;
  if(WORLD.gen.has(key)){
    const row=grid[y],cell=row&&row[x];
    if(cell)cell.type=TYPE_NAMES[c];
  }else{
    let a=WORLD.pending.get(key);
    if(!a){a=[];WORLD.pending.set(key,a);}
    const lx=x-cx*WCH,ly=y-cy*WCH;
    for(let i=0;i<a.length;i+=3)if(a[i]===lx&&a[i+1]===ly){a[i+2]=c;return;}
    a.push(lx,ly,c);
  }
}
function revert(x,y){
  const cx=Math.floor(x/WCH),cy=Math.floor(y/WCH),key=cy*WCK+cx,lx=x-cx*WCH,ly=y-cy*WCH;
  if(WORLD.gen.has(key)){
    const o=WORLD.orig.get(key),row=grid[y],cell=row&&row[x];
    if(o&&cell)cell.type=TYPE_NAMES[o[ly*WCH+lx]];
  }else{
    const a=WORLD.pending.get(key);
    if(a)for(let i=0;i<a.length;i+=3)if(a[i]===lx&&a[i+1]===ly){a.splice(i,3);break;}
  }
}
function applyTerrain(d){
  if(d.length%3!==0)return;
  const now=performance.now(),want=new Map(),have=new Map();
  for(let i=0;i<d.length;i+=3){
    const x=d[i],y=d[i+1],c=d[i+2];
    if(!inW(x,y)||!isInt(c)||!TYPE_NAMES[c])continue;
    want.set(y*W+x,c);
  }
  let mine=[];
  try{mine=worldDeltas();}catch(e){}
  for(let i=0;i<mine.length;i+=3)have.set(mine[i+1]*W+mine[i],mine[i+2]);
  want.forEach((c,key)=>{
    if(have.get(key)===c||fresh(key,now))return;
    const x=key%W;setCode(x,(key-x)/W,c);
  });
  have.forEach((c,key)=>{
    if(want.has(key)||fresh(key,now))return;
    const x=key%W;revert(x,(key-x)/W);
  });
}

// хост: отправка
let sid=0,lastSig=0,force=false,lastPl=1;
N.onState(s=>{if(s.players!==lastPl){lastPl=s.players;force=true;}});
function sig(d){let h=d.length|0;for(let i=0;i<d.length;i++)h=(Math.imul(h,31)+d[i])|0;return h;}
setInterval(()=>{
  try{
    if(N.role()!=='host'||N.players()<2)return;
    const d=worldDeltas(),s=sig(d);
    if(!force&&s===lastSig)return;
    force=false;lastSig=s;
    const id=++sid,per=15000,n=Math.max(1,Math.ceil(d.length/per));
    for(let i=0;i<n;i++)setTimeout(()=>N.msg('terr',{s:id,i,n,d:d.slice(i*per,(i+1)*per)}),i*25);
  }catch(e){console.warn('5.05 send',e);}
},1000);

// гость: приём
const parts=new Map();
let lastS=0,lastFrom='';
const isHost=id=>{try{const p=N.presence()[id];return !!(p&&p.some&&p.some(m=>m.role==='host'));}catch(e){return false;}};
N.onMsg('terr',(from,m)=>{
  if(N.role()!=='guest'||!N.joined()||!m||!isInt(m.s)||!isInt(m.i)||!isInt(m.n)||m.n<1||m.n>200||m.i<0||m.i>=m.n||!Array.isArray(m.d)||!isHost(from))return;
  if(from!==lastFrom){lastFrom=from;lastS=0;}
  if(m.s<=lastS)return;
  const key=from+':'+m.s;
  let p=parts.get(key);
  if(!p){p={n:m.n,a:[],got:0};parts.set(key,p);if(parts.size>4)parts.delete(parts.keys().next().value);}
  if(p.a[m.i]===undefined){p.a[m.i]=m.d;p.got++;}
  if(p.got!==p.n)return;
  parts.delete(key);
  lastS=m.s;
  try{applyTerrain(Array.prototype.concat.apply([],p.a));}catch(e){console.warn('5.05 apply',e);}
});
})();
