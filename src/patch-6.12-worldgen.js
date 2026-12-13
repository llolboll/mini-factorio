// 6.12 — своя генерация мира (как в Factorio) + предпросмотр, прямо на ГЛАВНОМ ЭКРАНЕ (под списком миров).
// Кнопки «Новый мир» (на главном экране и в меню игры) прокручивают к этой панели. В ней: название, зерно, пресеты и ползунки:
//  • Железо, медь, уголь: частота (сколько залежей), размер, плотность;
//  • Вода: частота и площадь; Лес: частота и размер; Нефть: частота и размер;
//  • Стартовая зона: размер и плотность стартовых залежей.
// Справа — предпросмотр карты 384×384 клетки вокруг старта: ползунки и зерно сразу перерисовывают его, тем же генератором, что и сама игра.
// Настройки хранятся в сохранении мира (поле genSettings), старые миры считаются «Стандарт» и не меняются.
// Ограничение: в сетевой игре гости не получают настройки генерации хоста (у них мир строится по стандартным).
(function(){
'use strict';
if(typeof genChunk!=='function'||typeof regionDeps!=='function'||typeof initWorld!=='function'||typeof WKINDS==='undefined'||typeof START_DEPS==='undefined'||typeof snapshot!=='function'||typeof restoreSave!=='function'||typeof generateMap!=='function'){
  console.warn('6.12: нет функций генерации — настройки мира выключены');return;
}
const clone=o=>JSON.parse(JSON.stringify(o));
const DEFAULT={iron:{f:1,s:1,d:1},copper:{f:1,s:1,d:1},coal:{f:1,s:1,d:1},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:1,s:1},start:{s:1,d:1}};
let GEN=clone(DEFAULT),cur=clone(DEFAULT);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function norm(s){
  const o=clone(DEFAULT);
  if(!s||typeof s!=='object')return o;
  for(const k in o)for(const p in o[k]){
    const v=s[k]&&Number(s[k][p]);
    if(Number.isFinite(v))o[k][p]=clamp(v,0,4);
  }
  return o;
}
const BASE_START=START_DEPS.map(d=>({r:d.r,d:d.d}));
function apply(s){
  GEN=norm(s);
  regCache.clear();
  START_DEPS.forEach((d,i)=>{
    const b=BASE_START[i];
    if(d.forest||d.t==='tree'){d.r=b.r;d.d=b.d;return;}
    d.r=clamp(Math.round(b.r*GEN.start.s),3,14);
    if(d.t==='water'){d.d=b.d;}else d.d=clamp(b.d*GEN.start.d,0.2,1);
  });
}
const isDefault=s=>JSON.stringify(norm(s))===JSON.stringify(DEFAULT);

regionDeps=function(rx,ry){
  const key=ry*100000+rx;
  let l=regCache.get(key);
  if(l)return l;
  l=[];
  const byType={ironOre:GEN.iron,copperOre:GEN.copper,coal:GEN.coal,water:GEN.water};
  WKINDS.forEach((k,i)=>{
    const g=byType[k.t]||{f:1,s:1,d:1};
    const exp=k.p*g.f;
    const n=Math.floor(exp+1e-9),fr=exp-n;
    for(let j=0;j<=n;j++){
      const exists=j<n||hrand(rx,ry,(j===0?10:10+100*j)+i)<fr;
      if(!exists)continue;
      const sj=j===0?0:100*j;
      const r0=k.r0+Math.floor(hrand(rx,ry,20+sj+i)*(k.r1-k.r0+1));
      const r=clamp(Math.round(r0*(g.s===undefined?1:g.s)),2,18);
      const dn=k.d0+hrand(rx,ry,40+sj+i)*(k.d1-k.d0);
      const d=k.t==='water'?dn:clamp(dn*(g.d===undefined?1:g.d),0.15,1);
      const m=r+3,span=WREG-2*m;
      l.push({t:k.t,ord:k.ord,salt:k.salt,forest:false,r,d,
        cx:rx*WREG+m+Math.floor(hrand(rx,ry,50+sj+i)*span),cy:ry*WREG+m+Math.floor(hrand(rx,ry,60+sj+i)*span)});
    }
  });
  const fe=1.3*GEN.forest.f,nfBase=Math.floor(fe+1e-9),frF=fe-nfBase;
  for(let j=0;j<=nfBase;j++){
    const exists=j<nfBase||hrand(rx,ry,70+100*(nfBase-1<0?0:nfBase-1))<frF;
    if(!exists)continue;
    const sj=j<2?0:100*j;
    const r0=5+Math.floor(hrand(rx,ry,71+j+sj)*6);
    const r=clamp(Math.round(r0*GEN.forest.s),2,18);
    const m=r+3,span=WREG-2*m;
    l.push({t:'tree',ord:10,salt:35+j,forest:true,r,d:1,
      cx:rx*WREG+m+Math.floor(hrand(rx,ry,80+j+sj)*span),cy:ry*WREG+m+Math.floor(hrand(rx,ry,85+j+sj)*span)});
  }
  regCache.set(key,l);
  return l;
};

const _gen=genChunk;
genChunk=function(cx,cy){
  const out=_gen.apply(this,arguments);
  const o=GEN.oil;
  if(o.f===1&&o.s===1)return out;
  for(let i=0;i<out.length;i++)if(out[i]===6)out[i]=0;
  if(o.f<=0||hrand(cx,cy,901)>=Math.min(1,0.16*o.f))return out;
  const x0=cx*WCH,y0=cy*WCH;
  const r=clamp(Math.round((4+Math.floor(hrand(cx,cy,902)*4))*o.s),2,12);
  const m=r+1,span=Math.max(1,WCH-2*m);
  const ox=x0+m+Math.floor(hrand(cx,cy,903)*span),oy=y0+m+Math.floor(hrand(cx,cy,904)*span);
  const sx=Math.floor(W/2),sy=Math.floor(H/2);
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const x=ox+dx,y=oy+dy;
    if(x<x0||y<y0||x>=x0+WCH||y>=y0+WCH||x<0||y<0||x>=W||y>=H)continue;
    if(Math.abs(x-sx)<70&&Math.abs(y-sy)<70)continue;
    const d=Math.sqrt(dx*dx+dy*dy);
    if(d>r)continue;
    const i=(y-y0)*WCH+(x-x0);
    if(out[i]===0&&hrand(x,y,905)<(d<r*0.6?0.95:0.5))out[i]=6;
  }
  return out;
};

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
    cur=clone(norm(n.settings));apply(cur);
    underground=[];
    initWorld(n.seed|0,[]);
    const cx=Math.floor(W/2),cy=Math.floor(H/2);
    ensureArea(cx-48,cy-48,cx+48,cy+48);
    return;
  }
  cur=clone(DEFAULT);apply(cur);
  return _gm.apply(this,arguments);
};

try{
  const raw=localStorage.getItem('mini-factorio-save-v1');
  if(raw&&raw.indexOf('"genSettings"')>=0){
    const d=JSON.parse(raw),g=norm(d.genSettings);
    if(!isDefault(g)){
      cur=clone(g);apply(g);
      initWorld(WORLD.seed,worldDeltas());
      ensureView();
    }
  }
}catch(e){console.warn('6.12: применение настроек загруженного мира',e);}

const PV={chunks:12};
const COL={0:[74,72,56],1:[45,111,168],2:[143,162,181],3:[214,122,58],4:[32,34,37],5:[46,107,52],6:[90,58,26]};
function preview(canvas,seed,settings){
  const size=PV.chunks*WCH,ctx2=canvas.getContext('2d');
  const img=ctx2.createImageData(size,size),data=img.data;
  const oldSeed=WORLD.seed,prev=clone(cur);
  const sx=Math.floor(W/2),sy=Math.floor(H/2),bx=sx-size/2,by=sy-size/2;
  const stats={iron:0,copper:0,coal:0,water:0,tree:0,oil:0};
  try{
    WORLD.seed=seed|0;
    apply(settings);
    for(let cy=0;cy<PV.chunks;cy++)for(let cx=0;cx<PV.chunks;cx++){
      const gx=Math.floor(bx/WCH)+cx,gy=Math.floor(by/WCH)+cy;
      const codes=genChunk(gx,gy);
      for(let ly=0;ly<WCH;ly++)for(let lx=0;lx<WCH;lx++){
        const c=codes[ly*WCH+lx],col=COL[c]||COL[0];
        const px=(cx*WCH+lx),py=(cy*WCH+ly),o=(py*size+px)*4;
        data[o]=col[0];data[o+1]=col[1];data[o+2]=col[2];data[o+3]=255;
        if(c===2)stats.iron++;else if(c===3)stats.copper++;else if(c===4)stats.coal++;else if(c===1)stats.water++;else if(c===5)stats.tree++;else if(c===6)stats.oil++;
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

const SL={
  iron:['Железо',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  copper:['Медь',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  coal:['Уголь',[['f','Частота',0,300],['s','Размер',30,300],['d','Плотность',30,120]]],
  water:['Вода',[['f','Частота',0,300],['s','Площадь',30,300]]],
  forest:['Лес',[['f','Частота',0,300],['s','Размер',30,300]]],
  oil:['Нефть',[['f','Частота',0,300],['s','Размер',30,300]]],
  start:['Стартовая зона',[['s','Размер залежей',50,200],['d','Плотность',30,120]]]
};
const PRESETS={
  'Стандарт':DEFAULT,
  'Богатый мир':{iron:{f:1.5,s:1.5,d:1.2},copper:{f:1.5,s:1.5,d:1.2},coal:{f:1.5,s:1.5,d:1.2},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:1.5,s:1.3},start:{s:1.5,d:1.2}},
  'Бедный мир':{iron:{f:.6,s:.6,d:.6},copper:{f:.6,s:.6,d:.6},coal:{f:.6,s:.6,d:.6},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:.6,s:.7},start:{s:.7,d:.7}},
  'Много воды':{iron:{f:1,s:1,d:1},copper:{f:1,s:1,d:1},coal:{f:1,s:1,d:1},water:{f:2.2,s:1.8},forest:{f:1,s:1},oil:{f:1,s:1},start:{s:1,d:1}},
  'Пустыня':{iron:{f:1,s:1,d:1},copper:{f:1,s:1,d:1},coal:{f:1,s:1,d:1},water:{f:.2,s:.7},forest:{f:.3,s:.6},oil:{f:1.2,s:1},start:{s:1,d:1}},
  'Редкие гиганты':{iron:{f:.4,s:2.2,d:1},copper:{f:.4,s:2.2,d:1},coal:{f:.4,s:2.2,d:1},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:1,s:1},start:{s:1.2,d:1}},
  'Без нефти':{iron:{f:1,s:1,d:1},copper:{f:1,s:1,d:1},coal:{f:1,s:1,d:1},water:{f:1,s:1},forest:{f:1,s:1},oil:{f:0,s:1},start:{s:1,d:1}}
};
const el=(t,css,txt)=>{const e=document.createElement(t);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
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
  left.append(row1,row2,row3);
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
    const s=clone(DEFAULT);
    Object.keys(SL).forEach(k=>SL[k][1].forEach(([p])=>{s[k][p]=Number(inputs[k+'.'+p].value)/100;}));
    return s;
  }
  function write(s){
    s=norm(s);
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
  [['Железо','#8fa2b5'],['Медь','#d67a3a'],['Уголь','#202225'],['Вода','#2d6fa8'],['Лес','#2e6b34'],['Нефть','#5a3a1a']].forEach(([n,c])=>{
    const s=el('span','display:inline-flex;align-items:center;gap:4px');
    s.append(el('i','display:inline-block;width:10px;height:10px;background:'+c+';border:1px solid #fff4'),document.createTextNode(n));leg.appendChild(s);
  });
  function draw(){
    const seed=parseInt(seedIn.value,10)||0;
    let st;
    try{st=preview(cv,seed,read());}catch(e){info.textContent='Ошибка предпросмотра: '+e.message;return;}
    const tot=PV.chunks*WCH*PV.chunks*WCH,pc=v=>(v/tot*100).toFixed(1)+'%';
    info.textContent='Предпросмотр '+PV.chunks*WCH+'×'+PV.chunks*WCH+' клеток вокруг старта (белый крест). Железо '+pc(st.iron)+' · медь '+pc(st.copper)+' · уголь '+pc(st.coal)+' · вода '+pc(st.water)+' · лес '+pc(st.tree)+' · нефть '+pc(st.oil);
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
