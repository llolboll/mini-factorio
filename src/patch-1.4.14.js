// 1.4.14 — каменный пол и балончик (только для удобства: без исследований, без влияния на игру).
// • Инструмент «Каменный пол» (кнопка 🧱 справа внизу и в каталоге хотбара): кладёт плитку на землю или руду, тратит 1 каменный блок из инвентаря.
//   Ставится зажатием ЛКМ, убирается ПКМ (блок возвращается). Строить на плитке можно как раньше; пол остаётся, если снести здание.
// • Инструмент «Балончик» (кнопка 🎨): красит ТОЛЬКО плитки пола, бесплатно. Цвет и размер кисти (1×1, 3×3, 5×5) — в панели слева внизу; первый цвет «смыть» возвращает натуральный камень.
// • Пол хранится в сохранении (список полос [y, x, длина, цвет]), переносится между мирами и в облако. Рисуется в чанках земли из 1.4.13.
(function(){
'use strict';
const mf=window.__mf;
const need=['placeAt','removeAt','setTool','drawGhost','drawTerrain','snapshot','restoreSave','startGame'];
if(!mf||!mf.inv||!mf.add||!mf.spend){console.warn('1.4.14: нет window.__mf — каменный пол выключен');return;}
for(const n of need){if(typeof window[n]!=='function'){console.warn('1.4.14: не найдена функция '+n+' — каменный пол выключен');return;}}

const PAL=[
  ['Смыть (камень)',null],['Красный','#c0392b'],['Оранжевый','#e67e22'],['Жёлтый','#f1c40f'],
  ['Зелёный','#27ae60'],['Голубой','#2e9fd6'],['Синий','#2c5fc4'],['Фиолетовый','#8e44ad'],
  ['Розовый','#e86fa6'],['Белый','#ecece6'],['Чёрный','#2b2d30'],['Коричневый','#8a5a2b']
];
const FLOORABLE={ground:1,ironOre:1,copperOre:1,coal:1};
const SIZES=[1,3,5];
const floors=new Map();           // y*W+x -> индекс цвета
let dirty=true,enc=[];
let color=0,size=1,lastToast=-1e9;
try{
  const c=parseInt(localStorage.getItem('mf-spray-color'),10),s=parseInt(localStorage.getItem('mf-spray-size'),10);
  if(c>=0&&c<PAL.length)color=c;
  if(SIZES.indexOf(s)>=0)size=s;
}catch(e){}
const saveSpray=()=>{try{localStorage.setItem('mf-spray-color',String(color));localStorage.setItem('mf-spray-size',String(size));}catch(e){}};
const toast=m=>{try{mf.toast&&mf.toast(m);}catch(e){}};
const invalidate=(x,y)=>{if(window.__mfInvalidateTile)window.__mfInvalidateTile(x,y);};
const invalidateAll=()=>{if(window.__mfInvalidateAll)window.__mfInvalidateAll();};

// ——— рисунок плитки (2×2 плиты, камень, сверху краска) ———
function paintFloor(g,x,y,px,py,ci){
  const v=hsh(x,y,3),v2=hsh(x>>1,y>>1,4),gr=Math.round(128+v*16+v2*10);
  g.fillStyle='rgb('+gr+','+(gr+2)+','+(gr+6)+')';g.fillRect(px,py,S,S);
  g.fillStyle='rgba(255,255,255,.07)';
  for(let i=0;i<3;i++)g.fillRect(px+hsh(x,y,11+i)*28,py+hsh(x,y,14+i)*28,2,2);
  g.fillStyle='rgba(0,0,0,.10)';
  for(let i=0;i<3;i++)g.fillRect(px+hsh(x,y,17+i)*28,py+hsh(x,y,20+i)*28,2,2);
  const col=PAL[ci]&&PAL[ci][1];
  if(col){g.globalAlpha=.74;g.fillStyle=col;g.fillRect(px,py,S,S);g.globalAlpha=1;}
  g.fillStyle='rgba(0,0,0,.30)';g.fillRect(px+15,py,2,S);g.fillRect(px,py+15,S,2);
  g.fillStyle='rgba(0,0,0,.22)';
  g.fillRect(px,py,S,1);g.fillRect(px,py+S-1,S,1);g.fillRect(px,py,1,S);g.fillRect(px+S-1,py,1,S);
  g.fillStyle='rgba(255,255,255,.16)';
  for(let sx=0;sx<S;sx+=16)for(let sy=0;sy<S;sy+=16){g.fillRect(px+sx+1,py+sy+1,13,1);g.fillRect(px+sx+1,py+sy+1,1,13);}
}
window.__mfFloorPaint=function(g,x,y,px,py){
  const ci=floors.get(y*W+x);
  if(ci!==undefined)paintFloor(g,x,y,px,py,ci);
};
// запасной вариант, если быстрая отрисовка выключена: плитка поверх земли готовой картинкой
const spr=[];
function sprite(ci){
  let s=spr[ci];
  if(!s){s=document.createElement('canvas');s.width=s.height=S;paintFloor(s.getContext('2d'),0,0,0,0,ci);spr[ci]=s;}
  return s;
}
const _dt=drawTerrain;
drawTerrain=function(x,y){
  _dt(x,y);
  if(floors.size&&(window.__mfFastRender===false||!window.__mfInvalidateTile)){
    const ci=floors.get(y*W+x);
    if(ci!==undefined){
      const sz=S*zoom,px=(x*S-camX)*zoom,py=(y*S-camY)*zoom;
      const L=Math.round(px),T=Math.round(py);
      ctx.drawImage(sprite(ci),L,T,Math.round(px+sz)-L,Math.round(py+sz)-T);
    }
  }
};

// ——— постановка, покраска, снос ———
function noBricks(){
  const now=performance.now();
  if(now-lastToast>1500){lastToast=now;toast('Нет каменных блоков в инвентаре');}
}
function placeFloor(x,y){
  if(x<0||y<0||x>=W||y>=H)return;
  const row=grid[y],cell=row&&row[x];
  if(!cell||FLOORABLE[cell.type]!==1)return;
  const k=y*W+x;
  if(floors.has(k))return;
  if(!((mf.inv().stoneBrick||0)>=1)){noBricks();return;}
  mf.spend('stoneBrick',1);
  floors.set(k,0);dirty=true;invalidate(x,y);
}
function spray(x,y){
  const r=(size-1)>>1;
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const xx=x+dx,yy=y+dy;
    if(xx<0||yy<0||xx>=W||yy>=H)continue;
    const k=yy*W+xx,cur=floors.get(k);
    if(cur===undefined||cur===color)continue;
    floors.set(k,color);dirty=true;invalidate(xx,yy);
  }
}
const _pa=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool==='floor'){placeFloor(x,y);return;}
  if(tool==='spray'){spray(x,y);return;}
  return _pa.apply(this,arguments);
};
const _rm=removeAt;
removeAt=function(x,y){
  if(floors.size&&x>=0&&y>=0&&x<W&&y<H&&!buildingAt(x,y)&&!undergroundAt(x,y)){
    const k=y*W+x;
    if(floors.has(k)){floors.delete(k);dirty=true;mf.add('stoneBrick',1);invalidate(x,y);return;}
  }
  return _rm.apply(this,arguments);
};

// ——— призрак под курсором ———
const _dg=drawGhost;
drawGhost=function(){
  if(tool!=='floor'&&tool!=='spray')return _dg.apply(this,arguments);
  if(mouseX<0||mouseY<0)return;
  const sz=S*zoom;
  if(tool==='floor'){
    const cell=grid[mouseY]&&grid[mouseY][mouseX];
    const ok=!!cell&&FLOORABLE[cell.type]===1&&!floors.has(mouseY*W+mouseX)&&(mf.inv().stoneBrick||0)>=1;
    const px=(mouseX*S-camX)*zoom,py=(mouseY*S-camY)*zoom;
    ctx.fillStyle=ok?'rgba(150,155,165,.55)':'rgba(255,90,90,.35)';ctx.fillRect(px,py,sz,sz);
    ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=2*zoom;ctx.strokeRect(px+zoom,py+zoom,sz-2*zoom,sz-2*zoom);
  }else{
    const r=(size-1)>>1,col=PAL[color][1]||'#d8d8d8';
    const px=((mouseX-r)*S-camX)*zoom,py=((mouseY-r)*S-camY)*zoom,w=size*sz;
    ctx.globalAlpha=.2;ctx.fillStyle=col;ctx.fillRect(px,py,w,w);ctx.globalAlpha=1;
    ctx.strokeStyle=col;ctx.lineWidth=3*zoom;ctx.setLineDash([6*zoom,4*zoom]);ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,w-3*zoom,w-3*zoom);ctx.setLineDash([]);
  }
  ctx.lineWidth=1;
};

// ——— сохранение: полосы [y, x, длина, цвет] ———
function encode(){
  if(!dirty)return enc;
  const keys=Array.from(floors.keys()).sort((a,b)=>a-b),out=[];
  let i=0;
  while(i<keys.length){
    const k0=keys[i],c=floors.get(k0);
    let j=i+1;
    while(j<keys.length&&keys[j]===keys[j-1]+1&&floors.get(keys[j])===c&&(keys[j]%W)!==0)j++;
    out.push(Math.floor(k0/W),k0%W,j-i,c);
    i=j;
  }
  enc=out;dirty=false;return enc;
}
function loadFloors(arr){
  floors.clear();
  if(Array.isArray(arr)&&arr.length%4===0&&arr.length<=4e6){
    let total=0;
    for(let i=0;i<arr.length;i+=4){
      const y=arr[i],x=arr[i+1],n=arr[i+2],c=arr[i+3];
      if(!Number.isInteger(y)||!Number.isInteger(x)||!Number.isInteger(n)||!Number.isInteger(c))continue;
      if(y<0||y>=H||x<0||n<1||x+n>W||c<0||c>=PAL.length)continue;
      if((total+=n)>3e6)break;
      for(let t=0;t<n;t++)floors.set(y*W+x+t,c);
    }
  }
  dirty=true;invalidateAll();
}
const _snap=snapshot;
snapshot=function(){const s=_snap();if(floors.size)s.floors=encode().slice();return s;};
const _rs=restoreSave;
restoreSave=function(d){const r=_rs.apply(this,arguments);loadFloors(d&&d.floors);return r;};
const _sg=startGame;
startGame=function(){const r=_sg.apply(this,arguments);floors.clear();dirty=true;invalidateAll();return r;};
try{
  const raw=localStorage.getItem(SAVE_KEY),s=raw&&JSON.parse(raw);
  if(s&&s.floors)loadFloors(s.floors);
}catch(e){}

// ——— кнопки и панель балончика ———
const SVG_FLOOR='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="26" height="26" rx="2" fill="#8d9096" stroke="#1b2229" stroke-width="1.5"/><path d="M16 3v26M3 16h26" stroke="#1b2229" stroke-width="1.6" opacity=".7"/><path d="M5 5h9M5 5v9M18 5h9M18 5v9M5 18h9M5 18v9M18 18h9M18 18v9" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/></svg>';
const SVG_SPRAY='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="12" width="12" height="16" rx="3" fill="#c0392b" stroke="#1b2229" stroke-width="1.5"/><rect x="11" y="7" width="8" height="5" rx="1.5" fill="#8a949d" stroke="#1b2229" stroke-width="1.5"/><rect x="13" y="4" width="4" height="3" fill="#cfd5da" stroke="#1b2229" stroke-width="1"/><circle cx="25" cy="8" r="1.4" fill="#f1c40f"/><circle cx="27" cy="12" r="1.4" fill="#2e9fd6"/><circle cx="24" cy="14" r="1.4" fill="#27ae60"/><path d="M12 16h6" stroke="#fff" stroke-opacity=".5" stroke-width="2"/></svg>';
const side=document.getElementById('sidebar');
function addSide(id,tip,svg){
  if(!side||side.querySelector('[data-tool="'+id+'"]'))return;
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=id;
  b.innerHTML=svg+'<span class="tip">'+tip+'</span>';
  b.onclick=()=>setTool(id);
  side.appendChild(b);
}
addSide('floor','Каменный пол (1 каменный блок за плитку)',SVG_FLOOR);
addSide('spray','Балончик: красит каменный пол',SVG_SPRAY);

const box=document.getElementById('controls');
let bFloor=null,bSpray=null;
if(box){
  bFloor=document.createElement('button');bFloor.textContent='🧱 Пол';bFloor.title='Каменный пол: ЛКМ — положить, ПКМ — убрать';
  bFloor.onclick=()=>setTool(tool==='floor'?null:'floor');
  bSpray=document.createElement('button');bSpray.textContent='🎨 Краска';bSpray.title='Балончик: красит только каменный пол';
  bSpray.onclick=()=>setTool(tool==='spray'?null:'spray');
  box.appendChild(bFloor);box.appendChild(bSpray);
}
const panel=document.createElement('div');
panel.id='sprayPanel';panel.className='panel';
panel.style.cssText='position:fixed;left:8px;bottom:44px;z-index:11;display:none;flex-direction:column;gap:6px;padding:8px;width:176px';
const title=document.createElement('div');title.textContent='🎨 Балончик';title.style.cssText='color:#ffd166;font-weight:bold;font-size:13px';
const sw=document.createElement('div');sw.style.cssText='display:grid;grid-template-columns:repeat(6,24px);gap:4px';
const swEls=[];
PAL.forEach((p,i)=>{
  const b=document.createElement('button');
  b.title=p[0];
  b.style.cssText='width:24px;height:24px;border-radius:6px;cursor:pointer;padding:0;border:2px solid #0e1114;background:'+(p[1]||'repeating-linear-gradient(45deg,#8d9096 0 4px,#6d7075 4px 8px)');
  b.onclick=()=>{color=i;saveSpray();syncPanel();};
  sw.appendChild(b);swEls.push(b);
});
const sizes=document.createElement('div');sizes.style.cssText='display:flex;gap:4px';
const szEls=[];
SIZES.forEach(n=>{
  const b=document.createElement('button');b.textContent=n+'×'+n;b.className='tbtn';b.style.cssText='flex:1;padding:4px 0;font-size:12px';
  b.onclick=()=>{size=n;saveSpray();syncPanel();};
  sizes.appendChild(b);szEls.push(b);
});
const hint=document.createElement('div');hint.style.cssText='font-size:11px;color:#9fb8c9;line-height:1.35';hint.textContent='Красит только каменный пол. Зажми ЛКМ и води.';
panel.appendChild(title);panel.appendChild(sw);panel.appendChild(sizes);panel.appendChild(hint);
['mousedown','touchstart','wheel'].forEach(ev=>panel.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
document.body.appendChild(panel);
function syncPanel(){
  panel.style.display=tool==='spray'?'flex':'none';
  swEls.forEach((b,i)=>{b.style.borderColor=i===color?'#ffd166':'#0e1114';});
  szEls.forEach((b,i)=>{b.style.outline=SIZES[i]===size?'2px solid #ffd166':'none';});
  if(bFloor)bFloor.style.background=tool==='floor'?'rgba(30,144,255,.55)':'';
  if(bSpray)bSpray.style.background=tool==='spray'?'rgba(30,144,255,.55)':'';
}
const _set=setTool;
setTool=function(t){const r=_set.apply(this,arguments);syncPanel();return r;};
setInterval(syncPanel,300);
syncPanel();
window.__mfFloors={count:()=>floors.size,place:placeFloor,spray:spray,encode:()=>encode().slice(),load:loadFloors};
})();
