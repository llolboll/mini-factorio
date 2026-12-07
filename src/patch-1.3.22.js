// 1.3.22 — тест-режим: раскидывает по карте кучу зданий для проверки производительности сайта.
// 1.3.25 — кнопка больше не добавляется при загрузке; функция window.__mfTestMode вызывается из renderAdmin (patch-1.3.21).
(function(){
'use strict';
window.__mfTestMode=function(){
  if(!window.__mfAdmin)return;
  if(!confirm('Блядь, точно запустить тест-режим? Будет куча зданий на карте.'))return;
  try{
    const types=['belt','assembler','furnace','miner','lab','pipe'];
    let placed=0;
    for(let i=0;i<200;i++){
      const t=types[i%types.length];
      const x=Math.floor(Math.random()*W),y=Math.floor(Math.random()*H);
      if(typeof build==='function'){build(t,x,y);placed++;}
      else if(typeof place==='function'){place(t,x,y);placed++;}
      else{console.warn('1.3.25: нет функции build/place');break;}
    }
    if(window.__mf&&window.__mf.toast)window.__mf.toast('Тест-режим: размещено '+placed+' зданий');
  }catch(e){if(window.__mf&&window.__mf.toast)window.__mf.toast('Ошибка тест-режима: '+e);}
};
})();
