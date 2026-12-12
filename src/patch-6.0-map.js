// 6.0 — карта (большая, на весь экран), слои и более крупная мини-карта.
// • Кнопка 🗺⤢ на мини-карте, кнопка «Карта» справа внизу или клавиша N открывают большую карту. На ней показывается изведанный мир (рельеф и постройки);
//   колесо мыши — масштаб, перетаскивание — сдвиг, двойной клик — перейти туда и закрыть, Esc или ✕ — закрыть. Работает и на телефоне (палец — сдвиг, кнопки +/−).
// • Слои включаются кнопками сверху: «Рельеф», «Постройки», «Загрязнение» (+ любые слои, которые добавят другие патчи через window.__mfMap.addLayer).
// • Слой «Загрязнение» общий: он же подсвечивает чанки на мини-карте и на самом игровом поле (кнопка ☁ на мини-карте).
// • Мини-карта увеличена (было 150 px → 240 px).
(function(){
'use strict';
if(typeof grid==='undefined'||typeof buildings==='undefined'||typeof canvas==='undefined'||typeof S==='undefined'){
  console.warn('6.0: нет grid/buildings — карта выключена');return;
}
const $=id=>document.getElementById(id);
const PA=window.__mfPollution||null;
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const TERRAIN={water:rgb('#2f6f9f'),tree:rgb('#1f5a22'),ironOre:rgb('#8d9aa6'),copperOre:rgb('#d9884a'),coal:rgb('#1a1a1a'),oil:rgb('#5b3f7a')};
const GRASS=rgb('#4f8a3a'),VOID=rgb('#0b131a'),UNK=rgb('#8a7a5a'),DEF=rgb('#cccccc');
const BUILD={miner:'#f0b030',belt:'#ffd166',ubelt:'#ffd166',splitter:'#ffd166',inserter:'#d0d6da',pipe:'#4aa3d8',pump:'#4aa3d8',boiler:'#d9572a',turbine:'#b8d0dc',
  furnace:'#e08a4a',efurnace:'#e08a4a',assembler:'#8fb4c8',storage:'#b88442',pole:'#8a6038',lab:'#7ee787',pumpjack:'#a07be0',refinery:'#d070c0'};
const BCOL={};for(const k in BUILD)BCOL[k]=rgb(BUILD[k]);

// ——— слои ———
const layers=[];
let saved={};
try{saved=JSON.parse(localStorage.getItem('mf-map-layers')||'{}')||{};}catch(e){}
function saveLayers(){try{const o={};layers.forEach(l=>{if(l.id!=='pollution')o[l.id]=!!l.on;});localStorage.setItem('mf-map-layers',JSON.stringify(o));}catch(e){}}
function addLayer(l){
  if(!l||!l.id||layers.some(x=>x.id===l.id))return;
  if(l.id!=='pollution'&&saved[l.id]!==undefined)l.on=!!saved[l.id];
  layers.push(l);buildChips();
}
const L={
  terrain:{id:'terrain',label:'Рельеф',on:true},
  build:{id:'build',label:'Постройки',on:true}
};
layers.push(L.terrain,L.build);
if(PA){
  layers.push({id:'pollution',label:'☁ Загрязнение',
    get on(){return PA.show;},set on(v){PA.show=v;},
    draw(g,v){
      const cs=PA.CH,s=v.s;
      const c0=Math.floor(v.wx0/cs),c1=Math.floor(v.wx1/cs),r0=Math.floor(v.wy0/cs),r1=Math.floor(v.wy1/cs);
      for(let cy=r0;cy<=r1;cy++)for(let cx=c0;cx<=c1;cx++){
        const val=PA.atChunk(cx,cy);
        if(val<1)continue;
        const t=Math.min(1,val/250);
        const [px,py]=v.px(cx*cs,cy*cs),sz=cs*s;
        g.fillStyle='rgba('+(255-Math.round(60*t))+','+Math.round(215*(1-t))+','+Math.round(30*(1-t))+','+(0.2+0.55*t).toFixed(3)+')';
        g.fillRect(px,py,sz,sz);
        g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.strokeRect(px+.5,py+.5,sz-1,sz-1);
        if(sz>=52){g.fillStyle='#fff';g.font='bold '+Math.max(11,Math.round(sz/5))+'px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(String(Math.round(val)),px+sz/2,py+sz/2);}
      }
    }
  });
}
for(const l of layers)if(l.id!=='pollution'&&saved[l.id]!==undefined)l.on=!!saved[l.id];

// ——— мини-карта: размер, кнопки, слой загрязнения ———
const css=document.createElement('style');
css.textContent='#minimap{width:min(240px,42vw)!important;padding:3px!important}'+
  '#minimap .mfMmB{position:absolute;top:5px;width:20px;height:20px;border:none;border-radius:5px;background:rgba(8,16,24,.78);color:#e8f1ff;font-size:12px;line-height:20px;padding:0;cursor:pointer;z-index:2}'+
  '#minimap .mfMmB.on{background:#a8531f}'+
  '#mfBigMap{position:fixed;inset:0;z-index:80;background:rgba(5,10,15,.97);display:none;color:#cfe0ec;font-family:Arial,sans-serif;user-select:none;-webkit-user-select:none}'+
  '#mfBigMap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}'+
  '#mfBigMap .bar{position:absolute;left:0;right:0;top:0;display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 10px;background:linear-gradient(rgba(5,10,15,.92),rgba(5,10,15,0))}'+
  '#mfBigMap .chip,#mfBigMap .btn{border:1px solid #33566e;background:#1b2c3a;color:#e8f1ff;border-radius:8px;padding:6px 10px;font-size:13px;cursor:pointer}'+
  '#mfBigMap .chip.on{background:#1a7fb0;border-color:#7fd4ff}'+
  '#mfBigMap .info{position:absolute;right:10px;bottom:10px;max-width:min(300px,60vw);background:rgba(10,20,30,.9);border:1px solid #33566e;border-radius:10px;padding:8px 10px;font-size:12.5px;line-height:1.5}'+
  '#mfBigMap .hint{position:absolute;left:10px;bottom:10px;font-size:12px;color:#7f9bb0;background:rgba(10,20,30,.75);padding:5px 8px;border-radius:8px;max-width:min(420px,50vw)}';
document.head.appendChild(css);

const mm=$('minimap');
let ovl=null,ovg=null;
const NX=160,NY=96;
if(mm){
  mm.style.position='fixed';
  ovl=document.createElement('canvas');ovl.width=NX;ovl.height=NY;
  ovl.style.cssText='position:absolute;left:3px;top:3px;width:calc(100% - 6px);height:auto;aspect-ratio:'+NX+'/'+NY+';pointer-events:none;image-rendering:pixelated;border-radius:6px;z-index:1';
  mm.appendChild(ovl);ovg=ovl.getContext('2d');
  const bOpen=mk('button',null,'⤢');bOpen.className='mfMmB';bOpen.style.right='5px';bOpen.title='Большая карта (N)';
  bOpen.onclick=e=>{e.stopPropagation();open();};
  mm.appendChild(bOpen);
  if(PA){
    const bPol=mk('button',null,'☁');bPol.className='mfMmB';bPol.style.right='28px';bPol.title='Показать загрязнение';
    const sync=()=>bPol.classList.toggle('on',!!PA.show);
    bPol.onclick=e=>{e.stopPropagation();PA.show=!PA.show;sync();chipsSync();};
    ['pointerdown','mousedown','touchstart'].forEach(ev=>{bOpen.addEventListener(ev,e=>e.stopPropagation());bPol.addEventListener(ev,e=>e.stopPropagation());});
    mm.appendChild(bPol);sync();
    window.addEventListener('mf-pol-toggle',sync);
  }else{
    ['pointerdown','mousedown','touchstart'].forEach(ev=>bOpen.addEventListener(ev,e=>e.stopPropagation()));
  }
  setInterval(()=>{
    if(mm.style.display==='none')return;
    ovg.clearRect(0,0,NX,NY);
    if(!PA||!PA.show)return;
    const ox=Math.floor((camX+canvas.width/zoom/2)/S)-NX/2,oy=Math.floor((camY+canvas.height/zoom/2)/S)-NY/2,cs=PA.CH;
    for(let cy=Math.floor(oy/cs);cy<=Math.floor((oy+NY)/cs);cy++)for(let cx=Math.floor(ox/cs);cx<=Math.floor((ox+NX)/cs);cx++){
      const v=PA.atChunk(cx,cy);if(v<1)continue;
      const t=Math.min(1,v/250);
      ovg.fillStyle='rgba('+(255-Math.round(60*t))+','+Math.round(215*(1-t))+','+Math.round(30*(1-t))+','+(0.25+0.5*t).toFixed(3)+')';
      ovg.fillRect(cx*cs-ox,cy*cs-oy,cs,cs);
    }
    const st=PA.stats();
    ovg.font='bold 9px Arial';ovg.textAlign='left';ovg.textBaseline='top';
    ovg.fillStyle='rgba(8,16,24,.75)';ovg.fillRect(1,NY-12,70,11);
    ovg.fillStyle='#ffd9a0';ovg.fillText('☁ '+Math.round(st.total),3,NY-11);
  },400);
}

// ——— большая карта ———
const box=mk('div');box.id='mfBigMap';
const cv=mk('canvas');box.appendChild(cv);
const bar=mk('div');bar.className='bar';
bar.appendChild(mk('b','font-size:15px;color:#7fd4ff;margin-right:6px','🗺 Карта'));
const chipsBox=mk('span','display:flex;flex-wrap:wrap;gap:6px');bar.appendChild(chipsBox);
const sp=mk('span','flex:1');bar.appendChild(sp);
const bMinus=mk('button',null,'−');bMinus.className='btn';
const bPlus=mk('button',null,'+');bPlus.className='btn';
const bHome=mk('button',null,'◎');bHome.className='btn';bHome.title='К камере';
const bClose=mk('button',null,'✕ Закрыть');bClose.className='btn';
bar.append(bMinus,bPlus,bHome,bClose);
box.appendChild(bar);
const info=mk('div');info.className='info';box.appendChild(info);
const hint=mk('div');hint.className='hint';
hint.textContent='Колесо — масштаб, перетаскивание — сдвиг, двойной клик — перейти туда. Esc или N — закрыть.';
box.appendChild(hint);
document.body.appendChild(box);
['pointerdown','mousedown','touchstart','wheel'].forEach(ev=>box.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));

const g=cv.getContext('2d');
const off=document.createElement('canvas'),og=off.getContext('2d');
let img=null,geom=null,isOpen=false,dirty=true,timer=null;
const view={x:0,y:0,s:4};
let hover=null;

function chipsSync(){chipsBox.querySelectorAll('.chip').forEach(c=>{const l=layers.find(x=>x.id===c.dataset.id);if(l)c.classList.toggle('on',!!l.on);});}
function buildChips(){
  chipsBox.textContent='';
  layers.forEach(l=>{
    const c=mk('button',null,l.label);c.className='chip';c.dataset.id=l.id;
    c.onclick=()=>{l.on=!l.on;saveLayers();chipsSync();dirty=true;paint();window.dispatchEvent(new Event('mf-pol-toggle'));};
    chipsBox.appendChild(c);
  });
  chipsSync();
}
buildChips();

function fit(){cv.width=Math.max(2,Math.floor(innerWidth));cv.height=Math.max(2,Math.floor(innerHeight));dirty=true;}
addEventListener('resize',()=>{if(isOpen){fit();paint();}});

function rebuild(){
  const w=cv.width,h=cv.height,s=view.s;
  const nx=Math.ceil(w/s)+2,ny=Math.ceil(h/s)+2;
  const ox=Math.floor(view.x-w/2/s),oy=Math.floor(view.y-h/2/s);
  if(!img||img.width!==nx||img.height!==ny){img=new ImageData(nx,ny);off.width=nx;off.height=ny;}
  const d=img.data,showT=L.terrain.on,showB=L.build.on;
  for(let y=0;y<ny;y++){
    const row=grid[oy+y];
    for(let x=0;x<nx;x++){
      const c=row&&row[ox+x];
      let col=VOID;
      if(c&&showT)col=TERRAIN[c.type]||(c.type==='ground'?GRASS:UNK);
      else if(c)col=[18,28,36];
      const i=(y*nx+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=255;
    }
  }
  if(showB){
    for(const b of buildings){
      const bw=b.w||1,bh=b.h||1;
      if(b.x>ox+nx||b.y>oy+ny||b.x+bw<ox||b.y+bh<oy)continue;
      const col=BCOL[b.type]||DEF;
      for(let dy=0;dy<bh;dy++)for(let dx=0;dx<bw;dx++){
        const x=b.x+dx-ox,y=b.y+dy-oy;
        if(x<0||y<0||x>=nx||y>=ny)continue;
        const i=(y*nx+x)*4;d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];
      }
    }
  }
  og.putImageData(img,0,0);
  geom={ox,oy,nx,ny};dirty=false;
}
function paint(){
  if(!isOpen)return;
  if(dirty||!geom)rebuild();
  const w=cv.width,h=cv.height,s=view.s;
  g.setTransform(1,0,0,1,0,0);
  g.fillStyle='#050a0f';g.fillRect(0,0,w,h);
  g.imageSmoothingEnabled=false;
  g.drawImage(off,(geom.ox-view.x)*s+w/2,(geom.oy-view.y)*s+h/2,geom.nx*s,geom.ny*s);
  const v={s,wx0:view.x-w/2/s,wx1:view.x+w/2/s,wy0:view.y-h/2/s,wy1:view.y+h/2/s,px:(x,y)=>[(x-view.x)*s+w/2,(y-view.y)*s+h/2]};
  layers.forEach(l=>{if(l.on&&typeof l.draw==='function'){g.save();try{l.draw(g,v);}catch(e){console.warn('6.0 слой',l.id,e);}g.restore();}});
  // рамка видимой области игры
  const vx=camX/S,vy=camY/S,vw=canvas.width/zoom/S,vh=canvas.height/zoom/S;
  const [rx,ry]=v.px(vx,vy);
  g.strokeStyle='#ffffff';g.lineWidth=1.5;g.strokeRect(rx,ry,vw*s,vh*s);
  renderInfo();
}
function renderInfo(){
  const lines=[];
  if(hover){
    lines.push('Клетка: '+hover.x+', '+hover.y);
    const row=grid[hover.y],c=row&&row[hover.x];
    lines.push(c?'Местность: '+(({ground:'земля',water:'вода',tree:'дерево',ironOre:'железо',copperOre:'медь',coal:'уголь',oil:'нефть'})[c.type]||c.type):'Не изведано');
  }
  if(PA&&PA.show){
    const st=PA.stats();
    lines.push('<b style="color:#ffb35c">☁ Загрязнение</b>');
    lines.push('Всего: '+Math.round(st.total)+' в '+st.chunks+' чанках');
    lines.push('Выброс: '+Math.round(st.emitPerMin)+'/мин · поглощение: '+Math.round(st.absorbPerMin)+'/мин');
    if(hover){const v=PA.at(hover.x,hover.y);lines.push('В чанке под курсором: '+Math.round(v)+' ('+PA.levelName(v)+')');}
    const br=PA.breakdown(),names={miner:'буры',eminer:'электробуры',furnace:'печи',efurnace:'эл. печи',boiler:'котлы',assembler:'сборщики',pumpjack:'качалки',refinery:'заводы'};
    const parts=Object.keys(br).sort((a,b)=>br[b]-br[a]).map(k=>(names[k]||k)+' '+Math.round(br[k]));
    if(parts.length)lines.push('Источники (/мин): '+parts.join(', '));
    if(st.treesKilled)lines.push('Погибло деревьев: '+st.treesKilled);
  }
  info.innerHTML=lines.join('<br>');
  info.style.display=lines.length?'block':'none';
}
function loop(){if(isOpen){paint();}}
function open(){
  if(isOpen)return;
  isOpen=true;box.style.display='block';fit();
  view.x=(camX+canvas.width/zoom/2)/S;view.y=(camY+canvas.height/zoom/2)/S;
  dirty=true;paint();
  timer=setInterval(()=>{dirty=true;loop();},700);
}
function close(){
  if(!isOpen)return;
  isOpen=false;box.style.display='none';clearInterval(timer);
}
const toggle=()=>isOpen?close():open();
bClose.onclick=close;
function zoomAt(f,px,py){
  const w=cv.width,h=cv.height,s0=view.s,s1=Math.max(2,Math.min(24,s0*f));
  if(s1===s0)return;
  const wx=view.x+(px-w/2)/s0,wy=view.y+(py-h/2)/s0;
  view.s=s1;view.x=wx-(px-w/2)/s1;view.y=wy-(py-h/2)/s1;
  dirty=true;paint();
}
bPlus.onclick=()=>zoomAt(1.4,cv.width/2,cv.height/2);
bMinus.onclick=()=>zoomAt(1/1.4,cv.width/2,cv.height/2);
bHome.onclick=()=>{view.x=(camX+canvas.width/zoom/2)/S;view.y=(camY+canvas.height/zoom/2)/S;dirty=true;paint();};
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(e.deltaY<0?1.25:0.8,(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height);},{passive:false});
const ptrs=new Map();let lastPinch=0;
cv.addEventListener('pointerdown',e=>{e.preventDefault();cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.style.cursor='grabbing';lastPinch=0;});
cv.addEventListener('pointermove',e=>{
  const r=cv.getBoundingClientRect(),kx=cv.width/r.width,ky=cv.height/r.height;
  const px=(e.clientX-r.left)*kx,py=(e.clientY-r.top)*ky;
  hover={x:Math.floor(view.x+(px-cv.width/2)/view.s),y:Math.floor(view.y+(py-cv.height/2)/view.s)};
  const p=ptrs.get(e.pointerId);
  if(p){
    if(ptrs.size===2){
      p.x=e.clientX;p.y=e.clientY;
      const [q1,q2]=[...ptrs.values()];
      const dist=Math.hypot(q1.x-q2.x,q1.y-q2.y);
      if(lastPinch)zoomAt(dist/lastPinch,((q1.x+q2.x)/2-r.left)*kx,((q1.y+q2.y)/2-r.top)*ky);
      lastPinch=dist;return;
    }
    view.x-=(e.clientX-p.x)*kx/view.s;view.y-=(e.clientY-p.y)*ky/view.s;
    p.x=e.clientX;p.y=e.clientY;dirty=true;
  }
  paint();
});
['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,e=>{ptrs.delete(e.pointerId);lastPinch=0;if(!ptrs.size)cv.style.cursor='grab';}));
cv.addEventListener('dblclick',e=>{
  const r=cv.getBoundingClientRect();
  const px=(e.clientX-r.left)*cv.width/r.width,py=(e.clientY-r.top)*cv.height/r.height;
  const wx=view.x+(px-cv.width/2)/view.s,wy=view.y+(py-cv.height/2)/view.s;
  camX=wx*S-canvas.width/zoom/2;camY=wy*S-canvas.height/zoom/2;
  close();
});
cv.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const tg=e.target&&e.target.tagName;
  if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
  if(e.code==='KeyN'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();toggle();return;}
  if(!isOpen)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
  if(e.key==='+'||e.key==='='){zoomAt(1.4,cv.width/2,cv.height/2);}
  if(e.key==='-'){zoomAt(1/1.4,cv.width/2,cv.height/2);}
  e.stopImmediatePropagation();
},true);

const controls=$('controls');
if(controls){
  const b=mk('button',null,'🗺 Карта');b.title='Большая карта (N)';b.onclick=toggle;
  controls.appendChild(b);
}
window.__mfMap={open,close,toggle,addLayer,layers,isOpen:()=>isOpen,get view(){return view;}};
})();
