// 6.05 — кнопка «💾 Место в браузере» + чистка «призраков».
// Призраки: записи в списке миров, у которых нет данных в браузере (после удаления остаётся старый список). Они удаляются автоматически
// при запуске (страница один раз перезагружается) и по кнопке. Активный мир не трогается.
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
// живой индекс из 1.4.09 (его читает список на стартовом экране)
function liveIndex(){try{return window.__mfWorlds&&window.__mfWorlds.index;}catch(e){return null;}}
function dropGhosts(){
  const live=liveIndex();
  const d=live||idx();
  if(!d||!Array.isArray(d.list))return 0;
  const before=d.list.length;
  d.list=d.list.filter(e=>e.id===d.active||localStorage.getItem(SLOT+e.id)!==null);
  const n=before-d.list.length;
  if(n>0){try{localStorage.setItem(IDX,JSON.stringify(d));}catch(e){}}
  return n;
}
function stats(){
  let used=0;keys().forEach(k=>{used+=sizeOf(k)+k.length;});
  const d=liveIndex()||idx();
  return {used,worlds:d?d.list.length:0};
}
(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  ['mfClean','mfKitBtn','mfRestore','mfWipe','mfBpOil','mfBpTurret'].forEach(id=>{const b=document.getElementById(id);if(b)b.remove();});
  let b=document.getElementById('mfSpace');
  if(!b){b=document.createElement('button');b.id='mfSpace';b.className='tbtn';menu.appendChild(b);}
  b.textContent='💾 Место в браузере';
  b.onclick=()=>{
    const f=dropOrphans(),g=dropGhosts(),s=stats();
    alert('Занято: '+Math.round(s.used/1024)+' КБ (лимит ~5000)\nМиров в списке: '+s.worlds+'\nУдалено осиротевших копий: '+f.n+' ('+f.kb+' КБ)\nУбрано призрачных записей из списка: '+g+(g?'\nСтраница сейчас перезагрузится.':''));
    if(g)setTimeout(()=>location.reload(),300);
  };
  ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
})();
try{
  dropOrphans();
  const g=dropGhosts();
  if(g>0){
    let done=false;
    try{done=sessionStorage.getItem('mf-ghost-reload')==='1';}catch(e){}
    if(!done){try{sessionStorage.setItem('mf-ghost-reload','1');}catch(e){}setTimeout(()=>location.reload(),150);}
  }
}catch(e){}
window.__mfSpace={stats,dropOrphans,dropGhosts};
})();
