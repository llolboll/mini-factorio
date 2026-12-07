// 1.3.22 — тест-режим: раскидывает по карте кучу зданий для проверки производительности сайта.
// Работает только после входа в админку (patch-1.3.21).
(function(){
'use strict';
if(!window.__mfAdmin)return;
const btn=document.createElement('button');
btn.textContent='Тест-режим';
btn.style.cssText='padding:6px;background:#5a1d1d;color:#ff9b9b;border:1px solid #ff9b9b;border-radius:6px;cursor:pointer';
btn.onclick=()=>{
  if(!confirm('Блядь, точно запустить тест-режим? Будет куча зданий на карте.'))return;
  try{
    const types=['belt','assembler','furnace','miner','lab','pipe'];
    let placed=0;
    for(let i=0;i<200;i++){
      const t=types[i%types.length];
      const x=Math.floor(Math.random()*W),y=Math.floor(Math.random()*H);
      if(typeof build==='function'){build(t,x,y);placed++;}
      else if(typeof place==='function'){place(t,x,y);placed++;}
      else{console.warn('1.3.22: нет функции build/place');break;}
    }
    if(window.__mf&&window.__mf.toast)window.__mf.toast('Тест-режим: размещено '+placed+' зданий');
  }catch(e){if(window.__mf&&window.__mf.toast)window.__mf.toast('Ошибка тест-режима: '+e);}
};
// вставляем кнопку в панель админки (после renderAdmin)
const panel=document.querySelector('div[style*="z-index:9999"]');
if(panel)panel.appendChild(btn);
else console.warn('1.3.22: не нашёл панель админки');
})();
