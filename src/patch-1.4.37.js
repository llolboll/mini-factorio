// 1.4.37 — две плашки в меню: «🎵 Музыка» и «🔊 Звук» (всё остальное), у каждой вкл/выкл и ползунок.
// Исправлено: раньше падало на S.setOn.bind (у window.__mfSfx не было setOn/getVol/setVol — теперь они есть в 1.4.30).
// Старые плашки (из 1.4.29/1.4.30), панель «Звук» и кнопку #soundBtn удаляю перед созданием новых, чтобы не было дублей.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
['mfMusicMenu','mfSfxMenu','soundPanelOverlay','soundBtn'].forEach(id=>{const e=$(id);if(e&&e.parentNode)e.parentNode.removeChild(e);});
function makeBox(id,label,getOn,setOn,getVol,setVol){
  const menu=$('menuPanel');
  if(!menu){console.warn('1.4.37: нет menuPanel');return;}
  const box=mk('div','display:flex;align-items:center;gap:8px;margin:6px 0;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.06)');
  box.id=id;
  const btn=mk('button','padding:6px 10px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:13px;cursor:pointer;white-space:nowrap');
  const sl=document.createElement('input');
  sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round(getVol()*100));
  sl.style.cssText='flex:1;min-width:0';sl.title='Громкость';
  const lab=()=>{btn.textContent=(getOn()?'🔊':'🔇')+' '+label;};
  btn.onclick=()=>{setOn(!getOn());lab();};
  sl.oninput=()=>{setVol(sl.value/100);};
  lab();
  ['mousedown','touchstart','pointerdown'].forEach(ev=>{box.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
  box.append(btn,sl);
  const sg=$('saveGame');
  if(sg)menu.insertBefore(box,sg);else menu.appendChild(box);
}
function fallback(onKey,volKey,defVol){
  let on=true,vol=defVol;
  try{const o=localStorage.getItem(onKey),v=parseFloat(localStorage.getItem(volKey));if(o==='0')on=false;if(v>=0&&v<=1)vol=v;}catch(e){}
  const save=()=>{try{localStorage.setItem(onKey,on?'1':'0');localStorage.setItem(volKey,String(vol));}catch(e){}};
  return {isOn:()=>on,setOn:v=>{on=!!v;save();},getVol:()=>vol,setVol:v=>{vol=Math.max(0,Math.min(1,+v||0));save();}};
}
let M=window.__mfMusic;
if(!(M&&typeof M.setOn==='function'&&typeof M.getVol==='function')){console.warn('1.4.37: нет API музыки, плашка без звука');M=fallback('mf-music-on','mf-music-vol',0.25);}
makeBox('mfMusicMenu','Музыка',()=>M.isOn(),v=>M.setOn(v),()=>M.getVol(),v=>M.setVol(v));
let S=window.__mfSfx;
if(!(S&&typeof S.setOn==='function'&&typeof S.getVol==='function'&&typeof S.setVol==='function')){console.warn('1.4.37: нет полного API звуков, плашка без звука');S=fallback('mf-sfx-on','mf-sfx-vol',0.5);}
makeBox('mfSfxMenu','Звук',()=>S.isOn(),v=>S.setOn(v),()=>S.getVol(),v=>S.setVol(v));
})();
