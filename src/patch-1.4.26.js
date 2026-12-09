// 1.4.26 — каменная жила: рисуется чанками как остальные руды (без лагов и просветов между клетками).
// Раньше клетки камня рисовались поштучно «прежней» функцией: дробные координаты давали щели на границах клеток, а каждая клетка стоила отдельных вызовов рисования.
// Теперь камень кэшируется в чанки 16×16 (один drawImage на чанк) с тем же округлением границ, что и у земли из 1.4.13; текстура — песок и серые обломки, как у других руд.
// Выключить для сравнения: window.__mfStoneFast=false.
(function(){
'use strict';
if(typeof drawTerrain!=='function'||typeof draw!=='function'||typeof TYPE_NAMES==='undefined'){console.warn('1.4.26: нет drawTerrain/draw/TYPE_NAMES — патч камня выключен');return;}
const SN=TYPE_NAMES.find(n=>/stone/i.test(n));
if(!SN){console.warn('1.4.26: тип камня не найден в TYPE_NAMES — патч выключен');return;}
window.__mfStoneFast=true;
const CT=16,CS=CT*S;
const BASE={ground:1,tree:1,ironOre:1,copperOre:1,coal:1};
const chunks=new Map();
let fid=0,seq=0,sc=1,cap=80,lodFrame=-1;
const _d=draw;
draw=function(){fid++;return _d.apply(this,arguments);};
const lodScale=()=>zoom>=0.8?1:(zoom>=0.4?0.5:0.25);
function setLod(){
  const s=lodScale();
  if(s===sc)return;
  sc=s;cap=s===1?80:(s===0.5?200:400);
  chunks.clear();
}
function paintStone(g,x,y,px,py){
  const v=hsh(x,y,0),v2=hsh(x>>2,y>>2,1);
  const sr=Math.round(198+v*10+v2*14),sg=Math.round(158+v*10+v2*12),sb=Math.round(94+v*8+v2*8);
  g.clearRect(px,py,S,S);
  g.fillStyle='rgb('+sr+','+sg+','+sb+')';g.fillRect(px,py,S,S);
  g.fillStyle='rgba(110,110,118,.20)';g.fillRect(px,py,S,S);
  for(let i=0;i<5;i++){
    const rx=px+(0.16+0.68*hsh(x,y,10+i))*S,ry=py+(0.16+0.68*hsh(x,y,20+i))*S,r=3.6+hsh(x,y,30+i)*3.6;
    const seed=hsh(x,y,40+i)*6;
    g.beginPath();
    for(let k=0;k<7;k++){const a=k*Math.PI*2/7+seed,rad=r*(0.78+0.32*hsh(seed,k,3));g.lineTo(rx+Math.cos(a)*rad,ry+Math.sin(a)*rad);}
    g.closePath();
    g.fillStyle='#8c9197';g.fill();
    g.lineWidth=1;g.strokeStyle='rgba(30,32,36,.45)';g.stroke();
    g.beginPath();g.arc(rx-r*.25,ry-r*.3,r*.38,0,Math.PI*2);g.fillStyle='#d3d7dc';g.fill();
  }
}
function getChunk(cx,cy){
  const key=cy*8192+cx;
  let c=chunks.get(key);
  if(!c){
    if(chunks.size>=cap){
      let ok=null,ou=Infinity;
      chunks.forEach((v,k)=>{if(v.u<ou){ou=v.u;ok=k;}});
      if(ok!==null)chunks.delete(ok);
    }
    const cv=document.createElement('canvas');
    cv.width=cv.height=Math.max(1,Math.round(CS*sc));
    const g=cv.getContext('2d');
    g.setTransform(cv.width/CS,0,0,cv.width/CS,0,0);
    c={cv:cv,g:g,t:new Array(CT*CT),u:0,f:-1};
    chunks.set(key,c);
  }
  return c;
}
const _prev=drawTerrain;
drawTerrain=function(x,y){
  if(window.__mfStoneFast===false||window.__mfFastRender===false||!window.__mfInvalidateTile)return _prev.apply(this,arguments);
  const row=grid[y],cell=row&&row[x];
  if(!cell||cell.type!==SN)return _prev.apply(this,arguments);
  if(lodFrame!==fid){lodFrame=fid;setLod();}
  const cx=x>>4,cy=y>>4,c=getChunk(cx,cy);
  if(c.f===fid)return;
  const x0=cx*CT,y0=cy*CT;
  // сначала пусть нарисуется земля этого чанка, чтобы камень лёг поверх неё
  let done=false;
  for(let ly=0;ly<CT&&!done;ly++){
    const r=grid[y0+ly];if(!r)continue;
    for(let lx=0;lx<CT;lx++){
      const cc=r[x0+lx];
      if(cc&&BASE[cc.type]===1){_prev(x0+lx,y0+ly);done=true;break;}
    }
  }
  c.u=++seq;c.f=fid;
  const g=c.g;
  for(let ly=0;ly<CT;ly++){
    const r=grid[y0+ly];if(!r)continue;
    for(let lx=0;lx<CT;lx++){
      const cc=r[x0+lx];if(!cc)continue;
      const i=ly*CT+lx,isS=cc.type===SN;
      if(c.t[i]===isS)continue;
      if(isS)paintStone(g,x0+lx,y0+ly,lx*S,ly*S);else g.clearRect(lx*S,ly*S,S,S);
      c.t[i]=isS;
    }
  }
  const px=(x0*S-camX)*zoom,py=(y0*S-camY)*zoom;
  const L=Math.round(px),T=Math.round(py),R=Math.round(px+CS*zoom),B=Math.round(py+CS*zoom);
  ctx.drawImage(c.cv,0,0,c.cv.width,c.cv.height,L,T,R-L,B-T);
};
})();
