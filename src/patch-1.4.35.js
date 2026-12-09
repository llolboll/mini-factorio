// 1.4.35 — фикс: панель «🔊 Звук» теперь открывается, дубли кнопки убраны.
// Проблема: 1.4.33 добавил кнопку #soundBtn, 1.4.34 добавил ещё одну (не удалил старую) — получилось две. И openPanel не срабатывал: guard на touchstart с capture:true закрывал меню раньше, а style.display='flex' не работал надёжно.
// Исправление:
// 1) Удаляю обе старые кнопки #soundBtn (из 1.4.33 и 1.4.34) перед добавлением новой.
// 2) openPanel вызывается напрямую в btn.onclick (без setTimeout), с e.preventDefault() и e.stopImmediatePropagation(), чтобы guard не сработал.
// 3) Панель открывается через classList.add('open') и CSS-класс .open { display:flex }, как в menuPanel — надёжнее.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);if(css)e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};

// ——— окружение: отдельный контекст и громкость (пока без источников, готово к будущим звукам) ———
const env={on:true,vol:0.5,ctx:null,master:null};
try{
  const o=localStorage.getItem('mf-env-on'),v=parseFloat(localStorage.getItem('mf-env-vol'));
  if(o==='0')env.on=false;
  if(v>=0&&v<=1)env.vol=v;
}catch(e){}
const envSave=()=>{try{localStorage.setItem('mf-env-on',env.on?'1':'0');localStorage.setItem('mf-env-vol',String(env.vol));}catch(e){}};
function envEnsure(){
  if(!env.ctx){
    try{
      const AC=window.AudioContext||window.webkitAudioContext;
      env.ctx=new AC();
      env.master=env.ctx.createGain();env.master.gain.value=env.on?env.vol:0;env.master.connect(env.ctx.destination);
    }catch(e){env.ctx=null;return false;}
  }
  if(env.ctx.state==='suspended')env.ctx.resume();
  return true;
}
function envApply(){if(env.master)env.master.gain.setTargetAtTime(env.on?env.vol:0,env.ctx.currentTime,0.1);}
window.__mfEnv={isOn:()=>env.on,setOn:v=>{env.on=!!v;envSave();if(envEnsure())envApply();},getVol:()=>env.vol,setVol:v=>{env.vol=Math.max(0,Math.min(1,+v||0));envSave();if(envEnsure())envApply();}};

// ——— панель ———
function buildPanel(){
  const overlay=mk('div','position:fixed;inset:0;z-index:100;display:none;align-items:center;justify-content:center;background:rgba(3,10,16,.7);pointer-events:auto');
  overlay.id='soundPanelOverlay';
  const box=mk('div','position:relative;width:min(420px,94vw);max-height:90vh;overflow:auto;padding:16px;background:#12202b;border:2px solid #7fd4ff;border-radius:14px;box-shadow:0 0 0 100vmax rgba(3,10,16,.7);pointer-events:auto');
  box.id='soundPanel';
  const h=mk('h3','color:#7fd4ff;text-align:center;margin:0 0 10px','🔊 Звук');
  box.appendChild(h);
  const close=mk('button','position:absolute;right:10px;top:10px;padding:4px 10px;border:none;border-radius:7px;background:#b33;color:#fff;font-size:14px;cursor:pointer','✕');
  close.onclick=()=>overlay.classList.remove('open');
  box.appendChild(close);
  const sec=(title,icon)=>{
    const s=mk('div','margin:10px 0;padding:8px;border-radius:8px;background:rgba(255,255,255,.06)');
    const t=mk('div','font-weight:bold;color:#e8f1ff;margin-bottom:6px',icon+' '+title);
    s.appendChild(t);
    return s;
  };
  const row=(getOn,setOn,getVol,setVol,testKind)=>{
    const r=mk('div','display:flex;align-items:center;gap:8px');
    const btn=mk('button','padding:5px 9px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:12px;cursor:pointer;white-space:nowrap');
    const sl=document.createElement('input');
    sl.type='range';sl.min='0';sl.max='100';sl.value=String(Math.round(getVol()*100));
    sl.style.cssText='flex:1;min-width:0';
    const lab=()=>{btn.textContent=(getOn()?'🔊':'🔇')+' вкл/выкл';};
    btn.onclick=()=>{setOn(!getOn());lab();if(getOn()&&testKind&&window.__mfSfx)window.__mfSfx.play(testKind);};
    sl.oninput=()=>{setVol(sl.value/100);};
    lab();
    ['mousedown','touchstart','pointerdown'].forEach(ev=>{r.addEventListener(ev,e=>e.stopPropagation(),{passive:true});});
    r.append(btn,sl);
    return r;
  };
  const mus=sec('Музыка','🎵');
  const M=window.__mfMusic;
  if(M&&typeof M.setOn==='function')mus.appendChild(row(M.isOn,M.setOn,M.getVol,M.setVol,null));
  else mus.appendChild(mk('div','color:#9fb8c9;font-size:12px','Музыка недоступна'));
  box.appendChild(mus);
  const fac=sec('Завод','🏭');
  const S=window.__mfSfx;
  if(S&&typeof S.play==='function'){
    fac.appendChild(row(S.isOn,S.setOn.bind(S),()=>S.getVol?S.getVol():0.5,(v)=>{if(S.setVol)S.setVol(v);},'click'));
  }else fac.appendChild(mk('div','color:#9fb8c9;font-size:12px','Звуки завода недоступны'));
  box.appendChild(fac);
  const envSec=sec('Окружение','🌿');
  envSec.appendChild(row(()=>env.on,v=>{env.on=!!v;envSave();if(envEnsure())envApply();},()=>env.vol,v=>{env.vol=Math.max(0,Math.min(1,+v||0));envSave();if(envEnsure())envApply();},null));
  box.appendChild(envSec);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  return overlay;
}
let panel=null;
function openPanel(){
  if(!panel)panel=buildPanel();
  panel.classList.add('open');
}
// ——— CSS для .open ———
(function(){
  const css=document.createElement('style');
  css.textContent='#soundPanelOverlay.open{display:flex!important}';
  document.head.appendChild(css);
})();
// ——— кнопка в меню: удаляем старые, добавляем новую ———
(function(){
  const menu=$('menuPanel');
  if(!menu)return;
  // удаляем обе старые кнопки #soundBtn (из 1.4.33 и 1.4.34)
  menu.querySelectorAll('#soundBtn').forEach(b=>b.remove());
  const btn=mk('button','padding:8px 12px;border:none;border-radius:8px;background:#126ea5;color:#fff;font-size:14px;cursor:pointer;text-align:left','🔊 Звук');
  btn.id='soundBtn';
  btn.onclick=e=>{
    e.preventDefault();
    e.stopImmediatePropagation();
    openPanel();
  };
  const mm=$('mfMusicMenu'),sg=$('saveGame');
  if(mm&&mm.parentNode===menu)menu.insertBefore(btn,mm);
  else if(sg)menu.insertBefore(btn,sg);
  else menu.appendChild(btn);
})();
// ——— guard в menu.js: не закрывать меню при клике по #soundBtn ———
(function(){
  const menu=$('menuPanel'),btn=$('menuBtn');
  if(!menu||!btn)return;
  const isOpen=()=>menu.classList.contains('open');
  const closeMenu=()=>menu.classList.remove('open');
  const guard=e=>{
    if(!isOpen())return;
    if(menu.contains(e.target)||e.target===btn)return;
    // исключение: клик по #soundBtn не должен закрывать меню
    if(e.target&&e.target.closest&&e.target.closest('#soundBtn'))return;
    e.stopPropagation();
    if(e.cancelable)e.preventDefault();
    closeMenu();
  };
  document.addEventListener('mousedown',guard,true);
  document.addEventListener('touchstart',guard,{capture:true,passive:false});
})();
// ——— убираем старые отдельные панели музыки и звуков из меню ———
setTimeout(()=>{
  const mm=$('mfMusicMenu'),sm=$('mfSfxMenu');
  if(mm&&mm.parentNode)mm.parentNode.removeChild(mm);
  if(sm&&sm.parentNode)sm.parentNode.removeChild(sm);
},300);
})();
