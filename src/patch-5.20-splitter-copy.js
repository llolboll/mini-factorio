// 5.20 — копирование настроек разделителя через Ctrl.
//   • Ctrl+C над разделителем — копирует его настройки (приоритеты входа/выхода и фильтр);
//   • Ctrl+V над другим разделителем — вставляет их (если копировали разделитель без настроек, вставка их сбрасывает);
//   • Ctrl+клик по разделителю — если ничего не скопировано, копирует; если уже скопировано, вставляет.
// «Левый/правый» считается по ходу ленты, поэтому настройки переносятся и на разделители, повёрнутые в другую сторону.
// Не мешает вставке из буфера браузера (5.09) и обычному Ctrl+C: перехватывается только когда курсор стоит на разделителе и инвентарь закрыт.
// В сетевой игре копировать и вставлять настройки может только хост.
(function(){
'use strict';
if(typeof buildingAt!=='function'||typeof screenToCell!=='function'||typeof W==='undefined'){
  console.warn('5.20: не найдены buildingAt/screenToCell — копирование настроек разделителей выключено');return;
}
let clip=null;
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const head=b=>(b&&b.type==='splitter'&&b.parts&&b.parts[0])||null;
const SIDE={L:'левый',R:'правый'};
function isGuest(){try{const n=window.__mfNet;return !!(n&&typeof n.role==='function'&&n.role()==='guest');}catch(e){return false;}}
function invOpen(){try{return !!(window.__mf&&window.__mf.inv().open);}catch(e){return false;}}
function nm(k){try{return (names&&names[k])||k;}catch(e){return k;}}
function describe(c){
  if(!c)return 'без настроек (баланс)';
  const p=[];
  if(c.inPrio)p.push('приоритет входа: '+SIDE[c.inPrio]);
  if(c.outPrio)p.push('приоритет выхода: '+SIDE[c.outPrio]);
  if(c.filter)p.push('фильтр: '+nm(c.filter)+' → '+SIDE[c.filterSide||'R']);
  return p.length?p.join('; '):'без настроек (баланс)';
}
function copyFrom(sp){
  const c=sp.cfg;
  clip={cfg:c?{inPrio:c.inPrio||null,outPrio:c.outPrio||null,filter:c.filter||null,filterSide:c.filterSide||'R'}:null};
  toast('Скопировано: '+describe(clip.cfg));
}
function pasteTo(sp){
  if(!clip){toast('Сначала скопируй настройки: Ctrl+C над разделителем');return;}
  if(clip.cfg)sp.cfg={inPrio:clip.cfg.inPrio,outPrio:clip.cfg.outPrio,filter:clip.cfg.filter,filterSide:clip.cfg.filterSide};
  else delete sp.cfg;
  toast('Вставлено: '+describe(clip.cfg));
}
function hovered(){
  if(typeof mouseX!=='number'||mouseX<0||mouseY<0)return null;
  return head(buildingAt(mouseX,mouseY));
}
function typing(e){const t=e.target;return !!t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable);}

document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.repeat||typing(e)||invOpen())return;
  const k=(e.key||'').toLowerCase();
  const isC=k==='c'||k==='с',isV=k==='v'||k==='м';
  if(!isC&&!isV)return;
  const sp=hovered();
  if(!sp)return;
  e.preventDefault();e.stopPropagation();
  if(isGuest()){toast('В сетевой игре настройки копирует хост');return;}
  if(isC)copyFrom(sp);else pasteTo(sp);
},true);

window.addEventListener('mousedown',e=>{
  if(e.button!==0||!(e.ctrlKey||e.metaKey))return;
  if(typeof canvas==='undefined'||e.target!==canvas)return;
  const c=screenToCell(e.clientX,e.clientY);
  const sp=head(buildingAt(c.x,c.y));
  if(!sp)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(isGuest()){toast('В сетевой игре настройки копирует хост');return;}
  if(clip)pasteTo(sp);else copyFrom(sp);
},true);

// подсказка в окне настроек
function addHint(p){
  if(p.querySelector('#mfSplitCopyHint'))return;
  const h=document.createElement('div');h.id='mfSplitCopyHint';
  h.style.cssText='margin-top:6px;color:#8fa6b8;font-size:11px;line-height:1.5';
  h.textContent='Копировать настройки: Ctrl+C над разделителем; вставить: Ctrl+V над другим. Ctrl+клик — копирует, а если уже скопировано — вставляет.';
  p.appendChild(h);
}
try{
  const mo=new MutationObserver(()=>{const p=document.getElementById('mfSplitPanel');if(p)addHint(p);});
  mo.observe(document.body,{childList:true});
  const p0=document.getElementById('mfSplitPanel');if(p0)addHint(p0);
}catch(e){}
window.__mfSplitterClip={get:()=>clip,copyFrom:copyFrom,pasteTo:pasteTo};
})();
