// 5.16 — разделители как в Factorio: приоритет входа, приоритет выхода и фильтр предмета. Настройки — в мини-окне по клику на разделитель.
// Разделитель в игре — две клетки (parts[0] и parts[1]) с общим массивом parts; настройки хранятся в sp.cfg на parts[0], поэтому попадают в сохранение
// и в базу вместе со зданием. «Левый/правый» считается по ходу движения ленты.
//   • Приоритет входа: предмет с приоритетного входа получает выход первым. Без приоритета входы обслуживаются по очереди (балансировка).
//   • Приоритет выхода: предметы идут на выбранный выход, пока он принимает; если занят — на второй. Без приоритета выходы чередуются (балансировка).
//   • Фильтр: выбранный предмет идёт только на выбранную сторону, все остальные предметы — только на противоположную. Фильтр сильнее приоритета выхода.
// Разделители без настроек работают старым кодом belts.js без изменений. В сетевой игре настраивает только хост.
(function(){
'use strict';
if(typeof updateSplitters!=='function'||typeof placeAt!=='function'||typeof putOnBelt!=='function'||typeof buildingAt!=='function'||typeof dirs==='undefined'){
  console.warn('5.16: не найдены функции разделителей — настройки разделителей выключены');return;
}
const OPP={L:'R',R:'L'};
const NAME={L:'Левый',R:'Правый'};
const hasCfg=sp=>!!sp.cfg&&(sp.cfg.inPrio||sp.cfg.outPrio||sp.cfg.filter);
const head=b=>(b&&b.type==='splitter'&&b.parts&&b.parts[0])||null;

function sidesOf(sp){
  const d=dirs[sp.dir],r=[-d[1],d[0]],a=sp.parts[0],b=sp.parts[1];
  const da=a.x*r[0]+a.y*r[1],db=b.x*r[0]+b.y*r[1];
  return da>db?['R','L']:['L','R'];
}
function validOut(sp,o){
  return isBeltLike(o)&&o.dir!==(sp.dir+2)%4&&!(o.type==='ubelt'&&o.role==='out');
}
function runCfg(sp){
  const c=sp.cfg,d=dirs[sp.dir],sd=sidesOf(sp),idxOf=s=>sd.indexOf(s);
  let order;
  if(c.inPrio&&idxOf(c.inPrio)>=0)order=[idxOf(c.inPrio),1-idxOf(c.inPrio)];
  else{sp.sflip=!sp.sflip;order=sp.sflip?[1,0]:[0,1];}
  order.forEach(pi=>{
    const part=sp.parts[pi];
    if(!part||!part.buffer)return;
    const item=part.buffer.item,lane=part.buffer.lane;
    let outIdx,plain=false;
    if(c.filter&&(c.filterSide==='L'||c.filterSide==='R')){
      const want=item===c.filter?c.filterSide:OPP[c.filterSide];
      outIdx=[idxOf(want)];
    }else if(c.outPrio&&idxOf(c.outPrio)>=0){
      outIdx=[idxOf(c.outPrio),1-idxOf(c.outPrio)];
    }else{outIdx=sp.side===0?[0,1]:[1,0];plain=true;}
    for(const idx of outIdx){
      const op=sp.parts[idx],out=buildingAt(op.x+d[0],op.y+d[1]);
      if(!validOut(sp,out))continue;
      if(putOnBelt(out,item,lane)||putOnBelt(out,item,1-lane)){
        part.buffer=null;
        if(plain)sp.side=1-idx;
        break;
      }
    }
  });
}
const _update=updateSplitters;
updateSplitters=function(){
  const mine=[];
  for(let i=0;i<buildings.length;i++){
    const b=buildings[i];
    if(b.type==='splitter'&&b.parts&&b.parts[0]===b&&hasCfg(b))mine.push(b);
  }
  if(!mine.length)return _update.apply(this,arguments);
  mine.forEach(sp=>{sp.__parts=sp.parts;sp.parts=null;});
  let r;
  try{r=_update.apply(this,arguments);}
  finally{mine.forEach(sp=>{sp.parts=sp.__parts;delete sp.__parts;});}
  mine.forEach(runCfg);
  return r;
};

// ——— мини-окно ———
let panel=null,cur=null;
const nm=k=>{try{return (names&&names[k])||k;}catch(e){return k;}};
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
function cfgOf(sp){if(!sp.cfg)sp.cfg={inPrio:null,outPrio:null,filter:null,filterSide:'R'};return sp.cfg;}
function tidy(sp){if(sp.cfg&&!sp.cfg.inPrio&&!sp.cfg.outPrio&&!sp.cfg.filter)delete sp.cfg;}
function mk(tag,txt,css){const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(css)e.style.cssText=css;return e;}
function seg(title,hint,vals,get,set){
  const row=mk('div',undefined,'margin:8px 0');
  row.appendChild(mk('div',title,'font-weight:bold;color:#e8f1ff;font-size:13px'));
  if(hint)row.appendChild(mk('div',hint,'color:#8fa6b8;font-size:11px;margin-bottom:3px'));
  const bar=mk('div',undefined,'display:flex;gap:4px');
  vals.forEach(v=>{
    const b=mk('button',v[1],'flex:1;padding:6px 4px;border-radius:7px;border:1px solid #33566e;cursor:pointer;font-size:12px;color:#e8f1ff');
    b.dataset.v=v[0]===null?'':v[0];
    b.onclick=()=>{set(v[0]);render();};
    bar.appendChild(b);
  });
  row.appendChild(bar);
  row._sync=()=>Array.from(bar.children).forEach(b=>{const on=(get()===null?'':get())===b.dataset.v;b.style.background=on?'#1a7fb0':'#1b2c3a';b.style.borderColor=on?'#7fd4ff':'#33566e';});
  return row;
}
let rows=[],sel=null,fSideRow=null;
function build(){
  panel=mk('div',undefined,'position:fixed;right:12px;top:70px;width:250px;z-index:60;background:rgba(10,20,30,.96);border:1px solid #33566e;border-radius:12px;padding:10px 12px;color:#9fb8c9;font-family:Arial,sans-serif;font-size:13px;display:none;box-shadow:0 6px 24px rgba(0,0,0,.5)');
  panel.id='mfSplitPanel';
  const head=mk('div',undefined,'display:flex;justify-content:space-between;align-items:center');
  head.appendChild(mk('b','Разделитель','color:#7fd4ff;font-size:15px'));
  const x=mk('button','✕','border:none;background:none;color:#9fb8c9;font-size:16px;cursor:pointer');
  x.onclick=close;head.appendChild(x);panel.appendChild(head);
  panel.appendChild(mk('div','«Левый» и «правый» — по ходу движения ленты.','color:#8fa6b8;font-size:11px;margin-top:2px'));
  const sides=[[null,'Нет'],['L','Левый'],['R','Правый']];
  const g=()=>cur&&cur.cfg;
  rows=[
    seg('Приоритет входа','Чей предмет идёт первым, если выход занят',sides,()=>(g()&&g().inPrio)||null,v=>{cfgOf(cur).inPrio=v;tidy(cur);}),
    seg('Приоритет выхода','Куда идут предметы, пока выход принимает',sides,()=>(g()&&g().outPrio)||null,v=>{cfgOf(cur).outPrio=v;tidy(cur);})
  ];
  rows.forEach(r=>panel.appendChild(r));
  const fr=mk('div',undefined,'margin:8px 0');
  fr.appendChild(mk('div','Фильтр предмета','font-weight:bold;color:#e8f1ff;font-size:13px'));
  fr.appendChild(mk('div','Выбранный предмет — только на выбранную сторону, остальные — на противоположную','color:#8fa6b8;font-size:11px;margin-bottom:3px'));
  sel=mk('select',undefined,'width:100%;padding:6px;border-radius:7px;background:#0f1c26;color:#e8f1ff;border:1px solid #33566e');
  sel.onchange=()=>{const c=cfgOf(cur);c.filter=sel.value||null;if(!c.filterSide)c.filterSide='R';tidy(cur);render();};
  fr.appendChild(sel);panel.appendChild(fr);
  fSideRow=seg('Фильтр идёт на сторону',null,[['L','Левый'],['R','Правый']],()=>(g()&&g().filterSide)||'R',v=>{cfgOf(cur).filterSide=v;});
  panel.appendChild(fSideRow);
  const clr=mk('button','Сбросить всё','width:100%;margin-top:4px;padding:7px;border-radius:8px;border:none;background:#6b2d2d;color:#fff;cursor:pointer');
  clr.onclick=()=>{if(cur){delete cur.cfg;}render();};
  panel.appendChild(clr);
  document.body.appendChild(panel);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
}
function fillItems(){
  const keys=(typeof itemColors!=='undefined')?Object.keys(itemColors):[];
  sel.textContent='';
  const o0=document.createElement('option');o0.value='';o0.textContent='— без фильтра —';sel.appendChild(o0);
  keys.sort((a,b)=>nm(a).localeCompare(nm(b),'ru')).forEach(k=>{const o=document.createElement('option');o.value=k;o.textContent=nm(k);sel.appendChild(o);});
}
function render(){
  if(!panel||!cur)return;
  rows.forEach(r=>r._sync());
  sel.value=(cur.cfg&&cur.cfg.filter)||'';
  fSideRow.style.display=(cur.cfg&&cur.cfg.filter)?'block':'none';
  fSideRow._sync();
}
function close(){if(panel)panel.style.display='none';cur=null;}
function open(sp){
  try{const n=window.__mfNet;if(n&&typeof n.role==='function'&&n.role()==='guest'){toast('В сетевой игре разделители настраивает хост');return;}}catch(e){}
  if(!panel){build();}
  fillItems();
  cur=sp;panel.style.display='block';render();
}
setInterval(()=>{if(cur&&buildings.indexOf(cur)<0)close();},500);

const _placeAt=placeAt;
placeAt=function(x,y,fromDrag){
  if(!fromDrag&&x>=0&&y>=0&&x<W&&y<H){
    const sp=head(buildingAt(x,y));
    if(sp){open(sp);return;}
  }
  return _placeAt.apply(this,arguments);
};
window.__mfSplitter={open:open,runCfg:runCfg,sidesOf:sidesOf};
})();
