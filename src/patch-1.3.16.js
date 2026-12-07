// 1.3.16 — исправляет кнопку инвентаря через window.__mf.toggleInv, добавляет лог для панели зданий.
// Работает только на мобильных (window.__isMobile). ПК не трогаем.
(function(){
'use strict';
if(!window.__isMobile)return;
const $=id=>document.getElementById(id);
const M=window.__mf;
// ——— кнопки сверху ———
const bar=$('mfMobileTop')||document.createElement('div');
bar.id='mfMobileTop';
bar.style.cssText='position:fixed;top:8px;right:8px;z-index:80;display:flex;gap:8px;align-items:center';
if(!bar.parentNode)document.body.appendChild(bar);
function btn(label,icon){
  const b=document.createElement('button');
  b.style.cssText='display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:10px;border:2px solid #0e1114;background:linear-gradient(#3a4a58,#22303a);color:#e8f1ff;font-size:15px;font-weight:bold;box-shadow:0 2px 8px #0008;cursor:pointer';
  b.innerHTML=icon+'<span>'+label+'</span>';
  ['pointerdown','touchstart','mousedown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));
  return b;
}
const menu=btn('Меню','☰');
const inv=btn('Инвентарь','🎒');
menu.onclick=()=>{
  const p=$('menuPanel');
  if(!p)return;
  if(typeof toggleMenu==='function'){toggleMenu();return;}
  p.classList.toggle('open');
};
inv.onclick=()=>{
  if(M&&typeof M.toggleInv==='function'){M.toggleInv();return;}
  console.warn('1.3.16: window.__mf.toggleInv не найден');
  const b=$('invBtn');if(b)b.click();
};
bar.innerHTML='';
bar.append(menu,inv);
// ——— выдвижная панель зданий ———
const panel=document.createElement('div');
panel.id='mfBuildPanel';
panel.style.cssText='position:fixed;top:0;right:0;height:100%;width:min(420px,88vw);background:linear-gradient(#1a2530,#0e161e);border-left:3px solid #7fd4ff;box-shadow:-6px 0 24px #000a;z-index:75;transform:translateX(100%);transition:transform .25s ease;display:flex;flex-direction:column';
const head=document.createElement('div');
head.style.cssText='display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#22303a;border-bottom:2px solid #0e1114';
head.innerHTML='<b style="color:#7fd4ff;font-size:16px">🏗 Здания</b>';
const close=document.createElement('button');
close.textContent='✕';
close.style.cssText='background:#b33;border:none;color:#fff;border-radius:6px;padding:6px 12px;cursor:pointer;font-size:16px';
close.onclick=()=>panel.classList.remove('open');
head.appendChild(close);
panel.appendChild(head);
const grid=document.createElement('div');
grid.style.cssText='flex:1;overflow:auto;padding:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;align-content:start';
const side=$('sidebar');
if(side){
  const tools=Array.from(side.querySelectorAll('.sbtn')).filter(b=>!['deconstruct','copy','paste'].includes(b.dataset.tool));
  console.log('1.3.16: найдено зданий для панели —',tools.length);
  tools.forEach(b=>{
    const t=b.dataset.tool,svg=b.querySelector('svg'),tip=b.querySelector('.tip');
    const item=document.createElement('button');
    item.style.cssText='display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 4px;border-radius:8px;border:1px solid #33566e;background:#22303a;color:#e8f1ff;cursor:pointer';
    ['pointerdown','touchstart','mousedown'].forEach(ev=>item.addEventListener(ev,e=>e.stopPropagation()));
    if(svg)item.appendChild(svg.cloneNode(true));
    const lab=document.createElement('span');
    lab.style.cssText='font-size:11px;text-align:center';
    lab.textContent=tip?tip.textContent:t;
    item.appendChild(lab);
    item.onclick=()=>{if(typeof setTool==='function')setTool(t);panel.classList.remove('open');};
    grid.appendChild(item);
  });
}else console.warn('1.3.16: #sidebar не найден, панель зданий пустая');
panel.appendChild(grid);
document.body.appendChild(panel);
const toggle=btn('Здания','🏗');
toggle.onclick=()=>{console.log('1.3.16: кнопка Здания нажата');panel.classList.toggle('open');};
bar.appendChild(toggle);
// свайп вправо — закрыть
let sx=null;
panel.addEventListener('touchstart',e=>{if(e.touches.length===1)sx=e.touches[0].clientX;},{passive:true});
panel.addEventListener('touchend',e=>{if(sx!==null&&e.changedTouches.length){const dx=e.changedTouches[0].clientX-sx;if(dx>60)panel.classList.remove('open');}sx=null;},{passive:true});
})();
