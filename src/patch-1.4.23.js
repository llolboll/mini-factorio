// 1.4.23 — главный экран: возвращаю видимыми три плашки в ряд: «Загрузить файл», «Обновить», ник. Две кнопки «Сохранить в базу»/«Загрузить из базы» убраны.
// Причина пропажи: 1.4.16 прятал все блоки внутри #worldBox, кроме элементов с известными id, а ряд с ником id не имеет — его скрыло целиком.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const box=$('worldBox'),nickIn=$('wbNick');
if(!box||!nickIn){console.warn('1.4.23: нет блока ника на главном экране');return;}
const row=nickIn.parentNode;
row.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:8px';
const st='border:none;border-radius:8px;padding:8px 12px;font-size:13px;background:rgba(18,115,165,.85);color:#fff;cursor:pointer;white-space:nowrap';
const bLoad=$('wbLoadFile');
const bRef=Array.from(row.querySelectorAll('button')).find(b=>(b.textContent||'').trim()==='Обновить');
if(bLoad){bLoad.style.cssText=st;row.appendChild(bLoad);}
if(bRef){bRef.style.cssText=st;row.appendChild(bRef);}
nickIn.style.width='auto';nickIn.style.flex='1';nickIn.style.minWidth='120px';nickIn.style.padding='8px';
row.appendChild(nickIn);
box.querySelectorAll('.wb-cloud-btns').forEach(e=>{e.style.display='none';});
})();
