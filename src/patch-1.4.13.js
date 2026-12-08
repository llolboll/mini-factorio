// 1.4.13 — быстрая отрисовка земли и лёгкий интерфейс (без изменения вида и правил игры).
// Что было медленно (каждый кадр):
//   • земля рисовалась по клеткам: на экране 2 тыс. клеток при зуме 1 и до 8 тыс. при зуме 0.25 — по одному drawImage на клетку;
//   • вода при отдалении рисовалась со всеми волнами и ломаными линиями, хотя их уже не видно;
//   • updateHUD записывал текст во все счётчики (около 15 DOM-записей) каждый кадр, даже если число не менялось;
//   • updateInfoPanel (подсказка под курсором) вызывалась дважды за кадр и собирала HTML заново.
// Что теперь:
//   • земля, руда и деревья-основа выводятся целыми чанками 16×16 клеток: один drawImage на чанк (десятки вместо тысяч); при сильном отдалении чанки хранятся в уменьшенном разрешении;
//   • вода при зуме ≤ 0.50 рисуется без волн (цвет и песчаный берег те же);
//   • счётчики обновляются только при изменении числа;
//   • подсказка обновляется при смене клетки под курсором или раз в 120 мс.
// Особые клетки (вода, камень, нефть и любые новые типы) рисуются прежними функциями. Выключить для сравнения: window.__mfFastRender=false.
// Для напольных плиток (patch-1.4.14): window.__mfFloorPaint(g,x,y,px,py) дорисовывает плитку поверх земли в чанке, __mfInvalidateTile/__mfInvalidateAll перерисовывают клетки.
(function(){
'use strict';
const need=['draw','drawTerrain','updateHUD','updateInfoPanel'];
for(const n of need){if(typeof window[n]!=='function'){console.warn('1.4.13: не найдена функция '+n+' — быстрая отрисовка выключена');return;}}
const info=window.__mfRenderOpt={terrain:false,hud:false,info:false};
window.__mfFastRender=true;
const on=()=>window.__mfFastRender!==false;
const has=(f,s)=>f.toString().indexOf(s)>=0;

// ——— кадр ———
let frameId=0;
const _draw=draw;
draw=function(){frameId++;return _draw.apply(this,arguments);};

// ——— земля чанками ———
const CT=16,CS=CT*S;
const STATIC={ground:1,tree:1,ironOre:1,copperOre:1,coal:1};
const chunks=new Map();
let seq=0,sc=1,cap=150;
const _dt=drawTerrain;
function lodScale(){return zoom>=0.8?1:(zoom>=0.4?0.5:0.25);}
function setLod(){
  const s=lodScale();
  if(s===sc)return;
  sc=s;cap=s===1?150:(s===0.5?400:900);
  chunks.clear();
}
function paintBase(g,x,y,px,py){
  const t=grid[y][x].type;
  const v=hsh(x,y,0),v2=hsh(x>>2,y>>2,1);
  const sr=Math.round(198+v*10+v2*14),sg=Math.round(158+v*10+v2*12),sb=Math.round(94+v*8+v2*8);
  g.clearRect(px,py,S,S);
  g.fillStyle='rgb('+sr+','+sg+','+sb+')';g.fillRect(px,py,S,S);
  if(t==='ground'||t==='tree'){
    if(t==='tree'){g.fillStyle='rgba(70,100,40,.28)';g.fillRect(px,py,S,S);}
    g.fillStyle='rgba(120,80,30,.22)';
    for(let i=0;i<2;i++){g.fillRect(px+hsh(x,y,5+i)*S*.9,py+hsh(x,y,8+i)*S*.9,2,2);}
    return;
  }
  g.fillStyle=t==='coal'?'rgba(40,30,20,.28)':'rgba(90,60,25,.20)';g.fillRect(px,py,S,S);
  const cfg={ironOre:['#7d8a99','#cdd6e0'],copperOre:['#c8733f','#f2b88a'],coal:['#222426','#60666b']}[t];
  if(!cfg)return;
  for(let i=0;i<4;i++){
    const rx=px+(0.15+0.7*hsh(x,y,10+i))*S,ry=py+(0.15+0.7*hsh(x,y,20+i))*S,rr_=3.2+hsh(x,y,30+i)*3.2;
    const seed=hsh(x,y,40+i)*6;
    g.beginPath();
    for(let k=0;k<6;k++){const a=k*Math.PI/3+seed,rad=rr_*(0.75+0.35*hsh(seed,k,3));g.lineTo(rx+Math.cos(a)*rad,ry+Math.sin(a)*rad);}
    g.closePath();g.fillStyle=cfg[0];g.fill();
    g.beginPath();g.arc(rx-rr_*.25,ry-rr_*.3,rr_*.35,0,Math.PI*2);g.fillStyle=cfg[1];g.fill();
  }
}
function paintTile(g,x,y,px,py){
  paintBase(g,x,y,px,py);
  if(window.__mfFloorPaint)window.__mfFloorPaint(g,x,y,px,py);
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
function drawChunk(cx,cy){
  const c=getChunk(cx,cy);
  c.u=++seq;c.f=frameId;
  const g=c.g,x0=cx*CT,y0=cy*CT;
  for(let ly=0;ly<CT;ly++){
    const row=grid[y0+ly];
    if(!row)continue;
    for(let lx=0;lx<CT;lx++){
      const cell=row[x0+lx];
      if(!cell)continue;
      const type=cell.type,i=ly*CT+lx;
      if(c.t[i]===type)continue;
      if(STATIC[type]===1)paintTile(g,x0+lx,y0+ly,lx*S,ly*S);
      else g.clearRect(lx*S,ly*S,S,S);
      c.t[i]=type;
    }
  }
  const px=(x0*S-camX)*zoom,py=(y0*S-camY)*zoom;
  const L=Math.round(px),T=Math.round(py),R=Math.round(px+CS*zoom),B=Math.round(py+CS*zoom);
  ctx.drawImage(c.cv,0,0,c.cv.width,c.cv.height,L,T,R-L,B-T);
}
window.__mfInvalidateTile=function(x,y){
  const c=chunks.get((y>>4)*8192+(x>>4));
  if(c)c.t[(y&15)*CT+(x&15)]=undefined;
};
window.__mfInvalidateAll=function(){chunks.clear();};
function drawWaterLow(x,y){
  const sz=S*zoom,px=(x*S-camX)*zoom,py=(y*S-camY)*zoom,v=hsh(x,y,0);
  ctx.fillStyle='rgb('+(38+Math.round(v*8))+','+(118+Math.round(v*10))+','+(132+Math.round(v*10))+')';
  ctx.fillRect(px,py,sz,sz);
  ctx.fillStyle='rgba(222,200,130,.85)';const e=4*zoom;
  const up=grid[y-1],dn=grid[y+1],rw=grid[y];
  if(y>0&&up&&up[x]&&up[x].type!=='water')ctx.fillRect(px,py,sz,e);
  if(y<H-1&&dn&&dn[x]&&dn[x].type!=='water')ctx.fillRect(px,py+sz-e,sz,e);
  if(x>0&&rw[x-1]&&rw[x-1].type!=='water')ctx.fillRect(px,py,e,sz);
  if(x<W-1&&rw[x+1]&&rw[x+1].type!=='water')ctx.fillRect(px+sz-e,py,e,sz);
}
let lodFrame=-1;
drawTerrain=function(x,y){
  if(!on())return _dt(x,y);
  if(lodFrame!==frameId){lodFrame=frameId;setLod();}
  const row=grid[y],cell=row&&row[x];
  if(!cell)return _dt(x,y);
  const type=cell.type;
  if(STATIC[type]!==1){
    if(type==='water'&&zoom<=0.5+1e-9){drawWaterLow(x,y);return;}
    return _dt(x,y);
  }
  const key=(y>>4)*8192+(x>>4),c=chunks.get(key);
  if(c&&c.f===frameId)return;
  drawChunk(x>>4,y>>4);
};
info.terrain=true;

// ——— счётчики: пишем в DOM только при изменении ———
if(has(updateHUD,'document.getElementById(k)')&&has(updateHUD,'Math.floor(res[k])')){
  const _hud=updateHUD,els={},vals={};
  let calls=0;
  updateHUD=function(){
    if(!on())return _hud.apply(this,arguments);
    if(++calls%180===0){for(const k in els)if(els[k]===null)delete els[k];}
    for(const k in res){
      const v=Math.floor(res[k]);
      if(vals[k]===v)continue;
      let el=els[k];
      if(el===undefined||(el&&!el.isConnected)){el=document.getElementById(k);els[k]=el||null;}
      if(el){el.textContent=v;vals[k]=v;}
    }
  };
  info.hud=true;
}else console.warn('1.4.13: updateHUD изменён другим патчем — счётчики оставлены как есть');

// ——— подсказка под курсором ———
{
  const _uip=updateInfoPanel;let lmx=null,lmy=null,lt=0;
  updateInfoPanel=function(){
    if(!on())return _uip.apply(this,arguments);
    const now=performance.now();
    if(mouseX===lmx&&mouseY===lmy&&now-lt<120)return;
    lmx=mouseX;lmy=mouseY;lt=now;
    return _uip.apply(this,arguments);
  };
  info.info=true;
}
})();
