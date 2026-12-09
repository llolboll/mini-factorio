// 1.4.18 — в меню игры: только поле «Ник игрока», список миров из базы по нику.
// • В меню появляется одно поле: «Ник игрока».
// • Под ним список миров из базы по этому нику (название + дата сохранения).
// • Кнопка «☁ Сохранить в базу» сохраняет активный мир в Supabase по нику из поля; название мира берётся из активного мира.
// • Клик по миру в списке — загрузить его из базы.
// • Кнопка «🗑» рядом с миром — удалить его из базы.
// • Ник запоминается в localStorage.
// • На стартовом экране поле ника и кнопки базы остаются (дублируются, но это не мешает).
(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||!window.__mfCloud){console.warn('1.4.18: нет меню или __mfCloud — список в меню выключен');return;}
const C=window.__mfCloud;
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const key=k=>'mf-nick-'+k;
let nick='';
try{nick=clean(localStorage.getItem(key('nick'))||'');}catch(e){}
const save=()=>{try{localStorage.setItem(key('nick'),nick);}catch(e){}};
// ——— интерфейс в меню ———
const row=document.createElement('div');
row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;align-items:center';
const nickIn=document.createElement('input');nickIn.id='mfNick';nickIn.placeholder='Ник игрока';nickIn.value=nick;
nickIn.style.cssText='flex:1;min-width:140px;padding:6px 8px;border-radius:7px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:13px';
const bRef=document.createElement('button');bRef.textContent='Обновить';bRef.className='tbtn';
bRef.style.cssText='padding:6px 10px;font-size:13px';
bRef.onclick=()=>refresh().catch(e=>alert('Ошибка базы: '+e.message));
row.append(nickIn,bRef);
const list=document.createElement('div');list.id='mfWorldList';
list.style.cssText='max-height:22vh;overflow:auto;display:flex;flex-direction:column;gap:6px;margin-bottom:6px';
const sg=$('saveGame');
if(sg){menu.insertBefore(row,sg);menu.insertBefore(list,sg);}else{menu.appendChild(row);menu.appendChild(list);}
// синхронизация с полем на стартовом экране
const sync=()=>{
  const a=$('wbNick');
  if(a&&a.value!==nickIn.value)a.value=nickIn.value;
  nick=clean(nickIn.value);save();
};
nickIn.addEventListener('input',sync);
// ——— список миров из базы ———
async function refresh(){
  nick=clean(nickIn.value);save();
  if(!nick){list.textContent='';list.style.display='none';return;}
  const k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
  if(!k){alert('Нет ключа Supabase.');return;}
  const r=await fetch('https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds?nickname=eq.'+encodeURIComponent(nick)+'&select=name,updated_at&order=updated_at.desc',{headers:{'apikey':k,'Authorization':'Bearer '+k}});
  if(!r.ok){alert('Ошибка базы: HTTP '+r.status);return;}
  const rows=await r.json();
  list.textContent='';list.style.display=rows.length?'flex':'none';
  rows.forEach(w=>{
    const c=document.createElement('div');c.className='wb-card';
    const i=document.createElement('div');i.className='wb-info';
    const nm=document.createElement('div');nm.className='wb-name';nm.textContent=w.name;
    const mt=document.createElement('div');mt.className='wb-meta';mt.textContent='в базе · сохранён '+new Date(w.updated_at).toLocaleString('ru-RU');
    i.append(nm,mt);
    const b=document.createElement('div');b.className='wb-btns';
    const dl=document.createElement('button');dl.textContent='⬇';dl.title='Загрузить из базы';
    dl.onclick=async ev=>{ev.stopPropagation();await loadCloud(w.name);};
    const del=document.createElement('button');del.textContent='🗑';del.title='Удалить из базы';
    del.onclick=async ev=>{ev.stopPropagation();if(!confirm('Удалить мир «'+w.name+'» из базы?'))return;await deleteCloud(w.name);refresh();};
    b.append(dl,del);c.append(i,b);list.appendChild(c);
  });
}
async function loadCloud(name){
  nick=clean(nickIn.value);save();
  if(!nick){alert('Введи ник игрока.');return;}
  const a=$('wbNick');if(a)a.value=nick;
  return C.loadCloud(name);
}
async function deleteCloud(name){
  nick=clean(nickIn.value);save();
  if(!nick){alert('Введи ник игрока.');return;}
  const k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
  if(!k){alert('Нет ключа Supabase.');return;}
  const r=await fetch('https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds?nickname=eq.'+encodeURIComponent(nick)+'&name=eq.'+encodeURIComponent(name),{method:'DELETE',headers:{'apikey':k,'Authorization':'Bearer '+k}});
  if(!r.ok){alert('Ошибка удаления: HTTP '+r.status);return;}
  alert('Удалён из базы: «'+name+'» (ник '+nick+')');
}
// ——— кнопка «Сохранить в базу» использует ник из меню ———
const sg2=$('saveGame');
if(sg2){
  sg2.onclick=async()=>{
    nick=clean(nickIn.value);save();
    if(!nick){alert('Введи ник игрока.');return;}
    const a=$('wbNick');if(a)a.value=nick;
    try{await C.saveCloud();}catch(e){alert('Ошибка базы: '+e.message);}
  };
}
if(nick)refresh().catch(e=>alert('Ошибка базы: '+e.message));
})();
