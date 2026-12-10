// 5.14 — миры перестают размножаться и забивать localStorage.
// Причина «не удалось открыть мир: не хватает места в браузере»: каждый «⬇ Загрузить из базы» вызывал importText,
// который всегда создавал НОВЫЙ мир в списке и откладывал предыдущий в слот mf-world-<id>. Загрузка того же мира
// десять раз давала десять копий по 1–3 МБ, пока не кончалась квота ~5 МБ. 1.4.16 спрятал список миров, поэтому эти копии было не удалить.
// Здесь: (1) импорт мира с уже существующим именем ПЕРЕЗАПИСЫВАЕТ его, а не плодит копию;
// (2) при нехватке места автоматически удаляются осиротевшие слоты mf-world-* (миров из списка там уже нет);
// (3) в меню появляется кнопка очистки таких копий с показом, сколько освободилось.
(function(){
'use strict';
const W=window.__mfWorlds;
if(!W||!W.index||typeof saveLocal!=='function'||typeof restoreSave!=='function'||typeof validateSave!=='function'||typeof startGame!=='function'){
  console.warn('5.14: нет __mfWorlds или функций сохранения — защита от переполнения выключена');return;
}
const SAVE=(typeof SAVE_KEY!=='undefined')?SAVE_KEY:'mf-save';
const SLOT='mf-world-',IDX='mf-worlds-v1',MAXN=40;
const say=m=>{const x=document.getElementById('wbMsg');if(x)x.textContent=m;try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,MAXN);
const persist=()=>{try{localStorage.setItem(IDX,JSON.stringify(W.index));}catch(e){}};
const slotKey=id=>SLOT+id;

// осиротевшие слоты: данные есть, а мира в списке нет
function orphans(){
  const known=new Set(W.index.list.map(e=>e.id)),out=[];
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(!k||k.indexOf(SLOT)!==0)continue;
    const id=k.slice(SLOT.length);
    if(!known.has(id))out.push({k:k,sz:(localStorage.getItem(k)||'').length});
  }
  return out;
}
function dropOrphans(){
  let n=0,bytes=0;
  orphans().forEach(o=>{try{localStorage.removeItem(o.k);n++;bytes+=o.sz;}catch(e){}});
  return {n:n,kb:Math.round(bytes/1024)};
}
// запись с одной попыткой почистить мусор при переполнении
function put(k,val){
  try{localStorage.setItem(k,val);return true;}
  catch(err){
    const f=dropOrphans();
    try{localStorage.setItem(k,val);return true;}
    catch(e2){
      if(f.n)say('Освободил '+f.kb+' КБ старых копий, но места всё равно не хватает.');
      return false;
    }
  }
}

// отложить активный мир в его слот (как stash из 1.4.09, но с чисткой мусора)
function stashSafe(){
  try{saveLocal();}catch(e){}
  const raw=localStorage.getItem(SAVE);
  if(!raw)return true;
  if(!put(slotKey(W.index.active),raw)){
    alert('Не хватает места в браузере. Открой меню и нажми «🧹 Очистить копии миров», или удали миры из базы ненужные.');
    return false;
  }
  return true;
}

// импорт с перезаписью мира с тем же именем
function importText(text,fileName){
  let parsed;
  try{
    if(text.length>20*1024*1024)throw new Error('Слишком большой файл');
    parsed=JSON.parse(text);validateSave(parsed);
  }catch(err){alert('Не удалось прочитать файл: '+err.message);return false;}
  const name=clean(parsed.worldName)||clean(String(fileName||'').replace(/\.json$/i,''))||('Мир '+(W.index.list.length+1));
  const compact=JSON.stringify(parsed);
  parsed.worldName=name;
  const idx=W.index;
  const target=idx.list.find(e=>e.name===name&&e.id!==idx.active);

  if(target){
    // мир с таким именем уже есть — обновляем его данные, без новой копии
    if(!stashSafe())return false;
    if(!put(SAVE,compact)){alert('Не удалось загрузить мир: не хватает места в браузере.');return false;}
    try{restoreSave(parsed);}catch(err){alert('Не удалось открыть мир: '+err.message);return false;}
    try{localStorage.removeItem(slotKey(target.id));}catch(e){}
    idx.active=target.id;
    target.savedAt=Date.now();target.tick=parsed.tick||0;target.b=(parsed.buildings||[]).length;
    persist();
    try{saveLocal();}catch(_){}
    return true;
  }

  const active=idx.list.find(e=>e.id===idx.active);
  if(active&&active.name===name){
    // тот же мир, что открыт: пишем поверх, ничего не откладываем
    if(!put(SAVE,compact)){alert('Не удалось загрузить мир: не хватает места в браузере.');return false;}
    try{restoreSave(parsed);}catch(err){alert('Не удалось открыть мир: '+err.message);return false;}
    active.savedAt=Date.now();active.tick=parsed.tick||0;active.b=(parsed.buildings||[]).length;
    persist();
    try{saveLocal();}catch(_){}
    return true;
  }

  if(!stashSafe())return false;
  if(!put(SAVE,compact)){alert('Не удалось загрузить мир: не хватает места в браузере.');return false;}
  try{restoreSave(parsed);}catch(err){alert('Не удалось открыть мир: '+err.message);return false;}
  const e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),name:name,created:Date.now(),savedAt:Date.now(),tick:parsed.tick||0,b:(parsed.buildings||[]).length};
  idx.list.push(e);idx.active=e.id;persist();
  try{saveLocal();}catch(_){}
  return true;
}
W.importText=importText;

// кнопка очистки в меню игры
const menu=document.getElementById('menuPanel');
if(menu&&!document.getElementById('mfClean')){
  const b=document.createElement('button');
  b.id='mfClean';b.className='tbtn';b.textContent='🧹 Очистить копии миров';
  b.title='Удаляет локальные копии миров, которых больше нет в списке (освобождает место в браузере)';
  b.onclick=()=>{
    const f=dropOrphans();
    say(f.n?('Удалено копий: '+f.n+', освобождено '+f.kb+' КБ'):'Лишних копий нет — место занято самими мирами.');
  };
  menu.appendChild(b);
}

// при старте сразу убираем мусор от прошлых версий
try{dropOrphans();}catch(e){}
})();
