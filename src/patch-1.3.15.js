// 1.3.15 — на мобильных: исправлена кнопка инвентаря, скрыты миникарта и график энергии сверху.
// Работает только на мобильных (window.__isMobile). ПК не трогаем.
(function(){
'use strict';
if(!window.__isMobile)return;
const $=id=>document.getElementById(id);
// ——— исправление кнопки инвентаря ———
const inv=$('mfInvBtn');
if(inv){
  inv.onclick=()=>{
    if(typeof toggleInv==='function'){toggleInv();return;}
    if(typeof openInv==='function'){openInv();return;}
    const b=$('invBtn');if(b)b.click();
  };
}
// ——— скрыть миникарту ———
const mm=$('minimap');
if(mm)mm.style.display='none';
// ——— скрыть график энергии ———
const eg=$('energyGraph');
if(eg)eg.style.display='none';
})();
