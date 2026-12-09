// 1.4.27 — разделители как в Factorio: приоритет входа, приоритет выхода и фильтр. Старые разделители становятся новыми автоматически (настройки по умолчанию = прежнее поведение).
// • Инструмент «⚙ Настройка разделителя» (кнопка справа): кликни по разделителю — откроется панель. «Левый/правый» считаются по ходу движения ленты.
// • Приоритет входа: предметы с выбранного входа проходят первыми, второй вход пропускается, только когда выбранный пуст или заблокирован.
// • Приоритет выхода: сначала выбранный выход; если он забит — предмет идёт на второй.
// • Фильтр: выбранный предмет идёт только на выбранную сторону, все остальные — только на противоположную (если сторона занята, предмет ждёт, как в Factorio). Фильтр сильнее приоритета выхода.
// • Без настроек разделитель, как раньше, чередует выходы и при забитом выходе отдаёт на второй.
// • Настройки хранятся в самом разделителе (поля inPrio, outPrio, fltItem, fltSide) и попадают в сохранение, файл и базу.
// • Вид: поверх старой картинки рисуется новый корпус со стрелками, метками приоритета (голубая — вход, зелёная — выход) и значком фильтра с цветом предмета.
(function(){
'use strict';
const need=['updateSplitters','placeAt','drawGhost','draw','setTool'];
for(const n of need){if(typeof window[n]!=='function'){console.warn('1.4.27: не найдена функция '+n+' — новые разделители выключены');return;}}
if(typeof dirs==='undefined'||typeof buildingAt!=='function'||typeof putOnBelt!=='function'){console.warn('1.4.27: нет dirs/buildingAt/putOnBelt — новые разделители выключены');return;}
const $=id=>document.getElementById(id);
const sidesOf=sp=>{
  const a=sp.parts[0],b=sp.parts[1],d=dirs[sp.dir];
  return (d[0]*(b.y-a.y)-d[1]*(b.x-a.x))>0?{L:0,R:1}:{L:1,R:0};
};
const splList=()=>typeof window.__mfBlist==='function'?window.__mfBlist('splitter'):buildings.filter(b=>b.type==='splitter'&&b.parts&&b.parts[0]===b);

// ——— логика ———
updateSplitters=function(){
  const list=splList();
  for(let n=0;n<list.length;n++){
    const sp=list[n];
    if(!sp.parts||sp.parts.length<2)continue;
    const d=dirs[sp.dir],sd=sidesOf(sp);
    let inOrder=[0,1];
    if(sp.inPrio==='L'||sp.inPrio==='R'){const pi=sd[sp.inPrio];inOrder=[pi,1-pi];}
    for(let k=0;k<2;k++){
      const part=sp.parts[inOrder[k]];
      if(!part||!part.buffer)continue;
      const item=part.buffer.item;
      let order;
      if(sp.fltItem&&(sp.fltSide==='L'||sp.fltSide==='R')){
        const fi=sd[sp.fltSide];
        order=[item===sp.fltItem?fi:1-fi];
      }else if(sp.outPrio==='L'||sp.outPrio==='R'){
        const oi=sd[sp.outPrio];order=[oi,1-oi];
      }else order=sp.side===0?[0,1]:[1,0];
      for(let t=0;t<order.length;t++){
        const idx=order[t],outPart=sp.parts[idx];
        const out=buildingAt(outPart.x+d[0],outPart.y+d[1]);
        if(isBeltLike(out)&&out.dir!==(sp.dir+2)%4&&!(out.type==='ubelt'&&out.role==='out')){
          const lane=part.buffer.lane;
          if(putOnBelt(out,item,lane)||putOnBelt(out,item,1-lane)){
            part.buffer=null;sp.side=1-idx;break;
          }
        }
      }
    }
  }
};

// ——— панель настройки ———
let cur=null;
const panel=document.createElement('div');
panel.className='panel';
panel.style.cssText='position:fixed;left:8px;top:90px;z-index:12;display:none;flex-direction:column;gap:7px;padding:9px;width:212px';
['mousedown','touchstart','wheel'].forEach(ev=>panel.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
document.body.appendChild(panel);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
const BTN='flex:1;padding:6px 0;font-size:12px;border-radius:6px;border:1px solid #33566e;background:#22303a;color:#e8f1ff;cursor:pointer';
function group(title,opts,get,set){
  const box=mk('div','display:flex;flex-direction:column;gap:4px');
  box.appendChild(mk('div','color:#ffd166;font-weight:bold;font-size:12px',title));
  const row=mk('div','display:flex;gap:4px');
  opts.forEach(o=>{
    const b=mk('button',BTN,o[1]);
    if(get()===o[0])b.style.outline='2px solid #ffd166';
    b.onclick=()=>{set(o[0]);build();};
    row.appendChild(b);
  });
  box.appendChild(row);
  return box;
}
function build(){
  panel.textContent='';
  if(!cur){panel.style.display='none';return;}
  const sp=cur;
  panel.appendChild(mk('div','color:#7fd4ff;font-weight:bold;font-size:14px','⚙ Разделитель'));
  panel.appendChild(group('Приоритет входа',[['','Нет'],['L','Левый'],['R','Правый']],()=>sp.inPrio||'',v=>{sp.inPrio=v;}));
  panel.appendChild(group('Приоритет выхода',[['','Нет'],['L','Левый'],['R','Правый']],()=>sp.outPrio||'',v=>{sp.outPrio=v;}));
  const fb=mk('div','display:flex;flex-direction:column;gap:4px');
  fb.appendChild(mk('div','color:#ffd166;font-weight:bold;font-size:12px','Фильтр'));
  const sel=mk('select','padding:5px;border-radius:6px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:12px');
  const o0=document.createElement('option');o0.value='';o0.textContent='— без фильтра —';sel.appendChild(o0);
  Object.keys(itemColors).forEach(k=>{
    const o=document.createElement('option');o.value=k;o.textContent=(typeof names!=='undefined'&&names[k])||k;
    if(sp.fltItem===k)o.selected=true;sel.appendChild(o);
  });
  sel.onchange=()=>{sp.fltItem=sel.value;if(sel.value&&sp.fltSide!=='L'&&sp.fltSide!=='R')sp.fltSide='L';build();};
  ['mousedown','touchstart'].forEach(ev=>sel.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
  fb.appendChild(sel);
  panel.appendChild(fb);
  panel.appendChild(group('Куда идёт фильтр',[['L','Левый'],['R','Правый']],()=>sp.fltSide||'L',v=>{sp.fltSide=v;}));
  panel.appendChild(mk('div','font-size:11px;color:#9fb8c9;line-height:1.35','Левый/правый — по ходу ленты. С фильтром выбранный предмет идёт только на выбранную сторону, остальные — на другую.'));
  const close=mk('button',BTN+';flex:none','Закрыть');
  close.onclick=()=>{cur=null;build();};
  panel.appendChild(close);
  panel.style.display='flex';
}
function sync(){
  if(tool!=='splitcfg'&&cur){cur=null;build();}
  if(cur&&buildings.indexOf(cur)<0){cur=null;build();}
}
setInterval(sync,300);

// ——— инструмент ———
const side=$('sidebar');
const SVG='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="9" width="24" height="14" rx="3" fill="#56626d" stroke="#1b2229" stroke-width="1.5"/><path d="M9 16h6M12 13l3 3-3 3M20 12l4 4M20 20l4-4" stroke="#f0c040" stroke-width="2"/><circle cx="26" cy="6" r="3" fill="#7fd4ff" stroke="#1b2229" stroke-width="1"/></svg>';
if(side&&!side.querySelector('[data-tool="splitcfg"]')){
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool='splitcfg';
  b.innerHTML=SVG+'<span class="tip">Настройка разделителя: приоритеты и фильтр (клик по разделителю)</span>';
  b.onclick=()=>setTool('splitcfg');
  side.appendChild(b);
}
const _pa=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool==='splitcfg'){
    if(fromDrag)return;
    const b=buildingAt(x,y);
    if(b&&b.type==='splitter'&&b.parts){cur=b.parts[0];build();}
    return;
  }
  return _pa.apply(this,arguments);
};
const _dg=drawGhost;
drawGhost=function(){
  if(tool!=='splitcfg')return _dg.apply(this,arguments);
  if(mouseX<0||mouseY<0)return;
  const b=buildingAt(mouseX,mouseY);
  if(!b||b.type!=='splitter'||!b.parts)return;
  const ps=b.parts,x0=Math.min(ps[0].x,ps[1].x),y0=Math.min(ps[0].y,ps[1].y),w=Math.abs(ps[0].x-ps[1].x)+1,h=Math.abs(ps[0].y-ps[1].y)+1;
  const sz=S*zoom,px=(x0*S-camX)*zoom,py=(y0*S-camY)*zoom;
  ctx.strokeStyle='#7fd4ff';ctx.lineWidth=3*zoom;ctx.setLineDash([6*zoom,4*zoom]);
  ctx.strokeRect(px+1.5*zoom,py+1.5*zoom,w*sz-3*zoom,h*sz-3*zoom);ctx.setLineDash([]);ctx.lineWidth=1;
};
const _set=setTool;
setTool=function(){const r=_set.apply(this,arguments);sync();return r;};

// ——— новый вид поверх старого ———
function tri(px,py,d,r,col){
  const nx=-d[1],ny=d[0];
  ctx.beginPath();
  ctx.moveTo(px+d[0]*r,py+d[1]*r);
  ctx.lineTo(px-d[0]*r*0.6+nx*r*0.85,py-d[1]*r*0.6+ny*r*0.85);
  ctx.lineTo(px-d[0]*r*0.6-nx*r*0.85,py-d[1]*r*0.6-ny*r*0.85);
  ctx.closePath();ctx.fillStyle=col;ctx.fill();
}
function overlay(){
  const list=splList(),sz=S*zoom,cw=ctx.canvas.width,ch=ctx.canvas.height;
  for(let n=0;n<list.length;n++){
    const sp=list[n];
    if(!sp.parts||sp.parts.length<2)continue;
    const a=sp.parts[0],b=sp.parts[1],d=dirs[sp.dir];
    const x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),w=Math.abs(a.x-b.x)+1,h=Math.abs(a.y-b.y)+1;
    const px=(x0*S-camX)*zoom,py=(y0*S-camY)*zoom;
    if(px+w*sz<0||py+h*sz<0||px>cw||py>ch)continue;
    ctx.fillStyle='#56626d';ctx.fillRect(px+2*zoom,py+2*zoom,w*sz-4*zoom,h*sz-4*zoom);
    ctx.strokeStyle='#1b2229';ctx.lineWidth=2.5*zoom;ctx.strokeRect(px+2*zoom,py+2*zoom,w*sz-4*zoom,h*sz-4*zoom);
    ctx.fillStyle='#3b454e';
    if(d[0]!==0)ctx.fillRect(px+4*zoom,py+sz-1.5*zoom,sz-8*zoom,3*zoom);else ctx.fillRect(px+sz-1.5*zoom,py+4*zoom,3*zoom,sz-8*zoom);
    ctx.lineWidth=1;
    if(sz<9)continue;
    const sd=sidesOf(sp);
    sp.parts.forEach((part,i)=>{
      const cx=(part.x*S-camX)*zoom+sz/2,cy=(part.y*S-camY)*zoom+sz/2;
      tri(cx,cy,d,sz*0.2,'#f0c040');
      if(part.buffer){
        ctx.beginPath();ctx.arc(cx-d[0]*sz*0.22,cy-d[1]*sz*0.22,sz*0.11,0,Math.PI*2);
        ctx.fillStyle=(typeof itemColors!=='undefined'&&itemColors[part.buffer.item])||'#ddd';ctx.fill();
        ctx.strokeStyle='#0e1114';ctx.lineWidth=1;ctx.stroke();
      }
      if((sp.inPrio==='L'||sp.inPrio==='R')&&sd[sp.inPrio]===i)tri(cx-d[0]*sz*0.38,cy-d[1]*sz*0.38,d,sz*0.14,'#7fd4ff');
      if((sp.outPrio==='L'||sp.outPrio==='R')&&sd[sp.outPrio]===i)tri(cx+d[0]*sz*0.38,cy+d[1]*sz*0.38,d,sz*0.14,'#52e07a');
      if(sp.fltItem&&sd[sp.fltSide]===i){
        const fx=cx+d[0]*sz*0.34,fy=cy+d[1]*sz*0.34;
        ctx.beginPath();ctx.arc(fx,fy,sz*0.13,0,Math.PI*2);
        ctx.fillStyle=(typeof itemColors!=='undefined'&&itemColors[sp.fltItem])||'#fff';ctx.fill();
        ctx.lineWidth=Math.max(1,1.5*zoom);ctx.strokeStyle='#fff';ctx.stroke();ctx.lineWidth=1;
      }
    });
  }
}
const _d=draw;
draw=function(){const r=_d.apply(this,arguments);try{overlay();}catch(e){}return r;};
window.__mfSplitters={sides:sidesOf};
})();
