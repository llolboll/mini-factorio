// 5.10 (отсыпка) — из 10 камня крафтится 1 отсыпка. Отсыпка ставится только на воду и превращает клетку в землю.
// • Рецепт «Отсыпка» в категории «Логистика»: 10 камня → 1 отсыпка (1 с).
// • Инструмент «Отсыпка» (⛰ в панели и в каталоге хотбара). ЛКМ (или зажатие) на воде: тратит 1 отсыпку и делает клетку землёй.
//   На суше и на зданиях не ставится. ПКМ по засыпанной клетке ничего не возвращает: отсыпка уходит в землю навсегда.
// • Изменение местности пишется в обычные отличия мира от seed, поэтому сохраняется в мир и синхронизируется в сетевой игре (5.05).
(function(){
'use strict';
const mf=window.__mf;
const $=id=>document.getElementById(id);
if(!mf||!mf.inv||!mf.add||!mf.spend||!mf.ITEMS||!mf.CAT||!mf.R||!mf.RB||typeof placeAt!=='function'||typeof drawGhost!=='function'){
  console.warn('5.10: нет нужного API — отсыпка выключена');return;
}
const ID='landfill';
const toast=m=>{try{if(mf.toast)mf.toast(m);}catch(e){}};

// ——— предмет, имя, иконка, категория ———
if(mf.ITEMS.indexOf(ID)<0)mf.ITEMS.push(ID);
try{names[ID]='Отсыпка';}catch(e){}
mf.CAT[ID]='build';
mf.SV[ID]='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
  '<path d="M3 25l6-10 6 4 5-7 9 13z" fill="#9a7b4f" stroke="#4a3517" stroke-width="1.6"/>'+
  '<path d="M3 25h26" stroke="#4a3517" stroke-width="1.6"/>'+
  '<circle cx="11" cy="21" r="1.9" fill="#b9bec3" stroke="#4a4f54" stroke-width="1"/>'+
  '<circle cx="17" cy="23" r="1.5" fill="#a0a5aa" stroke="#4a4f54" stroke-width="1"/>'+
  '<circle cx="22" cy="19" r="2.1" fill="#c9cdd2" stroke="#4a4f54" stroke-width="1"/>'+
  '<path d="M6 25l2-3M20 25l1.5-2.5" stroke="#6e5330" stroke-width="1.2"/></svg>';

// ——— рецепт: 10 камня -> 1 отсыпка ———
if(!mf.RB[ID]){
  const r={id:ID,out:ID,n:1,in:{stone:10},t:1,cat:'log'};
  mf.R.push(r);mf.RB[ID]=r;
}

// ——— кнопка инструмента (до инициализации хотбара) ———
const side=$('sidebar');
if(side&&!side.querySelector('[data-tool="'+ID+'"]')){
  const b=document.createElement('button');
  b.className='sbtn';b.dataset.tool=ID;
  b.innerHTML=mf.SV[ID]+'<span class="tip">Отсыпка: ставится на воду (10 камня → 1)</span>';
  b.onclick=()=>setTool(ID);
  side.appendChild(b);
}

// ——— превращение воды в землю ———
function fill(x,y){
  if(x<0||y<0||x>=W||y>=H)return false;
  if(typeof ensureArea==='function')try{ensureArea(x,y,x,y);}catch(e){}
  const row=grid[y],cell=row&&row[x];
  if(!cell||cell.type!=='water')return false;
  if(buildingAt(x,y))return false;
  if((mf.inv()[ID]||0)<1){toast('Нет отсыпки в инвентаре (10 камня → 1)');return false;}
  mf.spend(ID,1);
  cell.type='ground';
  if(typeof window.__mfInvalidateTile==='function'){
    window.__mfInvalidateTile(x,y);
    if(x>0)window.__mfInvalidateTile(x-1,y);
    if(y>0)window.__mfInvalidateTile(x,y-1);
    if(x<W-1)window.__mfInvalidateTile(x+1,y);
    if(y<H-1)window.__mfInvalidateTile(x,y+1);
  }
  return true;
}
const _pa=placeAt;
placeAt=function(x,y,fromDrag){
  if(tool===ID){
    if(x<0||y<0||x>=W||y>=H)return;
    const cell=grid[y]&&grid[y][x];
    if(cell&&cell.type==='water')fill(x,y);else toast('Отсыпку можно ставить только на воду');
    return;
  }
  return _pa.apply(this,arguments);
};

// ——— призрак под курсором ———
const _dg=drawGhost;
drawGhost=function(){
  if(tool!==ID)return _dg.apply(this,arguments);
  if(mouseX<0||mouseY<0||!grid[mouseY])return;
  const cell=grid[mouseY][mouseX];
  const sz=S*zoom,px=(mouseX*S-camX)*zoom,py=(mouseY*S-camY)*zoom;
  const has=(mf.inv()[ID]||0)>=1;
  const ok=!!cell&&cell.type==='water'&&!buildingAt(mouseX,mouseY)&&has;
  ctx.fillStyle=ok?'rgba(154,123,79,.55)':'rgba(255,90,90,.35)';
  ctx.fillRect(px,py,sz,sz);
  ctx.strokeStyle=ok?'#7ee787':'#ff5555';ctx.lineWidth=2*zoom;
  ctx.strokeRect(px+zoom,py+zoom,sz-2*zoom,sz-2*zoom);
  ctx.lineWidth=1;
};

// ——— кнопка на сенсорной панели ———
const box=$('controls');
if(box&&!box.querySelector('[data-tool="'+ID+'"]')){
  const b=document.createElement('button');
  b.dataset.tool=ID;b.textContent='⛰ Отсыпка';
  b.onclick=()=>setTool(tool===ID?null:ID);
  box.appendChild(b);
}
})();
