// 1.4.36 — упрощение: в меню две плашки — «🎵 Музыка» и «🔊 Звук» (всё остальное), как изначально было. Просто два ползунка.
// • «🎵 Музыка» — вкл/выкл и ползунок громкости (настройки из window.__mfMusic, патч 1.4.28).
// • «🔊 Звук» — вкл/выкл и ползунок громкости (настройки из window.__mfSfx, патч 1.4.30 — клики, постройка, снос, добыча, конвейеры, фабрики).
// • Панель «🔊 Звук» (из 1.4.33–1.4.35) полностью убрана, кнопка #soundBtn тоже.
// • Настройки запоминаются.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};

// ——— убираем панель «🔊 Звук» и кнопку #soundBtn (из 1.4.33–1.4.35) ———
setTimeout(()=>{
  const ov=$('soundPanelOverlay');
  if(ov&&ov.parentNode)ov.parentNode.removeChild(ov);
  const sb=$('soundBtn');
  if(sb&&sb.parentNode)sb.parentNode.removeChild(sb);
},300);

// ——— плашка «🎵 Музыка» ———
(function(){
  const menu=$('menuPanel'),M=window.__mfMusic;
  if(!menu||!M||typeof M.setOn!=='function'){console.warn('1.4.36: нет меню или API музыки');return;}
  const box=mk('div','display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
  box.id='mfMusicMenu';
  const btn=mk('button','padding:6px 10px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:13px;cursor:pointer;white-space:nowrap');
  const sl=document.createElement('input');
  sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round(M.getVol()*100));
  sl.style.cssText='flex:1;min-width:0';sl.title='Громкость музыки';
  const label=()=>{btn.textContent=M.isOn()?'🎵 Музыка: вкл':'🔇 Музыка: выкл';};
  btn.onclick=()=>{M.setOn(!M.isOn());label();};
  sl.oninput=()=>{M.setVol(sl.value/100);};
  label();
  ['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
  box.append(btn,sl);
  const sg=$('saveGame');
  if(sg)menu.insertBefore(box,sg);else menu.appendChild(box);
})();

// ——— плашка «🔊 Звук» (всё остальное) ———
(function(){
  const menu=$('menuPanel'),S=window.__mfSfx;
  if(!menu||!S||typeof S.play!=='function'){console.warn('1.4.36: нет меню или API звуков');return;}
  const box=mk('div','display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
  box.id='mfSfxMenu';
  const btn=mk('button','padding:6px 10px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:13px;cursor:pointer;white-space:nowrap');
  const sl=document.createElement('input');
  sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round((S.getVol?S.getVol():0.5)*100));
  sl.style.cssText='flex:1;min-width:0';sl.title='Громкость звуков';
  const label=()=>{btn.textContent=S.isOn()?'🔊 Звук: вкл':'🔇 Звук: выкл';};
  btn.onclick=()=>{S.setOn(!S.isOn());label();};
  sl.oninput=()=>{if(S.setVol)S.setVol(sl.value/100);};
  label();
  ['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
  box.append(btn,sl);
  const mm=$('mfMusicMenu'),sg=$('saveGame');
  if(mm&&mm.parentNode===menu)menu.insertBefore(box,mm.nextSibling);
  else if(sg)menu.insertBefore(box,sg);
  else menu.appendChild(box);
})();
})();
