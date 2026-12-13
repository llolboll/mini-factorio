// 6.05 — «не хватает места в браузере» при загрузке мира. Причина: localStorage (обычно ~5 МБ) забит копиями миров.
// • Любая запись в localStorage теперь при переполнении сама освобождает место: сначала удаляет осиротевшие слоты mf-world-*,
//   затем самые старые миры из списка (кроме активного), и пробует записать снова. Данные не теряются юлча: в консоль и плашку пишется, что удалено.
// • В меню добавлена кнопка «💾 Место в браузере»: показывает, сколько занято, сколько миров и копий, и даёт почистить копии одним кликом.
// • Плюс автопроверка при старте: если тесно и есть копии — они удаляются сразу.
(function(){
'use strict';
if(typeof localStorage==='undefined')return;
const SLOT='mf-world-',IDX='mf-worlds-v1',KEEP=6;
const say=m=>{console.log('6.05:',m);try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};

function idx(){
  try{const raw=localStorage.getItem(IDX);const d=raw?JSON.parse(raw):null;if(d&&Array.isArray(d.list))return d;}catch(e){}
  return null;
}
function saveIdx(d){try{localStorage.setItem(IDX,JSON.stringify(d));}catch(e){}}
function keys(){const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k)out.push(k);}}catch(e){}return out;}
function sizeOf(k){try{return (localStorage.getItem(k)||'').length;}catch(e){return 0;}}
function orphanKeys(){
  const d=idx();const known=new Set(d?d.list.map(e=>e.id):[]);
  return keys().filter(k=>k.indexOf(SLOT)===0&&!known.has(k.slice(SLOT.length)));
}
function dropOrphans(){
  let n=0,b=0;
  orphanKeys().forEach(k=>{b+=sizeOf(k);try{localStorage.removeItem(k);n++;}catch(e){}});
  return {n,kb:Math.round(b/1024)};
}
function dropOldest(need){
  const d=idx();
  if(!d)return 0;
  const list=d.list.slice().sort((a,b)=>(a.savedAt||a.created||0)-(b.savedAt||b.created||0));
  let freed=0;
  while(freed<need&&list.length>1){
    const e=list.shift();
    if(!e||e.id===d.active)continue;
    const k=SLOT+e.id;
    freed+=sizeOf(k);
    try{localStorage.removeItem(k);}catch(err){}
    d.list=d.list.filter(x=>x.id!==e.id);
    say('Освободил место: удалён старый мир «'+(e.name||e.id)+'».');
    if(d.list.length<=1)break;
  }
  saveIdx(d);
  return freed;
}

const _set=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
  try{return _set.call(this,k,v);}
  catch(err){
    const need=String(v==null?'':v).length;
    const f=dropOrphans();
    try{return _set.call(this,k,v);}
    catch(e2){
      const freed=dropOldest(Math.max(need,512*1024));
      try{return _set.call(this,k,v);}
      catch(e3){
        if(f.n||freed)say('Место освобождено ('+Math.round((f.kb*1024+freed)/1024)+' КБ), но мир всё ещё не влезает.');
        throw e3;
      }
    }
  }
};

function stats(){
  let used=0;
  keys().forEach(k=>{used+=sizeOf(k)+k.length;});
  const d=idx();
  return {used,worlds:d?d.list.length:0,orphans:orphanKeys().length};
}

(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu||document.getElementById('mfSpace'))return;
  const b=document.createElement('button');
  b.id='mfSpace';b.className='tbtn';b.textContent='💾 Место в браузере';
  b.onclick=()=>{
    const s=stats(),f=dropOrphans();
    const kb=Math.round(s.used/1024);
    alert('Занято в браузере: '+kb+' КБ (лимит обычно ~5000 КБ)\nМиров в списке: '+s.worlds+'\nКопий к удалению: '+(s.orphans+f.n)+'\n\n'+(f.n?('Удалено копий: '+f.n+', освобождено '+f.kb+' КБ.'):'Лишних копий нет.'));
  };
  const sg=document.getElementById('saveGame')||document.getElementById('mfClean');
  if(sg&&sg.parentNode===menu)menu.insertBefore(b,sg.nextSibling);else menu.appendChild(b);
  ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
})();

try{
  const s=stats();
  if(s.orphans)dropOrphans();
  if(s.used>4*1024*1024&&s.worlds>KEEP)dropOldest(1024*1024);
}catch(e){}
window.__mfSpace={stats,dropOrphans,dropOldest};
})();
