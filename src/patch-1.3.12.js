// 1.3.12 — на мобильных добавляет сверху кнопки «Меню» и «Инвентарь». ПК не трогаем.
(function(){
'use strict';
if(!window.__isMobile)return;
const bar=document.createElement('div');
bar.id='mfMobileTop';
bar.style.cssText='position:fixed;top:8px;right:8px;z-index:70;display:flex;gap:8px;align-items:center';
function btn(label,icon){
  const b=document.createElement('button');
  b.style.cssText='display:flex;align-items:center;gap:6px;padding:10px 14px;border-radius:10px;border:2px solid #0e1114;background:linear-gradient(#3a4a58,#22303a);color:#e8f1ff;font-size:15px;font-weight:bold;box-shadow:0 2px 8px #0008;cursor:pointer';
  b.innerHTML=icon+'<span>'+label+'</span>';
  return b;
}
const menu=btn('Меню','☰');
const inv=btn('Инвентарь','🎒');
menu.onclick=()=>{const p=document.getElementById('menuPanel');if(p)p.style.display='flex';};
inv.onclick=()=>{
  if(typeof toggleInv==='function'){toggleInv();return;}
  if(typeof openInv==='function'){openInv();return;}
  const b=document.getElementById('invBtn');if(b)b.click();
};
bar.append(menu,inv);
document.body.appendChild(bar);
// чтобы панель не мешала — можно перетащить пальцем
let drag=null;
bar.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,l:bar.offsetLeft,t:bar.offsetTop};bar.setPointerCapture(e.pointerId);});
bar.addEventListener('pointermove',e=>{if(!drag)return;bar.style.left=(drag.l+e.clientX-drag.x)+'px';bar.style.top=(drag.t+e.clientY-drag.y)+'px';bar.style.right='auto';});
bar.addEventListener('pointerup',()=>drag=null);
})();
