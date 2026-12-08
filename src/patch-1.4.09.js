// 1.4.09 — выбор мира перед входом в игру.
//   • На стартовом экране список миров: выбрать, переименовать, скопировать, выгрузить в файл, удалить.
//   • «➕ Новый мир» создаёт отдельный мир с названием; «📂 Файл с ПК» добавляет мир из JSON-файла сохранения (текущий мир не затирается).
//   • В меню игры: «🌍 Миры» (вернуться к списку), «✏ Переименовать мир»; «Новая карта» теперь создаёт новый мир, а не стирает текущий;
//     «Загрузить файл» добавляет мир из файла; «Экспорт» называет файл по имени мира.
// Хранение: активный мир лежит там же, где и раньше (ключ основного сохранения, его читают облако и остальные патчи),
// остальные — в отдельных ключах браузера, так что место занимает по одной копии на мир. Старое сохранение становится «Мой мир».
(function(){
'use strict';
const $=id=>document.getElementById(id);
const start=$('startScreen'),menu=$('menuPanel');
if(!start||!menu||typeof SAVE_KEY==='undefined'||typeof restoreSave!=='function'||typeof validateSave!=='function'||typeof startGame!=='function'||typeof snapshot!=='function'){
  console.warn('1.4.09: не найдены элементы или функции сохранения — выбор мира выключен');return;
}
const IDX_KEY='mf-worlds-v1',SLOT='mf-world-',MAXN=40;
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const say=m=>{const x=$('wbMsg');if(x)x.textContent=m;toast(m);};
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,MAXN);
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};

// ——— индекс миров ———
let idx=null;
try{
  const j=JSON.parse(localStorage.getItem(IDX_KEY));
  if(j&&Array.isArray(j.list)&&j.list.length&&j.list.some(e=>e&&e.id===j.active))idx=j;
}catch(e){}
function persist(){try{localStorage.setItem(IDX_KEY,JSON.stringify(idx));}catch(e){}}
const find=id=>idx.list.find(e=>e.id===id);
const cur=()=>find(idx.active);
const slotKey=id=>SLOT+id;

if(!idx){
  const e={id:newId(),name:'Мой мир',created:Date.now(),savedAt:Date.now(),tick:0,b:0};
  try{
    const raw=localStorage.getItem(SAVE_KEY);
    if(raw){
      const d=JSON.parse(raw);
      e.savedAt=Date.parse(d.savedAt)||e.savedAt;e.tick=d.tick||0;e.b=Array.isArray(d.buildings)?d.buildings.length:0;
      if(d.worldName)e.name=clean(d.worldName)||e.name;
    }else{e.tick=tick;e.b=buildings.length;}
  }catch(_){}
  idx={v:1,active:e.id,list:[e]};
  persist();
}

function touch(){
  const e=cur();if(!e)return;
  e.savedAt=Date.now();e.tick=tick;e.b=buildings.length;
  persist();
}
// каждое сохранение активного мира обновляет его строку в списке (данные не дублируются)
const _setItem=Storage.prototype.setItem;
Storage.prototype.setItem=function(k){
  const r=_setItem.apply(this,arguments);
  if(k===SAVE_KEY&&this===localStorage){try{touch();}catch(e){}}
  return r;
};
const _snapshot=snapshot;
snapshot=function(){const s=_snapshot();const e=cur();if(e)s.worldName=e.name;return s;};

// ——— перенос данных между «активным» и «отложенными» мирами ———
function stash(){
  const prev=idx.active;
  try{saveLocal();}catch(e){}
  const raw=localStorage.getItem(SAVE_KEY);
  if(!raw)return true;
  try{
    localStorage.setItem(slotKey(prev),raw);
    const e=find(prev);if(e){e.tick=tick;e.b=buildings.length;e.savedAt=Date.now();}
    persist();return true;
  }catch(err){
    alert('Не хватает места в браузере, чтобы сохранить текущий мир отдельно. Выгрузи миры в файлы или удали лишние.');
    return false;
  }
}
function unstash(prev){try{localStorage.removeItem(slotKey(prev));}catch(e){}}
function setActive(id){idx.active=id;persist();}

function switchTo(id){
  if(id===idx.active)return true;
  const e=find(id);if(!e)return false;
  const text=localStorage.getItem(slotKey(id));
  if(!text){alert('Данные мира «'+e.name+'» не найдены.');return false;}
  let data;
  try{data=JSON.parse(text);validateSave(JSON.parse(text));}
  catch(err){alert('Мир «'+e.name+'» повреждён: '+err.message);return false;}
  const prev=idx.active;
  if(!stash())return false;
  try{localStorage.setItem(SAVE_KEY,text);}
  catch(err){unstash(prev);alert('Не удалось загрузить мир: не хватает места в браузере.');return false;}
  try{
    restoreSave(data);
  }catch(err){
    // вернуть прежний мир
    try{const back=localStorage.getItem(slotKey(prev));if(back){localStorage.setItem(SAVE_KEY,back);restoreSave(JSON.parse(back));}}catch(_){}
    unstash(prev);alert('Не удалось открыть мир: '+err.message);return false;
  }
  localStorage.removeItem(slotKey(id));
  setActive(id);
  try{saveLocal();}catch(_){}
  return true;
}

function createWorld(name){
  name=clean(name)||('Мир '+(idx.list.length+1));
  const prev=idx.active;
  if(!stash())return false;
  try{startGame();}
  catch(err){
    try{const back=localStorage.getItem(slotKey(prev));if(back){restoreSave(JSON.parse(back));}}catch(_){}
    unstash(prev);alert('Не удалось создать мир: '+err.message);return false;
  }
  const e={id:newId(),name:name,created:Date.now(),savedAt:Date.now(),tick:0,b:0};
  idx.list.push(e);setActive(e.id);
  try{saveLocal();}catch(_){}
  return true;
}

function importText(text,fileName){
  let parsed;
  try{
    if(text.length>20*1024*1024)throw new Error('Слишком большой файл');
    parsed=JSON.parse(text);validateSave(JSON.parse(text));
  }catch(err){alert('Не удалось прочитать файл: '+err.message);return false;}
  const name=clean(parsed.worldName)||clean(String(fileName||'').replace(/\.json$/i,'').replace(/^factorio-save-/,'Мир из файла '))||('Мир '+(idx.list.length+1));
  const prev=idx.active;
  if(!stash())return false;
  const compact=JSON.stringify(parsed);
  try{localStorage.setItem(SAVE_KEY,compact);}
  catch(err){unstash(prev);alert('Не удалось добавить мир: не хватает места в браузере.');return false;}
  try{restoreSave(parsed);}
  catch(err){
    try{const back=localStorage.getItem(slotKey(prev));if(back){localStorage.setItem(SAVE_KEY,back);restoreSave(JSON.parse(back));}}catch(_){}
    unstash(prev);alert('Не удалось открыть мир из файла: '+err.message);return false;
  }
  const e={id:newId(),name:name,created:Date.now(),savedAt:Date.now(),tick:parsed.tick||0,b:(parsed.buildings||[]).length};
  idx.list.push(e);setActive(e.id);
  try{saveLocal();}catch(_){}
  return true;
}

function textOf(id){
  if(id===idx.active){try{saveLocal();}catch(e){}return localStorage.getItem(SAVE_KEY);}
  return localStorage.getItem(slotKey(id));
}
function copyWorld(id){
  const e=find(id),text=e&&textOf(id);
  if(!text)return;
  const ne={id:newId(),name:clean(e.name+' (копия)'),created:Date.now(),savedAt:e.savedAt,tick:e.tick,b:e.b};
  try{localStorage.setItem(slotKey(ne.id),text);}
  catch(err){alert('Не хватает места в браузере для копии. Выгрузи мир в файл или удали лишние.');return;}
  idx.list.push(ne);persist();
  say('Создана копия: «'+ne.name+'»');
}
function exportWorld(id){
  const e=find(id),text=e&&textOf(id);
  if(!text)return;
  let out=text;
  try{const d=JSON.parse(text);d.worldName=e.name;out=JSON.stringify(d);}catch(_){}
  const blob=new Blob([out],{type:'application/json'}),url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;
  a.download=(e.name.replace(/[\\/:*?"<>|]+/g,'_')||'world')+'-'+new Date().toISOString().slice(0,16).replace(/[:T]/g,'-')+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  say('Мир «'+e.name+'» выгружен в файл');
}
function renameWorld(id){
  const e=find(id);if(!e)return;
  const n=prompt('Название мира (до '+MAXN+' символов):',e.name);
  if(n===null)return;
  const c=clean(n);if(!c){alert('Название не может быть пустым.');return;}
  e.name=c;persist();
  if(id===idx.active){try{saveLocal();}catch(_){}}
  say('Мир переименован: «'+c+'»');
}
function deleteWorld(id){
  const e=find(id);if(!e)return;
  if(idx.list.length<2){alert('Это единственный мир. Сначала создай другой.');return;}
  if(!confirm('Удалить мир «'+e.name+'»? Это нельзя отменить. Если мир нужен, сначала выгрузи его в файл.'))return;
  if(id===idx.active){
    const other=idx.list.filter(x=>x.id!==id).sort((a,b)=>b.savedAt-a.savedAt)[0];
    if(!switchTo(other.id))return;
  }
  localStorage.removeItem(slotKey(id));
  idx.list=idx.list.filter(x=>x.id!==id);persist();
  say('Мир «'+e.name+'» удалён');
}

// ——— интерфейс стартового экрана ———
const css=document.createElement('style');
css.textContent=
 '#startScreen{overflow:auto;justify-content:flex-start!important}'+
 '#startScreen>:first-child{margin-top:auto}#startScreen>:last-child{margin-bottom:auto}'+
 '#worldBox{width:min(560px,94vw);background:rgba(10,20,30,.78);border:1px solid #33566e;border-radius:12px;padding:10px;text-align:left}'+
 '.wb-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;color:#7fd4ff}'+
 '.wb-head button{border:none;border-radius:8px;padding:7px 11px!important;font-size:13px!important;background:rgba(18,115,165,.85)!important;color:#fff;cursor:pointer;margin-left:6px}'+
 '#wbList{max-height:34vh;overflow:auto;display:flex;flex-direction:column;gap:6px}'+
 '.wb-card{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;background:#1b2c3a;border:1px solid #33566e;cursor:pointer}'+
 '.wb-card:hover{background:#25384a}'+
 '.wb-card.active{border-color:#7ee787;background:#1c3a2c}'+
 '.wb-info{flex:1;min-width:0}'+
 '.wb-name{color:#e8f1ff;font-weight:bold;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'+
 '.wb-meta{color:#9fb8c9;font-size:11.5px;margin-top:2px}'+
 '.wb-btns{display:flex;gap:4px}'+
 '.wb-btns button{border:none!important;border-radius:7px!important;padding:5px 8px!important;font-size:14px!important;background:rgba(255,255,255,.1)!important;color:#e8f1ff;cursor:pointer}'+
 '.wb-btns button:hover{background:rgba(255,255,255,.22)!important}'+
 '#wbMsg{color:#b9d8bd;font-size:12px;min-height:16px;margin-top:6px}'+
 '#worldNow{color:#7ee787;font-size:12px;text-align:center}';
document.head.appendChild(css);

const box=el('div');box.id='worldBox';
const head=el('div','wb-head');
head.appendChild(el('b',null,'Выбери мир'));
const hb=el('span');
const bNew=el('button',null,'➕ Новый мир'),bOpen=el('button',null,'📂 Файл с ПК');
hb.append(bNew,bOpen);head.appendChild(hb);
const list=el('div');list.id='wbList';
const msg=el('div');msg.id='wbMsg';
const file=document.createElement('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
box.append(head,list,msg,file);
const playFs=$('playFs');
if(playFs)start.insertBefore(box,playFs);else start.appendChild(box);

function fmtMeta(e){
  const t=Math.floor((e.tick||0)/(typeof TPS==='number'?TPS:30)),h=Math.floor(t/3600),m=Math.floor(t%3600/60);
  const d=new Date(e.savedAt||Date.now()).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  return 'Зданий: '+(e.b||0)+' · в игре: '+h+' ч '+m+' мин · сохранён '+d;
}
function render(){
  list.textContent='';
  idx.list.slice().sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)).forEach(e=>{
    const card=el('div','wb-card'+(e.id===idx.active?' active':''));
    const info=el('div','wb-info');
    info.appendChild(el('div','wb-name',e.name+(e.id===idx.active?'  ● открыт':'')));
    info.appendChild(el('div','wb-meta',fmtMeta(e)));
    const btns=el('div','wb-btns');
    const mk=(txt,title,fn)=>{const b=el('button',null,txt);b.title=title;b.onclick=ev=>{ev.stopPropagation();fn();render();updateNow();};btns.appendChild(b);};
    mk('✏','Переименовать',()=>renameWorld(e.id));
    mk('⧉','Сделать копию',()=>copyWorld(e.id));
    mk('⬇','Выгрузить в файл',()=>exportWorld(e.id));
    mk('🗑','Удалить',()=>deleteWorld(e.id));
    card.onclick=()=>{
      if(e.id===idx.active){say('Открыт мир «'+e.name+'». Нажми «Играть».');return;}
      if(switchTo(e.id))say('Загружен мир «'+e.name+'». Нажми «Играть».');
      render();updateNow();
    };
    card.append(info,btns);
    list.appendChild(card);
  });
}
function updateNow(){const n=$('worldNow');if(n&&cur())n.textContent='🌍 Мир: '+cur().name;}

bNew.onclick=()=>{
  const n=prompt('Название нового мира:','Мир '+(idx.list.length+1));
  if(n===null)return;
  if(createWorld(n))say('Создан новый мир «'+cur().name+'». Нажми «Играть».');
  render();updateNow();
};
bOpen.onclick=()=>file.click();
file.onchange=()=>{
  const f=file.files&&file.files[0];if(!f)return;
  const rd=new FileReader();
  rd.onload=()=>{if(importText(String(rd.result),f.name))say('Мир «'+cur().name+'» добавлен из файла. Нажми «Играть».');render();updateNow();};
  rd.onerror=()=>alert('Не удалось прочитать файл');
  rd.readAsText(f);
  file.value='';
};

// ——— меню игры ———
const now=el('div');now.id='worldNow';
const h3=menu.querySelector('h3');
if(h3&&h3.nextSibling)menu.insertBefore(now,h3.nextSibling);else menu.appendChild(now);
const mWorlds=el('button','tbtn','🌍 Миры (выбор мира)');
mWorlds.onclick=()=>{menu.classList.remove('open');render();start.style.display='flex';};
const mRename=el('button','tbtn','✏ Переименовать мир');
mRename.onclick=()=>{renameWorld(idx.active);updateNow();render();};
const sg=$('saveGame');
if(sg){menu.insertBefore(mWorlds,sg);menu.insertBefore(mRename,sg);}else{menu.appendChild(mWorlds);menu.appendChild(mRename);}

const startBtn=$('startBtn');
if(startBtn){
  startBtn.textContent='🎲 Новый мир';
  startBtn.addEventListener('click',e=>{
    e.stopImmediatePropagation();e.preventDefault();
    const n=prompt('Название нового мира (текущий мир сохранится в списке):','Мир '+(idx.list.length+1));
    if(n===null)return;
    menu.classList.remove('open');
    if(createWorld(n))toast('Создан мир «'+cur().name+'»');
    render();updateNow();
  },true);
}
const impBtn=$('importGame');
if(impBtn){
  impBtn.textContent='Загрузить файл (новый мир)';
  impBtn.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();file.click();},true);
}
const expBtn=$('exportGame');
if(expBtn){
  expBtn.addEventListener('click',e=>{e.stopImmediatePropagation();e.preventDefault();exportWorld(idx.active);},true);
}

window.__mfWorlds={switchTo,createWorld,importText,copyWorld,renameWorld,deleteWorld,get index(){return idx;}};
render();updateNow();
})();
