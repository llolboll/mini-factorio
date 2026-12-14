// 6.44 — скопированную схему можно крутить и отражать перед вставкой.
// • R — повернуть на 90° по часовой (Z тоже работает);
// • X — отразить слева-направо;
// • V — отразить сверху-вниз.
// Работает, когда схема уже скопирована (Ctrl+Shift+протяжка) и ты не печатаешь в поле ввода.
// Направление манипуляторов и лент поворачивается вместе со схемой. Затем Shift+ЛКМ ставит её голограммами уже в новом виде.
(function(){
'use strict';
try{
const G=window.__mfGhosts;
if(!G){console.warn('6.44: нет голограмм — поворот схем выключен');return;}
const toast=m=>{try{window.__mf.toast(m);}catch(e){}};

function rotClip(c){
  const H=c.h,Wd=c.w;
  c.items.forEach(it=>{
    const dx=it.dx,dy=it.dy,iw=it.w||1,ih=it.h||1;
    it.dx=H-dy-ih;
    it.dy=dx;
    it.w=ih;it.h=iw;
    if(typeof it.rot==='number')it.rot=(it.rot+1)%4;
  });
  c.w=H;c.h=Wd;
}
function mirrorClip(c,vertical){
  const Wd=c.w,H=c.h;
  c.items.forEach(it=>{
    const iw=it.w||1,ih=it.h||1;
    if(vertical)it.dy=H-it.dy-ih;
    else it.dx=Wd-it.dx-iw;
    if(typeof it.rot==='number'){
      const r=it.rot%4;
      it.rot=vertical?((2-r)+4)%4:((1-r)+4)%4;
    }
  });
}
function apply(what){
  const c=G.clip;
  if(!c||!Array.isArray(c.items)||!c.items.length){toast('Сначала скопируй схему: Ctrl+Shift+протяжка');return;}
  if(what==='rot')rotClip(c);
  else mirrorClip(c,what==='v');
  const kinds={};
  c.items.forEach(i=>{kinds[i.t]=(kinds[i.t]||0)+1;});
  const txt=Object.keys(kinds).map(k=>((window.buildingNames&&buildingNames[k])||k)+' ×'+kinds[k]).join(', ');
  toast((what==='rot'?'Повернул схему':(what==='v'?'Отразил сверху-вниз':'Отразил слева-направо'))+' ('+c.w+'×'+c.h+'): '+txt);
}
function typing(e){
  const el=e.target;
  return !!el&&(el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.isContentEditable);
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(typing(e))return;
  const k=(e.key||'').toLowerCase();
  if(k!=='r'&&k!=='к'&&k!=='z'&&k!=='я'&&k!=='x'&&k!=='ч'&&k!=='v'&&k!=='м')return;
  if(!G.clip)return;
  e.preventDefault();e.stopPropagation();
  if(k==='r'||k==='к'||k==='z'||k==='я')apply('rot');
  else if(k==='x'||k==='ч')apply('h');
  else apply('v');
},true);
window.__mfBlueprintTransform={rotate:()=>apply('rot'),mirrorH:()=>apply('h'),mirrorV:()=>apply('v')};
}catch(e){console.warn('6.44: поворот схем не запустился',e);}
})();
