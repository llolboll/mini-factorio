// 6.37 — удаление миров прямо в главном меню, рядом с надписью «🌍 Мир: …».
// Кнопка 🗑 стоит рядом с именем мира и в главном меню, и в меню по Esc. Удаляет выбранный мир с подтверждением:
// локальную копию, а если задан ник и мир есть в базе — ещё и запись в Supabase. Если мир последний, удаление запрещено.
(function(){
'use strict';
try{
const $=id=>document.getElementById(id);
const W=window.__mfWorlds;
if(!W||!W.index){console.warn('6.37: нет списка миров — удаление из главного меню выключено');return;}
const say=m=>{const x=$('wbMsg');if(x)x.textContent=m;try{window.__mf.toast&&window.__mf.toast(m);}catch(e){}};
const curName=()=>{try{const e=W.index.list.find(x=>x.id===W.index.active);return e?e.name:'';}catch(e){return '';}};

function sbKey(){
  let k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;
  if(k)return String(k).trim();
  try{k=localStorage.getItem('mf-supabase-key');}catch(e){}
  return k?String(k).trim():'';
}
async function delCloud(name){
  const nick=(()=>{try{return String(localStorage.getItem('mf-nick-nick')||'').trim();}catch(e){return '';}})();
  const k=sbKey();
  if(!nick||!k||!name)return false;
  try{
    const u='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds?nickname=eq.'+encodeURIComponent(nick)+'&name=eq.'+encodeURIComponent(name);
    const r=await fetch(u,{method:'DELETE',headers:{'apikey':k,'Authorization':'Bearer '+k}});
    return r.ok;
  }catch(e){return false;}
}
async function removeCurrent(){
  const e=W.index.list.find(x=>x.id===W.index.active);
  if(!e){say('Не нашёл активный мир');return;}
  if(W.index.list.length<2){alert('Это единственный мир. Сначала создай или загрузи другой — удалять последний нельзя.');return;}
  const nick=(()=>{try{return String(localStorage.getItem('mf-nick-nick')||'').trim();}catch(_){return '';}})();
  const extra=nick?'\n\nЕсли мир сохранён в базе под ником «'+nick+'», он будет удалён и оттуда.':'';
  if(!confirm('Удалить мир «'+e.name+'»?\n\nЭто нельзя отменить: постройки, прогресс и само сохранение исчезнут.'+extra+'\n\nЕсли мир нужен — сначала сделай экспорт.'))return;
  const name=e.name;
  let ok=false;
  try{ok=W.deleteWorld(e.id);}catch(err){alert('Не удалось удалить мир: '+err.message);return;}
  if(ok===false)return;
  const cloud=await delCloud(name);
  say('Мир «'+name+'» удалён'+(cloud?' (и из базы)':''));
  setTimeout(()=>{try{location.reload();}catch(e){}},450);
}

function mkBtn(){
  const b=document.createElement('button');
  b.type='button';b.className='mfDelWorld';b.textContent='🗑';
  b.title='Удалить этот мир (с подтверждением)';
  b.onclick=ev=>{if(ev){ev.preventDefault();ev.stopPropagation();}removeCurrent();};
  ['mousedown','touchstart','pointerdown'].forEach(t=>b.addEventListener(t,e=>e.stopPropagation(),{passive:true}));
  return b;
}
const css=document.createElement('style');
css.textContent='.mfDelWorld{border:none;border-radius:7px;padding:3px 7px;font-size:13px;line-height:1.2;background:rgba(190,60,60,.85);color:#fff;cursor:pointer;margin-left:6px;vertical-align:middle}.mfDelWorld:hover{background:rgba(225,80,80,.95)}.mfWorldRow{display:flex;align-items:center;justify-content:center;gap:2px;flex-wrap:wrap;color:#7ee787;font-size:12px;margin:2px 0 6px}';
document.head.appendChild(css);

// 1) рядом с надписью мира в меню по Esc
const now=$('worldNow');
if(now&&!now.parentNode.querySelector('.mfDelWorld')){
  now.textContent='🌍 Мир: '+curName();
  now.appendChild(mkBtn());
}
// 2) на главном экране — строка «🌍 Мир: …» с той же кнопкой над списком миров
const start=$('startScreen'),box=$('worldBox');
if(start&&box&&!document.getElementById('mfWorldRow')){
  const row=document.createElement('div');
  row.id='mfWorldRow';row.className='mfWorldRow';
  const txt=document.createElement('span');
  txt.textContent='🌍 Мир: '+(curName()||'—');
  row.append(txt,mkBtn());
  if(box.parentNode===start)start.insertBefore(row,box);else start.appendChild(row);
}
window.__mfDeleteWorld=removeCurrent;
}catch(e){console.warn('6.37: удаление миров не запустилось',e);}
})();
