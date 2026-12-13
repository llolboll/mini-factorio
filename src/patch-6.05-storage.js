// 6.05 — оставлена одна кнопка «💾 Место в браузере»: показывает занятое место и удаляет только осиротевшие копии миров.
// Убрано по просьбе: «Очистить копии миров», «Стартовый набор», «Восстановить из бэкапа», «Удалить все копии», шаблоны застройки.
// Автоматическое удаление миров при нехватке места тоже убрано.
(function(){
'use strict';
if(typeof localStorage==='undefined')return;
const SLOT='mf-world-',IDX='mf-worlds-v1';
function idx(){try{const d=JSON.parse(localStorage.getItem(IDX));if(d&&Array.isArray(d.list))return d;}catch(e){}return null;}
function keys(){const o=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k)o.push(k);}}catch(e){}return o;}
function sizeOf(k){try{return (localStorage.getItem(k)||'').length;}catch(e){return 0;}}
function orphanKeys(){
  const d=idx(),known=new Set(d?d.list.map(e=>e.id):[]);
  return keys().filter(k=>k.indexOf(SLOT)===0&&!known.has(k.slice(SLOT.length)));
}
function dropOrphans(){
  let n=0,b=0;
  orphanKeys().forEach(k=>{b+=sizeOf(k);try{localStorage.removeItem(k);n++;}catch(e){}});
  return {n,kb:Math.round(b/1024)};
}
function stats(){
  let used=0;keys().forEach(k=>{used+=sizeOf(k)+k.length;});
  const d=idx();
  return {used,worlds:d?d.list.length:0,orphans:orphanKeys().length};
}
(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  ['mfClean','mfKitBtn','mfRestore','mfWipe','mfBpOil','mfBpTurret'].forEach(id=>{const b=document.getElementById(id);if(b)b.remove();});
  let b=document.getElementById('mfSpace');
  if(!b){b=document.createElement('button');b.id='mfSpace';b.className='tbtn';menu.appendChild(b);}
  b.textContent='💾 Место в браузере';
  b.onclick=()=>{
    const s=stats(),f=dropOrphans();
    alert('Занято: '+Math.round(s.used/1024)+' КБ (лимит ~5000)\nМиров в списке: '+s.worlds+'\nУдалено осиротевших копий: '+f.n+' ('+f.kb+' КБ)');
  };
  ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
})();
try{dropOrphans();}catch(e){}
window.__mfSpace={stats,dropOrphans};
})();
