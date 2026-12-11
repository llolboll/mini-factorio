// 5.24 — копирование настроек здания: Ctrl+ПКМ копирует, Ctrl+ЛКМ вставляет.
// Исправление 5.23: вставка больше не теряется, если браузер/тачпад превращает Ctrl+ЛКМ в правый клик.
//   • Ctrl+ПКМ по зданию — скопировать настройки (рецепт, режим и фильтр разделителя);
//   • Ctrl+ЛКМ по такому же зданию — вставить настройки;
//   • Ctrl+C / Ctrl+V над зданием — то же самое.
// Копирование ловится через contextmenu, вставка — через pointerdown+mousedown с защитой от повторов.
// Если после вставки браузер присылает contextmenu (так бывает на Mac при Ctrl+клике), он игнорируется.
(function(){
'use strict';
if(typeof buildingAt!=='function'||typeof screenToCell!=='function'||typeof W==='undefined'){
  console.warn('5.24: не найдены buildingAt/screenToCell — копирование настроек зданий выключено');return;
}
const KEYS=['recipe','cfg','tech'];
let clip=null,lastPaste=0,lastPasteCell='';
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const head=b=>b&&b.type==='splitter'&&b.parts?b.parts[0]:b;
function isGuest(){try{const n=window.__mfNet;return !!(n&&typeof n.role==='function'&&n.role()==='guest');}catch(e){return false;}}
function invOpen(){try{return !!(window.__mf&&window.__mf.inv().open);}catch(e){return false;}}
function bname(b){try{return (buildingNames&&buildingNames[b.type])||b.type;}catch(e){return b.type;}}
function nm(k){try{return (names&&names[k])||k;}catch(e){return k;}}
function grab(b){
  const o={};
  KEYS.forEach(k=>{if(Object.prototype.hasOwnProperty.call(b,k))o[k]=JSON.parse(JSON.stringify(b[k]));});
  return o;
}
function describe(o,b){
  const p=[];
  if(Object.prototype.hasOwnProperty.call(o,'recipe')){
    const r=o.recipe;
    let rn=null;
    try{rn=(((assemblerRecipes&&assemblerRecipes[r])||(furnaceRecipes&&furnaceRecipes[r]))||{}).name;}catch(e){}
    p.push('рецепт: '+(r?(rn||r):'не выбран'));
  }
  if(o.cfg){
    const c=o.cfg,S={L:'левый',R:'правый'};
    if(c.inPrio)p.push('вход: '+S[c.inPrio]);
    if(c.outPrio)p.push('выход: '+S[c.outPrio]);
    if(c.filter)p.push('фильтр: '+nm(c.filter)+' → '+S[c.filterSide||'R']);
    if(!c.inPrio&&!c.outPrio&&!c.filter)p.push('баланс');
  }
  if(Object.prototype.hasOwnProperty.call(o,'tech'))p.push('технология: '+(o.tech||'не выбрана'));
  return bname(b)+(p.length?': '+p.join('; '):': без настроек');
}
function copyFrom(b){
  const o=grab(b);
  clip={type:b.type,cfg:o};
  toast('Скопировано — '+describe(o,b));
}
function pasteTo(t){
  if(!clip){toast('Сначала скопируй настройки: Ctrl+ПКМ по зданию');return;}
  if(t.type!==clip.type){toast('Нужно такое же здание: '+bname({type:clip.type}));return;}
  KEYS.forEach(k=>{
    if(Object.prototype.hasOwnProperty.call(clip.cfg,k))t[k]=JSON.parse(JSON.stringify(clip.cfg[k]));
    else if(Object.prototype.hasOwnProperty.call(t,k))delete t[k];
  });
  // как при выборе рецепта в окне: сбрасываем застрявшее сырьё и прогресс
  if(Object.prototype.hasOwnProperty.call(clip.cfg,'recipe')){t.inputs={};t.timer=0;}
  toast('Вставлено — '+describe(clip.cfg,t));
}
function cellOf(e){
  if(e&&typeof canvas!=='undefined'&&e.target===canvas&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))return screenToCell(e.clientX,e.clientY);
  if(typeof mouseX==='number'&&mouseX>=0&&mouseY>=0)return{x:mouseX,y:mouseY};
  return null;
}
function bAt(e){const c=cellOf(e);return c?head(buildingAt(c.x,c.y)):null;}
function hovered(){
  if(typeof mouseX!=='number'||mouseX<0||mouseY<0)return null;
  return head(buildingAt(mouseX,mouseY));
}
function typing(e){const el=e.target;return !!el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.isContentEditable);}

document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||e.altKey||e.repeat||typing(e)||invOpen())return;
  const k=(e.key||'').toLowerCase();
  const isC=k==='c'||k==='с',isV=k==='v'||k==='м';
  if(!isC&&!isV)return;
  const b=hovered();
  if(!b)return;
  e.preventDefault();e.stopPropagation();
  if(isGuest()){toast('В сетевой игре настройки копирует хост');return;}
  if(isC)copyFrom(b);else pasteTo(b);
},true);

// Вставка по Ctrl+ЛКМ. Ловим и pointerdown, и mousedown: в разных браузерах
// Ctrl+клик приходит по-разному. Повторный вызов на той же клетке в 400 мс гасим.
function tryPaste(e){
  if(!(e.ctrlKey||e.metaKey))return false;
  const b=bAt(e);
  if(!b)return false;
  const key=b.x+','+b.y+' '+b.type;
  if(Date.now()-lastPaste<400&&key===lastPasteCell)return true;
  e.preventDefault();e.stopImmediatePropagation();
  if(isGuest()){toast('В сетевой игре настройки копирует хост');return true;}
  lastPaste=Date.now();lastPasteCell=key;
  pasteTo(b);
  return true;
}
window.addEventListener('pointerdown',e=>{if(e.button===0&&(e.ctrlKey||e.metaKey))tryPaste(e);},true);
window.addEventListener('mousedown',e=>{if(e.button===0&&(e.ctrlKey||e.metaKey))tryPaste(e);},true);

// Копирование по Ctrl+ПКМ через contextmenu.
function ctxCopy(e){
  if(!(e.ctrlKey||e.metaKey))return;
  if(Date.now()-lastPaste<300)return; // это contextmenu после Ctrl+ЛКМ, не копируем
  const b=bAt(e);
  if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(isGuest()){toast('В сетевой игре настройки копирует хост');return;}
  copyFrom(b);
}
window.addEventListener('contextmenu',ctxCopy,true);
window.addEventListener('mousedown',e=>{
  if(e.button===2&&(e.ctrlKey||e.metaKey))ctxCopy(e);
},true);

function addHint(p){
  if(p.querySelector('#mfBldCopyHint'))return;
  const h=document.createElement('div');h.id='mfBldCopyHint';
  h.style.cssText='margin-top:6px;color:#8fa6b8;font-size:11px;line-height:1.5';
  h.textContent='Настройки любого здания: Ctrl+ПКМ (правый клик) по нему — скопировать, Ctrl+ЛКМ по такому же — вставить. Также Ctrl+C / Ctrl+V над зданием.';
  p.appendChild(h);
}
try{
  const mo=new MutationObserver(()=>{
    ['mfSplitPanel','mfRecipePanel','mfAsmPanel','mfPanel'].forEach(id=>{const p=document.getElementById(id);if(p)addHint(p);});
  });
  mo.observe(document.body,{childList:true});
}catch(e){}
window.__mfBldClip={get:()=>clip,copyFrom:copyFrom,pasteTo:pasteTo};
})();
