// 1.4.24 — автосохранение активного мира в базу (Supabase) раз в минуту.
// Берёт ник из поля/localStorage, пишет мир в public.worlds (ник + название мира, повторная запись обновляет). Локальное сохранение игры не трогаю.
// Не пишет, если ника нет, игра не запущена (открыт стартовый экран) или мир не изменился с прошлой записи.
(function(){
'use strict';
const URL='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds';
const EVERY=60000;
const $=id=>document.getElementById(id);
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const W=window.__mfWorlds,start=$('startScreen');
if(!W||!start){console.warn('1.4.24: нет миров или стартового экрана — автосохранение в базу выключено');return;}
const K=()=>String(window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY||'').trim();
const badge=document.createElement('div');
badge.style.cssText='position:fixed;left:10px;bottom:10px;z-index:99999;padding:5px 10px;border-radius:8px;background:rgba(10,20,30,.85);color:#b9d8bd;font-size:12px;opacity:0;transition:opacity .4s;pointer-events:none';
document.body.appendChild(badge);
let hideT=null;
function show(t,bad){badge.textContent=t;badge.style.color=bad?'#ff9d9d':'#b9d8bd';badge.style.opacity='1';clearTimeout(hideT);hideT=setTimeout(()=>{badge.style.opacity='0';},2500);}
let busy=false,lastKey='';
async function autosave(){
  if(busy)return;
  if(getComputedStyle(start).display!=='none')return;
  let nick='';
  try{nick=clean(($('wbNick')||{}).value||localStorage.getItem('mf-nick-nick')||'');}catch(e){}
  const key=K();
  if(!nick||!key)return;
  busy=true;
  try{
    try{if(typeof saveLocal==='function')saveLocal();}catch(e){}
    const idx=W.index,e=idx.list.find(x=>x.id===idx.active);
    if(!e)return;
    const text=localStorage.getItem(typeof SAVE_KEY!=='undefined'?SAVE_KEY:'mf-save');
    if(!text)return;
    let d;try{d=JSON.parse(text);}catch(err){return;}
    d.worldName=e.name;
    const sig=nick+'|'+e.name+'|'+(d.tick||0)+'|'+text.length;
    if(sig===lastKey)return;
    const r=await fetch(URL+'?on_conflict=nickname,name',{method:'POST',headers:{'apikey':key,'Authorization':'Bearer '+key,'Content-Type':'application/json','Prefer':'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({nickname:nick,name:e.name,data:d,updated_at:new Date().toISOString()})});
    if(!r.ok){show('☁ Не удалось сохранить в базу (HTTP '+r.status+')',true);return;}
    lastKey=sig;
    show('☁ Сохранено в базу: «'+e.name+'»');
  }catch(err){show('☁ Ошибка автосохранения в базу',true);}
  finally{busy=false;}
}
setInterval(autosave,EVERY);
})();
