// 1.4.15 — миры в Supabase по нику игрока (без пароля, как договорились).
// • На стартовом экране: поле «Ник», кнопка «Обновить», список миров из базы по этому нику.
// • Кнопки: «☁ Сохранить в базу» (активный мир), «⬇ Загрузить из базы» (выбранный мир), «🗑 Удалить из базы».
// • Ник и последнее имя мира запоминаются в localStorage. Если ник пустой — кнопки базы не работают, локальные миры остаются как были.
// • Таблица: public.worlds (nickname, name, data jsonb, updated_at). Уникальность (nickname, name): повторное сохранение обновляет мир.
// • Без Supabase JS: обычный fetch к REST API, ключ берётся из window.SUPABASE_ANON_KEY (задай в index.html или в консоли).
(function(){
'use strict';
const URL='https://bzbncztuogvtyqutctvo.supabase.co';
const TABLE='worlds';
const $=id=>document.getElementById(id);
const start=$('startScreen');
if(!start||!window.__mfWorlds){console.warn('1.4.15: нет стартового экрана или __mfWorlds — миры в базе выключены');return;}
const W=window.__mfWorlds;
const toast=m=>{try{window.__mf&&window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const say=m=>{const x=$('wbMsg');if(x)x.textContent=m;toast(m);};
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const key=k=>'mf-nick-'+k;
let nick='';
try{nick=clean(localStorage.getItem(key('nick'))||'');}catch(e){}
let lastWorld='';
try{lastWorld=clean(localStorage.getItem(key('world'))||'');}catch(e){}
const saveNick=()=>{try{localStorage.setItem(key('nick'),nick);localStorage.setItem(key('world'),lastWorld);}catch(e){}};
function getKey(){
  let k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
  if(k)return String(k).trim();
  try{k=localStorage.getItem('mf-supabase-key');}catch(e){}
  return k?String(k).trim():'';
}
async function api(method,path,body){
  const k=getKey();
  if(!k)throw new Error('Нет ключа Supabase. Вставь window.SUPABASE_ANON_KEY в консоль или в index.html.');
  const opt={method:method,headers:{'apikey':k,'Authorization':'Bearer '+k,'Content-Type':'application/json','Prefer':'return=representation'}};
  if(body!==undefined)opt.body=JSON.stringify(body);
  const r=await fetch(URL+'/rest/v1/'+path,opt);
  const t=await r.text();
  let j=null;try{j=t?JSON.parse(t):null;}catch(e){}
  if(!r.ok)throw new Error((j&&j.message)||('HTTP '+r.status));
  return j||[];
}
function activeText(){
  try{if(typeof saveLocal==='function')saveLocal();}catch(e){}
  const id=W.index.active,e=W.index.list.find(x=>x.id===id);
  if(!e)return null;
  let text=localStorage.getItem('mf-world-'+id);
  if(id===W.index.active)text=localStorage.getItem(typeof SAVE_KEY!=='undefined'?SAVE_KEY:'mf-save');
  if(!text)return null;
  let d;try{d=JSON.parse(text);}catch(err){return null;}
  d.worldName=e.name;
  return {name:e.name,data:d};
}
async function refresh(){
  const n=clean($('wbNick').value);
  if(!n){say('Введи ник, чтобы увидеть миры из базы.');return;}
  nick=n;saveNick();
  const rows=await api('GET',TABLE+'?nickname=eq.'+encodeURIComponent(n)+'&select=name,updated_at&order=updated_at.desc');
  const box=$('wbCloud');box.textContent='';
  if(!rows.length){box.textContent='В базе нет миров для ника «'+n+'».';return;}
  rows.forEach(r=>{
    const c=document.createElement('div');c.className='wb-card';
    const i=document.createElement('div');i.className='wb-info';
    const nm=document.createElement('div');nm.className='wb-name';nm.textContent=r.name;
    const mt=document.createElement('div');mt.className='wb-meta';mt.textContent='в базе · сохранён '+new Date(r.updated_at).toLocaleString('ru-RU');
    i.append(nm,mt);
    const b=document.createElement('div');b.className='wb-btns';
    const dl=document.createElement('button');dl.textContent='⬇';dl.title='Загрузить из базы';
    dl.onclick=async ev=>{ev.stopPropagation();await loadCloud(r.name);};
    const del=document.createElement('button');del.textContent='🗑';del.title='Удалить из базы';
    del.onclick=async ev=>{ev.stopPropagation();if(!confirm('Удалить мир «'+r.name+'» из базы?'))return;await api('DELETE',TABLE+'?nickname=eq.'+encodeURIComponent(n)+'&name=eq.'+encodeURIComponent(r.name));say('Удалён из базы: «'+r.name+'»');refresh();};
    b.append(dl,del);c.append(i,b);box.appendChild(c);
  });
  say('Найдено миров в базе: '+rows.length);
}
async function saveCloud(){
  const n=clean($('wbNick').value);
  if(!n){say('Введи ник, чтобы сохранить мир в базу.');return;}
  nick=n;saveNick();
  const a=activeText();
  if(!a){say('Не удалось собрать текущий мир для базы.');return;}
  lastWorld=a.name;saveNick();
  await api('POST',TABLE,{nickname:n,name:a.name,data:a.data},{onConflict:'nickname,name'});
  say('Сохранён в базу: «'+a.name+'» (ник '+n+')');
  refresh();
}
async function loadCloud(name){
  const n=clean($('wbNick').value);
  if(!n){say('Введи ник, чтобы загрузить мир из базы.');return;}
  nick=n;saveNick();
  const rows=await api('GET',TABLE+'?nickname=eq.'+encodeURIComponent(n)+'&name=eq.'+encodeURIComponent(name)+'&select=data&limit=1');
  if(!rows.length){say('В базе нет мира «'+name+'» для ника '+n);return;}
  const d=rows[0].data;
  if(!d||typeof d!=='object'){say('Данные мира «'+name+'» повреждены.');return;}
  if(typeof W.importText!=='function'){say('Локальный импорт недоступен.');return;}
  if(W.importText(JSON.stringify(d),name+'.json')){
    lastWorld=name;saveNick();
    say('Загружен из базы: «'+name+'» (ник '+n+')');
  }
}
// ——— интерфейс ———
const css=document.createElement('style');
css.textContent='#wbNick{width:180px;padding:6px 8px;border-radius:7px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:13px}#wbCloud{max-height:22vh;overflow:auto;display:flex;flex-direction:column;gap:6px;margin-top:6px}#wbCloud:empty::after{content:"Нет миров в базе для этого ника.";color:#9fb8c9;font-size:12px}.wb-cloud-btns{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.wb-cloud-btns button{border:none;border-radius:8px;padding:7px 11px;font-size:13px;background:rgba(18,115,165,.85);color:#fff;cursor:pointer}.wb-cloud-btns button:hover{background:rgba(30,140,190,.95)}';
document.head.appendChild(css);
const box=$('worldBox');
if(!box){console.warn('1.4.15: не найден #worldBox — миры в базе выключены');return;}
const nickRow=document.createElement('div');nickRow.style.cssText='display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap';
const nickIn=document.createElement('input');nickIn.id='wbNick';nickIn.placeholder='Ник игрока';nickIn.value=nick;
const bRef=document.createElement('button');bRef.textContent='Обновить';bRef.onclick=()=>refresh().catch(e=>say('Ошибка базы: '+e.message));
nickRow.append(nickIn,bRef);
const cloud=document.createElement('div');cloud.id='wbCloud';
const cb=document.createElement('div');cb.className='wb-cloud-btns';
const bSave=document.createElement('button');bSave.textContent='☁ Сохранить в базу';bSave.onclick=()=>saveCloud().catch(e=>say('Ошибка базы: '+e.message));
const bLoad=document.createElement('button');bLoad.textContent='⬇ Загрузить из базы';bLoad.onclick=()=>{const n=clean($('wbNick').value);if(!n){say('Введи ник.');return;}const nm=prompt('Название мира в базе:',lastWorld||'Мой мир');if(nm===null)return;loadCloud(clean(nm)||'Мой мир').catch(e=>say('Ошибка базы: '+e.message));};
cb.append(bSave,bLoad);
box.insertBefore(nickRow,box.firstChild);
box.insertBefore(cloud,box.children[1]||null);
box.insertBefore(cb,cloud.nextSibling);
if(nick)refresh().catch(e=>say('Ошибка базы: '+e.message));
window.__mfCloud={refresh,saveCloud,loadCloud,get nick(){return nick;}};
})();
