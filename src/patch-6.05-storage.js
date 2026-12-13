// 6.05 — место в браузере + безопасное удаление копий.
// • Перед «Удалить все копии» теперь АВТОМАТИЧЕСКИ скачивается файл mini-factorio-backup-*.json со всеми мирами.
// • Кнопка «📥 Восстановить из бэкапа» возвращает миры из этого файла обратно.
// • «💾 Место в браузере» показывает занятое место.
// • Любая запись в localStorage при переполнении сама чистит копии и старые миры.
(function(){
'use strict';
if(typeof localStorage==='undefined')return;
const SLOT='mf-world-',IDX='mf-worlds-v1',MAIN='mini-factorio-save-v1';
const say=m=>{console.log('6.05:',m);try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};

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
    const k=SLOT+e.id;
    freed+=sizeOf(k);
    try{localStorage.removeItem(k);}catch(err){}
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
  if(d){
    d.list=d.list.filter(e=>e.id===active);
    saveIdx(d);
  }
  return {n,kb:Math.round(b/1024)};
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
  return {used,worlds:d?d.list.length:0,copies:slotKeys().length,orphans:orphanKeys().length};
}

// ——— бэкап и восстановление ———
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
    const isActive=id===d.active;
    const key=isActive?MAIN:SLOT+id;
    try{localStorage.setItem(key,w.data);}catch(e){continue;}
    if(!d.list.some(x=>x.id===id))d.list.push({id,name:w.name||('Восстановлен '+(n+1)),created:Date.now(),savedAt:Date.now(),tick:0,b:0});
    n++;
  }
  if(!d.active&&d.list.length)d.active=d.list[0].id;
  saveIdx(d);
  return {ok:true,n};
}
window.__mfBackup={downloadBackup,restoreBackup};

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
  mk('mfSpace','💾 Место в браузере',()=>{
    const s=stats(),f=dropOrphans();
    alert('Занято в браузере: '+Math.round(s.used/1024)+' КБ (лимит ~5000 КБ)\nМиров в списке: '+s.worlds+'\nКопий в хранилище: '+s.copies+'\nОсиротевших копий: '+(s.orphans+f.n)+'\n\n'+(f.n?('Удалено копий: '+f.n+', освобождено '+f.kb+' КБ.'):'Осиротевших копий нет.'));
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
  mk('mfWipe','🗑 Удалить все копии (оставить открытый)',()=>{
    const d=idx();
    const activeName=(d&&d.list.find(e=>e.id===d.active)||{}).name||'текущий';
    const s=stats();
    if(!confirm('Удалить все миры, кроме открытого «'+activeName+'»?\nКопий в хранилище: '+s.copies+'.\n\nСейчас скачается резервная копия всех миров (JSON), потом удаление.'))return;
    const n=downloadBackup();
    const r=wipeCopies();
    alert('Скачано резервных копий: '+n+' (файл mini-factorio-backup-*.json в загрузках).\nУдалено копий: '+r.n+', освобождено '+r.kb+' КБ.\nСейчас перезагружу страницу.');
    setTimeout(()=>location.reload(),600);
  });
})();

try{
  const s=stats();
  if(s.orphans)dropOrphans();
  if(s.used>4*1024*1024&&s.copies>3)dropOldest(1024*1024);
}catch(e){}
window.__mfSpace={stats,dropOrphans,dropOldest,wipeCopies};
})();
