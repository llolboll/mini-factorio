// 1.4.17 — в меню игры: поля «Название мира» и «Ник игрока», сохранение в базу по этим полям.
// • В меню появляются два поля: «Название мира» и «Ник игрока».
// • Кнопка «☁ Сохранить в базу» сохраняет активный мир в Supabase по нику и названию из полей.
// • Кнопка «⬇ Загрузить из базы» загружает мир по нику и названию из полей.
// • Кнопка «🗑 Удалить из базы» удаляет мир по нику и названию из полей.
// • Ник и название запоминаются в localStorage.
// • На стартовом экране поле ника и кнопки базы остаются (дублируются, но это не мешает).
(function(){
'use strict';
const $=id=>document.getElementById(id);
const menu=$('menuPanel');
if(!menu||!window.__mfCloud){console.warn('1.4.17: нет меню или __mfCloud — поля в меню выключены');return;}
const C=window.__mfCloud;
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const key=k=>'mf-nick-'+k;
let nick='',wname='';
try{nick=clean(localStorage.getItem(key('nick'))||'');}catch(e){}
try{wname=clean(localStorage.getItem(key('world'))||'');}catch(e){}
const save=()=>{try{localStorage.setItem(key('nick'),nick);localStorage.setItem(key('world'),wname);}catch(e){}};
// ——— интерфейс в меню ———
const row=document.createElement('div');
row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:6px 0;align-items:center';
const nameIn=document.createElement('input');nameIn.id='mfWorldName';nameIn.placeholder='Название мира';nameIn.value=wname;
nameIn.style.cssText='flex:1;min-width:140px;padding:6px 8px;border-radius:7px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:13px';
const nickIn=document.createElement('input');nickIn.id='mfNick';nickIn.placeholder='Ник игрока';nickIn.value=nick;
nickIn.style.cssText='flex:1;min-width:140px;padding:6px 8px;border-radius:7px;border:1px solid #33566e;background:#0f1c26;color:#e8f1ff;font-size:13px';
row.append(nameIn,nickIn);
const sg=$('saveGame');
if(sg)menu.insertBefore(row,sg);else menu.appendChild(row);
// синхронизация с полями на стартовом экране
const sync=()=>{
  const a=$('wbNick'),b=$('wbNick');
  if(a&&a.value!==nickIn.value)a.value=nickIn.value;
  nick=clean(nickIn.value);wname=clean(nameIn.value);save();
};
nickIn.addEventListener('input',sync);
nameIn.addEventListener('input',sync);
// ——— кнопка «Сохранить в базу» использует поля из меню ———
const sg2=$('saveGame');
if(sg2){
  sg2.onclick=async()=>{
    nick=clean(nickIn.value);wname=clean(nameIn.value);save();
    if(!nick){alert('Введи ник игрока.');return;}
    if(!wname){alert('Введи название мира.');return;}
    try{
      // подменить значения в стартовом экране, чтобы saveCloud взял их
      const a=$('wbNick');if(a)a.value=nick;
      // временно подменить lastWorld через C
      C.lastWorld=wname;
      await C.saveCloud();
    }catch(e){alert('Ошибка базы: '+e.message);}
  };
}
// ——— кнопка «Загрузить из базы» использует поля из меню ———
const oldLoad=C.loadCloud;
C.loadCloud=async(name)=>{
  nick=clean(nickIn.value);wname=clean(nameIn.value);save();
  if(!nick){alert('Введи ник игрока.');return;}
  if(!wname){alert('Введи название мира.');return;}
  const a=$('wbNick');if(a)a.value=nick;
  return oldLoad(wname);
};
// ——— кнопка «Удалить из базы» использует поля из меню ———
C.deleteCloud=async()=>{
  nick=clean(nickIn.value);wname=clean(nameIn.value);save();
  if(!nick){alert('Введи ник игрока.');return;}
  if(!wname){alert('Введи название мира.');return;}
  const k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
  if(!k){alert('Нет ключа Supabase.');return;}
  const r=await fetch('https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds?nickname=eq.'+encodeURIComponent(nick)+'&name=eq.'+encodeURIComponent(wname),{method:'DELETE',headers:{'apikey':k,'Authorization':'Bearer '+k}});
  if(!r.ok){alert('Ошибка удаления: HTTP '+r.status);return;}
  alert('Удалён из базы: «'+wname+'» (ник '+nick+')');
};
})();
