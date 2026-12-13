// 6.05 — место в браузере, удаление копий с бэкапом и стартовый набор.
// • «🗑 Удалить все копии» сначала СКАЧИВАЕТ бэкап всех миров в файл, потом чистит.
// • «📥 Восстановить из бэкапа» возвращает миры из этого файла.
// • «🎁 Стартовый набор» выдаёт ресурсы, постройки, турели и науку, чтобы не начинать с нуля.
// • Любая запись в localStorage при переполнении сама чистит копии и старые миры.
(function(){
'use strict';
if(typeof localStorage==='undefined')return;
const SLOT='mf-world-',IDX='mf-worlds-v1',MAIN='mini-factorio-save-v1';

function idx(){
  try{const raw=localStorage.getItem(IDX);const d=raw?JSON.parse(raw):null;if(d&&Array.isArray(d.list))return d;}catch(e){}
  return null;
}
function saveIdx(d){try{localStorage.setItem(IDX,JSON.stringify(d));}catch(e){}}
function keys(){const out=[];try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k)out.push(k);}}catch(e){}return out;}
function sizeOf(k){try{return (localStorage.getItem(k)||'').length;}catch(e){return 0;}}
function slotKeys(){return keys().filter(k=>k.indexOf(SLOT)===0);}
function orphanKeys(){
  const d=idx();const known=new Set(d?d.list.map(e=>e.id):[]);
  return slotKeys().filter(k=>!known.has(k.slice(SLOT.length)));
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
    freed+=sizeOf(SLOT+e.id);
    try{localStorage.removeItem(SLOT+e.id);}catch(err){}
    d.list=d.list.filter(x=>x.id!==e.id);
    if(d.list.length<=1)break;
  }
  saveIdx(d);
  return freed;
}
function wipeCopies(){
  const d=idx();
  const active=d?d.active:null;
  let n=0,b=0;
  slotKeys().forEach(k=>{b+=sizeOf(k);try{localStorage.removeItem(k);n++;}catch(e){}});
  if(d){d.list=d.list.filter(e=>e.id===active);saveIdx(d);}
  return {n,kb:Math.round(b/1024)};
}

const _set=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
  try{return _set.call(this,k,v);}
  catch(err){
    const need=String(v==null?'':v).length;
    dropOrphans();
    try{return _set.call(this,k,v);}
    catch(e2){
      dropOldest(Math.max(need,512*1024));
      try{return _set.call(this,k,v);}
      catch(e3){throw e3;}
    }
  }
};

function stats(){
  let used=0;
  keys().forEach(k=>{used+=sizeOf(k)+k.length;});
  const d=idx();
  return {used,worlds:d?d.list.length:0,copies:slotKeys().length,orphans:orphanKeys().length};
}

function worldEntries(){
  const d=idx();const out=[];
  const active=d?d.active:null;
  try{
    const raw=localStorage.getItem(MAIN);
    if(raw&&active){const e=d.list.find(x=>x.id===active)||{};out.push({id:active,name:e.name||'открытый',data:raw});}
  }catch(e){}
  slotKeys().forEach(k=>{
    const id=k.slice(SLOT.length);
    const e=d?d.list.find(x=>x.id===id):null;
    const raw=localStorage.getItem(k);
    if(raw)out.push({id,name:e?e.name:'копия '+id,data:raw});
  });
  return out;
}
function downloadBackup(){
  const list=worldEntries();
  const blob=new Blob([JSON.stringify({format:'mf-worlds-backup',v:1,at:new Date().toISOString(),worlds:list})],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;
  a.download='mini-factorio-backup-'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  return list.length;
}
function restoreBackup(text){
  let pack;
  try{pack=JSON.parse(text);}catch(e){return {ok:false,err:'файл не читается'};}
  if(!pack||pack.format!=='mf-worlds-backup'||!Array.isArray(pack.worlds))return {ok:false,err:'это не бэкап миров'};
  let d=idx();
  if(!d)d={v:1,active:null,list:[]};
  let n=0;
  for(const w of pack.worlds){
    if(!w||typeof w.data!=='string')continue;
    const id=w.id||('restored'+Date.now().toString(36)+n);
    const key=(id===d.active)?MAIN:SLOT+id;
    try{localStorage.setItem(key,w.data);}catch(e){continue;}
    if(!d.list.some(x=>x.id===id))d.list.push({id,name:w.name||('Восстановлен '+(n+1)),created:Date.now(),savedAt:Date.now(),tick:0,b:0});
    n++;
  }
  if(!d.active&&d.list.length)d.active=d.list[0].id;
  saveIdx(d);
  return {ok:true,n};
}
window.__mfBackup={downloadBackup,restoreBackup};

// ——— стартовый набор ———
const KIT={
  ironPlate:400,copperPlate:300,gear:200,wire:200,circuit:150,advCircuit:40,
  belt:300,inserter:60,electricInserter:40,longInserter:20,splitter:20,undergroundBelt:20,
  pipe:100,undergroundPipe:20,pump:6,boiler:6,turbine:6,pole:60,
  furnace:30,electricFurnace:10,assembler:20,miner:10,electricMiner:10,lab:4,storage:20,
  redScience:200,greenScience:200,blueScience:100,
  ammo:200,magazine:60,apAmmo:100,apMagazine:40,turret:20,wood:100
};
function giveKit(){
  if(!window.__mf||typeof window.__mf.add!=='function')return 0;
  let n=0;
  for(const k in KIT){try{window.__mf.add(k,KIT[k]);n++;}catch(e){}}
  try{window.__mf.render(true);}catch(e){}
  return n;
}

(function(){
  const menu=document.getElementById('menuPanel');
  if(!menu)return;
  const mk=(id,label,fn)=>{
    let b=document.getElementById(id);
    if(!b){b=document.createElement('button');b.id=id;b.className='tbtn';menu.appendChild(b);}
    b.textContent=label;b.onclick=fn;
    ['mousedown','touchstart','pointerdown'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation(),{passive:true}));
    return b;
  };
  mk('mfKitBtn','🎁 Стартовый набор',()=>{
    if(!confirm('Выдать набор: пластины, детали, конвейеры, манипуляторы, печи, сборщики, энергетика, наука, патроны и 20 турелей?'))return;
    const n=giveKit();
    alert(n?('Выдано видов предметов: '+n+'. Открой инвентарь и строй.'):'Не удалось выдать набор — нет доступа к инвентарю.');
  });
  mk('mfSpace','💾 Место в браузере',()=>{
    const s=stats(),f=dropOrphans();
    alert('Занято: '+Math.round(s.used/1024)+' КБ (лимит ~5000)\nМиров: '+s.worlds+'\nКопий в хранилище: '+s.copies+'\nОсвобождено сейчас: '+f.kb+' КБ');
  });
  mk('mfRestore','📥 Восстановить из бэкапа',()=>{
    const inp=document.createElement('input');inp.type='file';inp.accept='.json,application/json';
    inp.onchange=()=>{
      const f=inp.files&&inp.files[0];if(!f)return;
      const rd=new FileReader();
      rd.onload=()=>{
        const r=restoreBackup(String(rd.result));
        if(r.ok){alert('Восстановлено миров: '+r.n+'. Перезагружаю.');location.reload();}
        else alert('Не удалось: '+r.err);
      };
      rd.readAsText(f);
    };
    inp.click();
  });
  mk('mfWipe','🗑 Удалить все копии (с бэкапом)',()=>{
    const d=idx();
    const activeName=(d&&d.list.find(e=>e.id===d.active)||{}).name||'текущий';
    const s=stats();
    if(!confirm('Удалить все миры, кроме открытого «'+activeName+'»?\nКопий: '+s.copies+'.\n\nСначала скачается резервная копия всех миров (JSON), потом удаление.'))return;
    const n=downloadBackup();
    const r=wipeCopies();
    alert('Скачано миров в бэкап: '+n+' (файл mini-factorio-backup-*.json в загрузках).\nУдалено копий: '+r.n+', освобождено '+r.kb+' КБ.\nСейчас перезагружу страницу.');
    setTimeout(()=>location.reload(),600);
  });
})();

try{
  const s=stats();
  if(s.orphans)dropOrphans();
}catch(e){}
window.__mfSpace={stats,dropOrphans,dropOldest,wipeCopies,giveKit,KIT};
})();
