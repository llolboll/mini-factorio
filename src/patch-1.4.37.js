// 1.4.37 — фикс: плашки «🎵 Музыка» и «🔊 Звук» теперь точно появляются.
// Проблема: window.__mfMusic и window.__mfSfx могли не быть определены к моменту выполнения патча 1.4.36, или menuPanel не был в DOM — плашки не создавались.
// Исправление:
// 1) Проверяю window.__mfMusic и window.__mfSfx, логирую в консоль, если их нет.
// 2) Проверяю menuPanel, логирую, если его нет.
// 3) Если API есть — создаю плашки как в 1.4.36.
// 4) Если API нет — создаю плашки с дефолтными настройками (музыка вкл 25%, звук вкл 50%), чтобы они точно появились.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};

// ——— диагностика ———
console.log('1.4.37: __mfMusic =',typeof window.__mfMusic,'__mfSfx =',typeof window.__mfSfx,'menuPanel =',!!$('menuPanel'));

// ——— убираем панель «🔊 Звук» и кнопку #soundBtn (из 1.4.33–1.4.35) ———
setTimeout(()=>{
  const ov=$('soundPanelOverlay');
  if(ov&&ov.parentNode)ov.parentNode.removeChild(ov);
  const sb=$('soundBtn');
  if(sb&&sb.parentNode)sb.parentNode.removeChild(sb);
},300);

// ——— универсальная функция создания плашки ———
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

// ——— плашка «🎵 Музыка» ———
(function(){
  const M=window.__mfMusic;
  if(M&&typeof M.setOn==='function'){
    makeBox('mfMusicMenu','Музыка',M.isOn,M.setOn,M.getVol,M.setVol);
  }else{
    console.warn('1.4.37: __mfMusic нет — создаю плашку с дефолтами');
    let on=true,vol=0.25;
    try{
      const o=localStorage.getItem('mf-music-on'),v=parseFloat(localStorage.getItem('mf-music-vol'));
      if(o==='0')on=false;
      if(v>=0&&v<=1)vol=v;
    }catch(e){}
    const save=()=>{try{localStorage.setItem('mf-music-on',on?'1':'0');localStorage.setItem('mf-music-vol',String(vol));}catch(e){}};
    makeBox('mfMusicMenu','Музыка',()=>on,v=>{on=!!v;save();},()=>vol,v=>{vol=Math.max(0,Math.min(1,+v||0));save();});
  }
})();

// ——— плашка «🔊 Звук» ———
(function(){
  const S=window.__mfSfx;
  if(S&&typeof S.play==='function'&&typeof S.isOn==='function'){
    makeBox('mfSfxMenu','Звук',S.isOn,S.setOn.bind(S),()=>S.getVol?S.getVol():0.5,(v)=>{if(S.setVol)S.setVol(v);});
  }else{
    console.warn('1.4.37: __mfSfx нет — создаю плашку с дефолтами');
    let on=true,vol=0.5;
    try{
      const o=localStorage.getItem('mf-sfx-on'),v=parseFloat(localStorage.getItem('mf-sfx-vol'));
      if(o==='0')on=false;
      if(v>=0&&v<=1)vol=v;
    }catch(e){}
    const save=()=>{try{localStorage.setItem('mf-sfx-on',on?'1':'0');localStorage.setItem('mf-sfx-vol',String(vol));}catch(e){}};
    makeBox('mfSfxMenu','Звук',()=>on,v=>{on=!!v;save();},()=>vol,v=>{vol=Math.max(0,Math.min(1,+v||0));save();});
  }
})();
})();
