// 1.4.07 — копирование рецепта с зажатым Ctrl.
//   Ctrl + ПКМ по зданию  — взять его рецепт (сборщик, печь, электропечь).
//   Ctrl + ЛКМ по зданию  — поставить взятый рецепт. Если не отпускать кнопку и вести мышь, рецепт ставится на все здания по пути.
// Пока зажат Ctrl, здание под курсором подсвечивается (зелёным — рецепт подойдёт, оранжевым — нет), рядом с курсором — подсказка.
// Ctrl + клик по карте больше ничего не строит и не сносит, чтобы случайно не поставить и не удалить лишнего.
// Рецепты, закрытые технологиями, ставить нельзя; печь и электропечь обмениваются рецептами, сборщик — только со сборщиками.
(function(){
'use strict';
if(typeof canvas==='undefined'||typeof buildingAt!=='function'||typeof screenToCell!=='function'){console.warn('1.4.07: не найдены canvas/buildingAt/screenToCell');return;}

const FURNACE_LOCK={stoneBrick:'stoneWall',steel:'steelProcessing'};
let clip=null;               // {key,name}
let stroke=null;             // {done:Set,n:0,bad:0,locked:0}
let ctrl=false,mx=0,my=0,over=false;

const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const cellOf=e=>screenToCell(e.clientX,e.clientY);
function bAt(c){return(c.x>=0&&c.y>=0&&c.x<W&&c.y<H)?buildingAt(c.x,c.y):null;}
function hasRecipe(b){
  if(!b)return false;
  if(typeof hasRecipeUI==='function')return !!hasRecipeUI(b);
  return b.type==='assembler'||b.type==='furnace'||b.type==='efurnace';
}
function tableOf(b){
  if(b.type==='assembler')return assemblerRecipes;
  if(b.type==='furnace'||b.type==='efurnace')return furnaceRecipes;
  return null;
}
function lockOf(b,key){
  if(b.type==='assembler')return recipeLocked[key]||null;
  return FURNACE_LOCK[key]||null;
}
// 'ok' — можно поставить, 'same' — уже стоит, 'locked' — закрыто технологией, 'bad' — здание не умеет, 'none' — рецепта нет в буфере / не то здание
function check(b){
  if(!clip||!hasRecipe(b))return 'none';
  const t=tableOf(b);
  if(!t||!t[clip.key])return 'bad';
  const l=lockOf(b,clip.key);
  if(l&&techs[l]&&lvl(l)<1)return 'locked';
  if(b.recipe===clip.key)return 'same';
  return 'ok';
}

function copyFrom(b){
  if(!hasRecipe(b)){toast('Рецепт можно взять у сборщика или печи');return;}
  if(!b.recipe){toast('У этого здания не выбран рецепт');return;}
  const t=tableOf(b),r=t&&t[b.recipe];
  clip={key:b.recipe,name:r?r.name:b.recipe};
  toast('Рецепт скопирован: '+clip.name+'. Ctrl + ЛКМ — поставить');
}
function applyTo(b){
  if(!b||!stroke||stroke.done.has(b))return;
  stroke.done.add(b);
  if(!clip){stroke.nothing=true;return;}
  const s=check(b);
  if(s==='ok'){
    b.recipe=clip.key;b.inputs={};b.timer=0;
    stroke.n++;
    if(typeof selected!=='undefined'&&selected===b&&typeof openRecipes==='function'){
      const p=document.getElementById('recipePanel');
      if(p&&p.style.display!=='none')openRecipes(b);
    }
  }else if(s==='locked')stroke.locked++;
  else if(s==='bad')stroke.bad++;
}
function plural(n){const a=n%10,b=n%100;return(a===1&&b!==11)?'здание':(a>=2&&a<=4&&(b<10||b>=20))?'здания':'зданий';}
function endStroke(){
  const s=stroke;stroke=null;
  if(!s)return;
  if(s.nothing){toast('Сначала возьми рецепт: Ctrl + ПКМ по зданию');return;}
  if(s.n>0)toast('Рецепт «'+clip.name+'» поставлен: '+s.n+' '+plural(s.n));
  else if(s.locked)toast('Рецепт «'+clip.name+'» ещё закрыт технологией');
  else if(s.bad)toast('Это здание не умеет делать «'+clip.name+'»');
}

// ——— мышь (capture на window: срабатывает раньше input.js) ———
window.addEventListener('mousedown',e=>{
  if(e.target!==canvas||!e.ctrlKey)return;
  if(e.button!==0&&e.button!==2)return;
  e.stopImmediatePropagation();e.preventDefault();
  const b=bAt(cellOf(e));
  if(e.button===2){copyFrom(b);return;}
  stroke={done:new Set(),n:0,bad:0,locked:0,nothing:false};
  applyTo(b);
  if(!clip||!b)endStroke();
},true);
window.addEventListener('mousemove',e=>{
  ctrl=e.ctrlKey;mx=e.clientX;my=e.clientY;over=(e.target===canvas);
  if(stroke&&(e.buttons&1)&&over)applyTo(bAt(cellOf(e)));
},true);
window.addEventListener('mouseup',()=>{endStroke();},true);
window.addEventListener('keydown',e=>{if(e.key==='Control')ctrl=true;},true);
window.addEventListener('keyup',e=>{if(e.key==='Control'){ctrl=false;}},true);
window.addEventListener('blur',()=>{ctrl=false;stroke=null;});

// ——— подсветка и подсказка ———
const css=document.createElement('style');
css.textContent=
 '#rcpHi{position:fixed;display:none;border:3px dashed #7ee787;background:rgba(126,231,135,.16);pointer-events:none;z-index:19;border-radius:4px}'+
 '#rcpHi.warn{border-color:#ffb347;background:rgba(255,179,71,.16)}'+
 '#rcpHi.same{border-color:#7fd4ff;background:rgba(127,212,255,.14)}'+
 '#rcpTip{position:fixed;display:none;pointer-events:none;z-index:71;background:rgba(10,20,30,.94);border:1px solid #7fd4ff;color:#e8f1ff;padding:5px 9px;border-radius:8px;font-size:12.5px;max-width:260px;line-height:1.35}';
document.head.appendChild(css);
const hi=document.createElement('div');hi.id='rcpHi';document.body.appendChild(hi);
const tip=document.createElement('div');tip.id='rcpTip';document.body.appendChild(tip);

function frame(){
  if(ctrl&&over){
    const b=bAt(screenToCell(mx,my)),ok=b&&hasRecipe(b),st=ok?check(b):'none';
    if(ok){
      const r=canvas.getBoundingClientRect(),k=r.width/canvas.width;
      hi.style.left=(r.left+(b.x*S-camX)*zoom*k)+'px';
      hi.style.top=(r.top+(b.y*S-camY)*zoom*k)+'px';
      hi.style.width=((b.w||1)*S*zoom*k)+'px';
      hi.style.height=((b.h||1)*S*zoom*k)+'px';
      hi.className=st==='ok'?'':(st==='same'?'same':'warn');
      hi.style.display='block';
    }else hi.style.display='none';
    let t;
    if(!clip)t='Ctrl + ПКМ по зданию — взять рецепт';
    else if(!ok)t='📋 «'+clip.name+'»\nЛКМ по сборщику или печи — поставить, ПКМ — взять другой';
    else t='📋 «'+clip.name+'»\n'+({ok:'ЛКМ — поставить (можно вести мышь)',same:'здесь уже стоит этот рецепт',locked:'рецепт ещё закрыт технологией',bad:'это здание так не умеет',none:''})[st];
    if(tip.textContent!==t)tip.textContent=t;
    tip.style.whiteSpace='pre-line';
    tip.style.left=Math.min(mx+16,innerWidth-270)+'px';
    tip.style.top=Math.min(my+16,innerHeight-60)+'px';
    tip.style.display='block';
  }else{
    hi.style.display='none';tip.style.display='none';
  }
  requestAnimationFrame(frame);
}
frame();
})();
