// 1.4.19 — меню: ник + список миров из базы с видимыми названиями (заменяет 1.4.17 и 1.4.18).
// • Название каждого мира написано крупно белым цветом, под ним дата сохранения; стили заданы прямо в элементах, чтобы меню их не перебивало.
// • Клик по карточке или ⬇ — загрузить мир, 🗑 — удалить из базы.
// • Убрана лишняя пара полей «Название мира / Ник» из 1.4.17: осталось одно поле ника.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||!window.__mfCloud){console.warn('1.4.19: нет меню или __mfCloud — список миров в меню выключен');return;}
const C=window.__mfCloud;
const URL='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds';
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const KEY='mf-nick-nick';
let nick='';
try{nick=clean(localStorage.getItem(KEY)||'');}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,nick);}catch(e){}};
const mk=(tag,css,txt)=>{const e=document.createElement(tag);e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
const hdr=()=>{const k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;return k?{'apikey':k,'Authorization':'Bearer '+k}:null;};
const row=mk('div','display:flex;gap:6px;margin:6px 0;align-items:center');
const nickIn=mk('input','flex:1;min-width:0;padding:8px;border-radius:7px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:14px');
nickIn.id='mfNick';nickIn.placeholder='Ник игрока';nickIn.value=nick;
const bRef=mk('button','padding:8px 12px;border:none;border-radius:7px;background:#126ea5;color:#fff;font-size:14px;cursor:pointer','Обновить');
row.append(nickIn,bRef);
const list=mk('div','max-height:30vh;overflow:auto;display:none;flex-direction:column;gap:6px;margin-bottom:6px');
list.id='mfWorldList';
const sg=$('saveGame');
if(sg){menu.insertBefore(row,sg);menu.insertBefore(list,sg);}else{menu.appendChild(row);menu.appendChild(list);}
const setNick=()=>{nick=clean(nickIn.value);save();const a=$('wbNick');if(a)a.value=nick;};
nickIn.addEventListener('input',setNick);
async function refresh(){
  setNick();
  if(!nick){list.textContent='';list.style.display='none';return;}
  const h=hdr();if(!h){alert('Нет ключа Supabase.');return;}
  const r=await fetch(URL+'?nickname=eq.'+encodeURIComponent(nick)+'&select=name,updated_at&order=updated_at.desc',{headers:h});
  if(!r.ok){alert('Ошибка базы: HTTP '+r.status);return;}
  const rows=await r.json();
  list.textContent='';
  if(!rows.length){list.style.display='flex';list.appendChild(mk('div','color:#9fb8c9;font-size:13px','В базе нет миров для ника «'+nick+'».'));return;}
  list.style.display='flex';
  rows.forEach(w=>{
    const name=w.name||'Без названия';
    const card=mk('div','display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;background:#1b2c3a;border:1px solid #33566e;cursor:pointer');
    const info=mk('div','flex:1;min-width:0');
    info.append(mk('div','color:#ffffff;font-weight:bold;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',name),
      mk('div','color:#9fb8c9;font-size:12px;margin-top:2px','сохранён '+new Date(w.updated_at).toLocaleString('ru-RU')));
    const bs='border:none;border-radius:7px;padding:6px 10px;font-size:16px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer';
    const dl=mk('button',bs,'⬇');dl.title='Загрузить из базы';
    const del=mk('button',bs,'🗑');del.title='Удалить из базы';
    const load=async()=>{setNick();try{await C.loadCloud(name);}catch(e){alert('Ошибка базы: '+e.message);}};
    card.onclick=load;
    dl.onclick=ev=>{ev.stopPropagation();load();};
    del.onclick=async ev=>{
      ev.stopPropagation();
      if(!confirm('Удалить мир «'+name+'» из базы?'))return;
      const r2=await fetch(URL+'?nickname=eq.'+encodeURIComponent(nick)+'&name=eq.'+encodeURIComponent(name),{method:'DELETE',headers:hdr()});
      if(!r2.ok){alert('Ошибка удаления: HTTP '+r2.status);return;}
      refresh();
    };
    card.append(info,dl,del);list.appendChild(card);
  });
}
bRef.onclick=()=>refresh().catch(e=>alert('Ошибка базы: '+e.message));
if(sg){
  sg.onclick=async()=>{
    setNick();
    if(!nick){alert('Введи ник игрока.');return;}
    try{await C.saveCloud();refresh();}catch(e){alert('Ошибка базы: '+e.message);}
  };
}
if(nick)refresh().catch(e=>console.warn('1.4.19',e));
})();
