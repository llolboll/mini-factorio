// 1.4.22 — главный экран: три плашки (Загрузить файл, Обновить, Ник), миры из базы подгружаются сразу при вводе ника.
// Старые кнопки «➕ Новый мир» и «📂 Файл с ПК» в шапке блока миров скрываются.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const box=$('worldBox'),nickIn=$('wbNick');
if(!box||!nickIn||!window.__mfCloud){console.warn('1.4.22: нет главного экрана или __mfCloud — патч выключен');return;}
const C=window.__mfCloud;
// 1) скрыть старые кнопки «➕ Новый мир» и «📂 Файл с ПК» в шапке
const head=box.querySelector('.wb-head');
if(head){
  head.querySelectorAll('button').forEach(b=>{
    const t=(b.textContent||'').trim();
    if(t.indexOf('Новый мир')>=0||t.indexOf('Файл с ПК')>=0)b.style.display='none';
  });
}
// 2) кнопка «Загрузить (локальный файл мира)» — открывает скрытый input[type=file]
const fileIn=box.querySelector('input[type=file]');
if(fileIn&&!document.getElementById('wbLoadFile')){
  const b=document.createElement('button');
  b.id='wbLoadFile';
  b.textContent='📂 Загрузить (локальный файл мира)';
  b.style.cssText='border:none;border-radius:8px;padding:7px 11px;font-size:13px;background:rgba(18,115,165,.85);color:#fff;cursor:pointer';
  b.onclick=()=>fileIn.click();
  // вставляем перед ником
  const nickRow=nickIn.parentNode;
  nickRow.insertBefore(b,nickIn);
}
// 3) мгновенный список миров при вводе ника (задержка 400 мс)
let t=null;
const fire=()=>{clearTimeout(t);t=setTimeout(()=>{try{C.refresh();}catch(e){}},400);};
nickIn.addEventListener('input',fire);
nickIn.addEventListener('change',fire);
if(nickIn.value)fire();
})();
