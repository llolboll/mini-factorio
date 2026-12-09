// 1.4.20 — главный экран: у миров из базы видны названия (тот же вид, что в меню 1.4.19).
// Старый список 1.4.15 (#wbCloud) прячется, вместо него свой с белыми названиями; обновляется сам, когда 1.4.15 перерисовывает список (Обновить, Сохранить).
(function(){
'use strict';
const $=id=>document.getElementById(id);
const box=$('worldBox'),old=$('wbCloud'),nickIn=$('wbNick');
if(!box||!old||!nickIn||!window.__mfCloud){console.warn('1.4.20: нет списка на главном экране — патч выключен');return;}
const C=window.__mfCloud;
const URL='https://bzbncztuogvtyqutctvo.supabase.co/rest/v1/worlds';
const clean=s=>String(s==null?'':s).replace(/[\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,40);
const mk=(tag,css,txt)=>{const e=document.createElement(tag);e.style.cssText=css;if(txt!==undefined)e.textContent=txt;return e;};
const hdr=()=>{const k=window.SUPABASE_ANON_KEY||window.SUPABASE_PUBLISHABLE_KEY;return k?{'apikey':k,'Authorization':'Bearer '+k}:null;};
old.style.display='none';
const list=mk('div','max-height:30vh;overflow:auto;display:none;flex-direction:column;gap:6px;margin-top:6px');
list.id='wbCloud2';
old.parentNode.insertBefore(list,old.nextSibling);
let busy=false,again=false;
async function render(){
  if(busy){again=true;return;}
  busy=true;
  try{
    const nick=clean(nickIn.value),h=hdr();
    if(!nick||!h){list.textContent='';list.style.display='none';return;}
    const r=await fetch(URL+'?nickname=eq.'+encodeURIComponent(nick)+'&select=name,updated_at&order=updated_at.desc',{headers:h});
    if(!r.ok)return;
    const rows=await r.json();
    list.textContent='';list.style.display='flex';
    if(!rows.length){list.appendChild(mk('div','color:#9fb8c9;font-size:13px','В базе нет миров для ника «'+nick+'».'));return;}
    rows.forEach(w=>{
      const name=w.name||'Без названия';
      const card=mk('div','display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:9px;background:#1b2c3a;border:1px solid #33566e;cursor:pointer');
      const info=mk('div','flex:1;min-width:0');
      info.append(mk('div','color:#ffffff;font-weight:bold;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap',name),
        mk('div','color:#9fb8c9;font-size:12px;margin-top:2px','сохранён '+new Date(w.updated_at).toLocaleString('ru-RU')));
      const bs='border:none;border-radius:7px;padding:6px 10px;font-size:16px;background:rgba(255,255,255,.14);color:#fff;cursor:pointer';
      const dl=mk('button',bs,'⬇');dl.title='Загрузить из базы';
      const del=mk('button',bs,'🗑');del.title='Удалить из базы';
      const load=async()=>{try{await C.loadCloud(name);}catch(e){alert('Ошибка базы: '+e.message);}};
      card.onclick=load;
      dl.onclick=ev=>{ev.stopPropagation();load();};
      del.onclick=async ev=>{
        ev.stopPropagation();
        if(!confirm('Удалить мир «'+name+'» из базы?'))return;
        const r2=await fetch(URL+'?nickname=eq.'+encodeURIComponent(nick)+'&name=eq.'+encodeURIComponent(name),{method:'DELETE',headers:hdr()});
        if(!r2.ok){alert('Ошибка удаления: HTTP '+r2.status);return;}
        render();
      };
      card.append(info,dl,del);list.appendChild(card);
    });
  }catch(e){console.warn('1.4.20',e);}
  finally{busy=false;if(again){again=false;render();}}
}
new MutationObserver(render).observe(old,{childList:true});
render();
})();
